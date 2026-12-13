// fontkit (used for embedded font files) expects this runtime to exist.
import 'regenerator-runtime/runtime';
import {
  BlendMode,
  PDFArray,
  PDFDict,
  PDFStream,
  PDFCheckBox,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  PDFString,
  PDFTextField,
  PDFDocument,
  PDFFont,
  PDFHexString,
  PDFName,
  PDFOperator,
  PDFOperatorNames,
  beginText,
  endMarkedContent,
  endText,
  setFillingColor,
  setFontAndSize,
  setGraphicsState,
  setLineWidth,
  setStrokingColor,
  setTextMatrix,
  showText,
  PDFRawStream,
  PDFRef,
  degrees,
  decodePDFRawStream,
  PDFImage,
  PDFPage,
  StandardFonts,
  LineCapStyle,
  LineJoinStyle,
  concatTransformationMatrix,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setCharacterSqueeze,
  setLineJoin,
  setTextRenderingMode,
  TextRenderingMode,
} from 'pdf-lib';
import type { RawTextItem } from '../types/text';
import fontkit from '@pdf-lib/fontkit';
import { isPageEdit } from '../types/objects';
import type { CellEditObject, EditorObject, FormValues, ImageAsset, ImageCutObject, MaskObject, TextEditObject, TextStyle } from '../types/objects';
import { markShapes } from './TextHighlighter';
import { removeImageOps } from './PdfImages';
import { layoutTable } from './TableLayout';
import type { Matrix, PageInfo, Rect } from '../types/pdf';
import { FLIP_Y, applyMatrix, computeViewTransform, invert, makePageInfo, mul, rotateDeg, translate } from './CoordinateMapper';
import { FALLBACK_FONT_ID, getFont, hasBundledFont, loadBundledFont, resolvePdfFont } from './FontManager';
import { layoutTextEdit, layoutTextObject, runStyle, type TextRun } from './TextEditLayout';
import { editGlyphs, type GlyphInsert, type TextOpInfo } from './TextRemover';
import { encoderForPageFont, familyFontFor } from './PdfFontCodec';
import { getShaper, isRightToLeft, needsShaping, type Shaper } from './TextShaper';
import { annotationRefs, anyCleaning, applyProperties, dropFieldsOfRemovedPages, dropStructureTree, pruneUnreachable, redirectReferences, sanitizeOriginal, type CleanOptions, type DocProps } from './PdfPrivacy';
import { measureText } from '../utils/fontUtils';
import { validateObjects } from '../utils/validationUtils';

/**
 * Applies every edit to the original PDF with pdf-lib. The original content streams are
 * kept as they are; edits are appended as real vector text, images and shapes.
 *
 * All drawing happens through `inView`, which installs a matrix that maps view space
 * (what the user saw: rotated, cropped, y down) back to PDF user space, so one code path
 * is correct for portrait, landscape, rotated and cropped pages.
 */

export class ExportError extends Error {
  constructor(message: string, public details: string[] = []) {
    super(message);
  }
}

export interface ExportInput {
  bytes: Uint8Array;
  pages: PageInfo[];
  objects: EditorObject[];
  assets: Record<string, ImageAsset>;
  /** Bytes of the other PDFs that pages were added from, by source id. */
  sources?: Record<string, Uint8Array>;
  /** Values for the form fields the PDF already has, by field name. */
  formValues?: FormValues;
  /** Document properties to set, and the hidden data to remove from the original document. */
  privacy?: { props?: DocProps | null; clean?: CleanOptions };
  /** Text recognised on scanned pages (by page index), written as a hidden searchable layer. */
  ocrText?: Record<number, RawTextItem[]>;
  /**
   * Glyph positions of a page's own text operators (from PDF.js). When given, edited
   * original text is deleted from the file; without it the text is only covered.
   */
  analyzeText?: (pageIndex: number) => Promise<TextOpInfo[] | null>;
  /** Needed only when the document contains secure redactions. */
  rasterizePage?: (pageIndex: number, redactions: Rect[]) => Promise<Uint8Array>;
  onProgress?: (done: number, total: number, label: string) => void;
}

export interface ExportResult {
  bytes: Uint8Array;
  pagesModified: number;
  objectsWritten: number;
  flattenedPages: number[];
  /** Original glyphs deleted from the content streams because their text was edited. */
  removedGlyphs: number;
  /** Original pictures whose paint operator was removed from the content streams. */
  removedImages: number;
  /** Pieces of text drawn through the complex-script shaper. */
  shapedRuns: number;
  /** True when pages were moved, rotated, added or deleted. */
  structureChanged: boolean;
  /** Recognised (OCR) words written as a hidden, searchable text layer. */
  ocrWords: number;
  /** What was removed from or changed in the file's hidden data. */
  notes: string[];
  warnings: string[];
}

const STANDARD: Record<string, [StandardFonts, StandardFonts, StandardFonts, StandardFonts]> = {
  Helvetica: [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.HelveticaOblique, StandardFonts.HelveticaBoldOblique],
  Times: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic, StandardFonts.TimesRomanBoldItalic],
  Courier: [StandardFonts.Courier, StandardFonts.CourierBold, StandardFonts.CourierOblique, StandardFonts.CourierBoldOblique],
};

/** Colour as three numbers from 0 to 1, for annotation dictionaries. */
function hexToTriple(hex: string): [number, number, number] {
  const c = hexToRgb(hex);
  return [c.red, c.green, c.blue].map((v) => Math.round(v * 1000) / 1000) as [number, number, number];
}

/** A web address a link may open. Addresses without a scheme get https://. */
export function normalizeUrl(url: string): string {
  const u = url.trim();
  return /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : `https://${u}`;
}

export function hexToRgb(hex: string) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  const n = parseInt(full.slice(0, 6), 16) || 0;
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export async function exportPdf(input: ExportInput): Promise<ExportResult> {
  const { objects, assets, onProgress } = input;
  const warnings: string[] = [];

  const problems = validateObjects(objects, input.pages, assets);
  if (problems.length) throw new ExportError('Some edits cannot be exported.', problems);

  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(input.bytes, { updateMetadata: false });
  } catch (e: any) {
    if (/encrypt/i.test(e?.message ?? '')) {
      throw new ExportError('This PDF is encrypted, so its content cannot be rewritten. Save an unprotected copy first.');
    }
    throw new ExportError(`The original PDF could not be parsed for writing: ${e?.message ?? e}`);
  }
  doc.registerFontkit(fontkit);
  const notes: string[] = [];
  const structureChanged = await applyPageStructure(doc, input, notes);
  if (anyCleaning(input.privacy?.clean)) notes.push(...sanitizeOriginal(doc, input.privacy!.clean!).map((f) => f.label));
  /** Things you added that overlapped a redaction and were left out instead of being drawn. */
  let droppedByRedaction = 0;

  // ---- fonts ---------------------------------------------------------------------------
  type FontStyle = Pick<TextStyle, 'fontFamily' | 'bold' | 'italic'>;
  const fontCache = new Map<string, PDFFont>();
  /** Bytes of fonts embedded from a file; only these can be shaped by HarfBuzz. */
  const fontFiles = new Map<PDFFont, Uint8Array>();
  /** Parsed font files, for looking up the plain glyph of a character. */
  const plainFaces = new Map<Uint8Array, unknown>();
  let shaper: Shaper | null = null;
  let unshaped = false;
  let rightToLeft = false;
  const fontKeys = new Map<PDFPage, Map<PDFFont, PDFName>>();
  const fontKeyOn = (pg: PDFPage, font: PDFFont): PDFName => {
    if (!fontKeys.has(pg)) fontKeys.set(pg, new Map());
    const keys = fontKeys.get(pg)!;
    if (!keys.has(font)) keys.set(font, pg.node.newFontDictionary(font.name, font.ref));
    return keys.get(font)!;
  };
  /** Which characters each embedded font can draw (code points for font files, probing for standard fonts). */
  const coverage = new Map<PDFFont, { set: Set<number> | null; probed: Map<string, boolean> }>();
  const fontFor = async (s: FontStyle): Promise<PDFFont> => {
    const def = getFont(s.fontFamily);
    const key = def.custom ? def.id : `${def.id}|${s.bold}|${s.italic}`;
    let font = fontCache.get(key);
    if (!font) {
      try {
        // Font files are embedded whole: pdf-lib's subsetter drops glyphs of some fonts
        // (they then show as blanks), and a correct file matters more than a small one.
        const file = def.custom ? def.custom.bytes : def.bundled ? await loadBundledFont(s.bold, s.italic) : null;
        if (file) {
          font = await doc.embedFont(file, { subset: false });
          fontFiles.set(font, file);
        } else font = await doc.embedFont((STANDARD[def.id] ?? STANDARD.Helvetica)[(s.bold ? 1 : 0) + (s.italic ? 2 : 0)]);
      } catch (e: any) {
        throw new ExportError(`The font "${def.label}" could not be embedded: ${e?.message ?? e}`);
      }
      fontCache.set(key, font);
      coverage.set(font, { set: def.custom || def.bundled ? new Set(font.getCharacterSet()) : null, probed: new Map() });
      if (def.custom && (s.bold || s.italic)) {
        warnings.push(`"${def.label}" was embedded as uploaded; bold/italic need their own font file.`);
      }
    }
    return font;
  };
  const canDraw = (font: PDFFont, ch: string): boolean => {
    if (!ch.trim()) return true;
    const cov = coverage.get(font)!;
    if (cov.set) return cov.set.has(ch.codePointAt(0)!);
    let ok = cov.probed.get(ch);
    if (ok === undefined) {
      try {
        font.encodeText(ch);
        ok = true;
      } catch {
        ok = false;
      }
      cov.probed.set(ch, ok);
    }
    return ok;
  };

  /**
   * Splits text into pieces that one font can draw. Characters the chosen font lacks go to
   * the bundled Unicode font. A character no available font can draw stops the export -
   * text is never dropped silently.
   */
  interface Piece {
    text: string;
    start: number;
    font: PDFFont;
  }
  const unsupported: string[] = [];
  let usedFallback = false;
  const piecesFor = async (text: string, s: FontStyle, pageIndex: number): Promise<Piece[] | null> => {
    const font = await fontFor(s);
    const chars = [...text];
    // Indic, Thai, Arabic, Hebrew ... need real shaping; load HarfBuzz the first time one appears.
    if (needsShaping(text)) {
      shaper ??= await getShaper();
      if (!shaper) unshaped = true;
      if (isRightToLeft(text)) rightToLeft = true;
    }
    if (chars.every((ch) => canDraw(font, ch))) return [{ text, start: 0, font }];
    const def = getFont(s.fontFamily);
    const fallback = hasBundledFont() && s.fontFamily !== FALLBACK_FONT_ID ? await fontFor({ ...s, fontFamily: FALLBACK_FONT_ID }) : null;
    const bad = new Set(chars.filter((ch) => !canDraw(font, ch) && !(fallback && canDraw(fallback, ch))));
    if (bad.size) {
      unsupported.push(
        `Page ${pageIndex + 1}: no available font has a glyph for ${[...bad].map((c) => `"${c}"`).join(', ')}` +
          ` (tried "${def.label}"${fallback ? ' and Noto Sans' : ''}). Upload a TTF/OTF font that contains these characters and apply it to this text.`,
      );
      return null;
    }
    usedFallback = true;
    const pieces: Piece[] = [];
    let pos = 0;
    for (const ch of chars) {
      // Spaces stay with the piece they follow.
      const last = pieces[pieces.length - 1];
      const f = !ch.trim() && last ? last.font : canDraw(font, ch) ? font : fallback!;
      if (last && last.font === f) last.text += ch;
      else pieces.push({ text: ch, start: pos, font: f });
      pos += ch.length;
    }
    return pieces;
  };

  // ---- images --------------------------------------------------------------------------
  const imageCache = new Map<string, PDFImage>();
  const imageFor = async (assetId: string): Promise<PDFImage> => {
    let img = imageCache.get(assetId);
    if (!img) {
      const asset = assets[assetId];
      try {
        img = asset.mime === 'image/png' ? await doc.embedPng(asset.bytes) : await doc.embedJpg(asset.bytes);
      } catch (e: any) {
        throw new ExportError(`The image "${asset.name}" could not be embedded: ${e?.message ?? e}`);
      }
      imageCache.set(assetId, img);
    }
    return img;
  };

  // ---- per page ------------------------------------------------------------------------
  const byPage = new Map<number, EditorObject[]>();
  for (const o of objects) {
    if (!byPage.has(o.pageIndex)) byPage.set(o.pageIndex, []);
    byPage.get(o.pageIndex)!.push(o);
  }
  const ocrPages = Object.keys(input.ocrText ?? {}).map(Number).filter((i) => input.pages[i] && input.ocrText![i].length);
  const pageIndexes = [...new Set([...byPage.keys(), ...ocrPages])].sort((a, b) => a - b);
  let ocrWords = 0;
  const flattenedPages: number[] = [];
  const coveredPages = new Set<number>();
  let removedGlyphs = 0;
  let removedImages = 0;
  const coveredImagePages = new Set<number>();
  let shapedRuns = 0;
  /** Changed table cells the PDF's own font could not write. */
  let cellsInOtherFont = 0;
  let cellsOnScans = 0;
  let cellsInFamily = 0;
  let written = 0;
  let formTouched = false;
  const addAnnotation = (pg: PDFPage, dict: PDFDict): PDFRef => {
    const ref = doc.context.register(dict);
    let annots = pg.node.Annots();
    if (!annots) {
      annots = doc.context.obj([]);
      pg.node.set(PDFName.of('Annots'), annots);
    }
    annots.push(ref);
    return ref;
  };

  for (let n = 0; n < pageIndexes.length; n++) {
    const pageIndex = pageIndexes[n];
    onProgress?.(n, pageIndexes.length, `Writing page ${pageIndex + 1}`);
    const info = input.pages[pageIndex];
    const list = byPage.get(pageIndex) ?? [];
    let page = doc.getPage(pageIndex);
    let toPdf: Matrix = invert(info.viewTransform);

    // Secure redaction: replace the page by an image of itself with the boxes burned in.
    const redactions = list.filter((o): o is MaskObject => o.type === 'redact');
    if (redactions.length) {
      if (!input.rasterizePage) throw new ExportError('Secure redaction needs the page renderer, which is not available.');
      const png = await input.rasterizePage(pageIndex, redactions);
      const image = await doc.embedPng(png);
      const replaced = new Set(annotationRefs(doc, page.node));
      const oldPageRef = page.ref;
      doc.removePage(pageIndex);
      dropFieldsOfRemovedPages(doc, replaced);
      page = doc.insertPage(pageIndex, [info.width, info.height]);
      redirectReferences(doc, oldPageRef, page.ref);
      if (dropStructureTree(doc)) notes.push('Accessibility tags (they could repeat redacted text)');
      page.drawImage(image, { x: 0, y: 0, width: info.width, height: info.height });
      toPdf = invert(computeViewTransform([0, 0, info.width, info.height], 0).transform);
      flattenedPages.push(pageIndex);
      written += redactions.length;
    }

    // Take the original glyphs of edited text out of the page content, so the old text is
    // gone from the file (not just hidden). Must happen before anything is drawn on the page.
    const removedMasks = new Set<Rect>();
    const removedCuts = new Set<string>();
    /** Changed table cells written into the page's own text, and cells whose old glyphs are gone. */
    const cellsWritten = new Set<string>();
    const cellsCleared = new Set<string>();
    /** Font resource of the text each changed cell belongs to. */
    const cellFonts = new Map<string, string>();
    const edits = list.filter((o): o is TextEditObject => o.type === 'textedit');
    const cuts = list.filter((o): o is ImageCutObject => o.type === 'imagecut');
    const cells = list.filter((o): o is CellEditObject => o.type === 'celledit');
    if ((edits.length || cuts.length || cells.length) && !redactions.length) {
      let content: Uint8Array | null = null;
      let changed = false;
      try {
        content = readPageContent(doc, page);
      } catch {
        /* covered instead */
      }
      // Original pictures that were moved, replaced or deleted: drop their paint operators.
      if (content && cuts.length) {
        try {
          const xobjects = page.node.Resources()?.lookupMaybe(PDFName.of('XObject'), PDFDict);
          const isImage = (name: string) => {
            const x = xobjects?.lookup(PDFName.of(name));
            return x instanceof PDFStream && x.dict.lookup(PDFName.of('Subtype')) === PDFName.of('Image');
          };
          // Pictures inside form XObjects (seq -1) are not in this stream; they are covered.
          const removable = cuts.filter((c) => c.seq >= 0);
          const next = removable.length ? removeImageOps(content, isImage, removable) : null;
          if (next) {
            content = next;
            changed = true;
            removable.forEach((c) => removedCuts.add(c.id));
            removedImages += removable.length;
          }
        } catch {
          /* the pictures are covered instead */
        }
      }
      if (content && (edits.length || cells.length) && input.analyzeText) {
        try {
          const masks = edits.flatMap((e) => layoutTextEdit(e).masks);
          const inserts: GlyphInsert[] = cells.map((c) => ({
            anchor: cellGlyphBox(c),
            replace: !!c.orig,
            // On a scan the page's text is a hidden layer: its old glyphs go, the new text is drawn visibly.
            text: c.scan ? '' : c.text,
            left: c.left,
            right: c.right,
            align: c.align,
          }));
          const info = masks.length || inserts.length ? await input.analyzeText(pageIndex) : null;
          if (info) {
            const res = editGlyphs(content, info, masks, inserts, (font) => encoderForPageFont(doc, page, font));
            if (!('error' in res) && (res.removedGlyphs > 0 || res.inserted.some(Boolean))) {
              content = res.bytes;
              changed = true;
              masks.forEach((m, k) => res.removedPerRect[k] > 0 && removedMasks.add(m));
              cells.forEach((c, k) => {
                if (res.removedPerInsert[k] > 0) cellsCleared.add(c.id);
                if (res.inserted[k]) cellsWritten.add(c.id);
                if (res.fonts[k]) cellFonts.set(c.id, res.fonts[k]!);
              });
              removedGlyphs += res.removedGlyphs;
            }
          }
        } catch {
          /* the text is covered instead */
        }
      }
      if (content && changed) {
        const ref = doc.context.register(doc.context.flateStream(content));
        page.node.set(PDFName.of('Contents'), doc.context.obj([ref]));
      }
    }

    /** Runs `draw` in a local y-up frame placed at `local` (given in view space). */
    const inView = (local: Matrix, draw: () => void, pre: ReturnType<typeof pushGraphicsState>[] = []) => {
      const m = mul(toPdf, local);
      page.pushOperators(pushGraphicsState(), concatTransformationMatrix(m[0], m[1], m[2], m[3], m[4], m[5]), ...pre);
      draw();
      page.pushOperators(popGraphicsState());
    };

    const drawRun = (base: Matrix, run: TextRun, pieces: Piece[], style: TextStyle, invisible = false) => {
      const color = hexToRgb(style.color);
      const total = pieces.length > 1 ? measureText(run.text, style) || 1 : 1;
      for (const piece of pieces) {
        if (!piece.text.trim()) continue;
        const text = piece.text.replace(/\t/g, ' ');
        // A run drawn by two fonts keeps each piece where the browser placed it.
        const offset = pieces.length > 1 ? (run.width * measureText(run.text.slice(0, piece.start), style)) / total : 0;
        const width = pieces.length > 1 ? (run.width * measureText(piece.text, style)) / total : run.width;
        const file = fontFiles.get(piece.font);
        // The hidden text of a scan is never seen, so it needs no shaping. Each character is
        // written as its own plain glyph: that maps back to exactly the recognised text for
        // search and copy (a shaped conjunct has no character of its own to map back to).
        if (invisible && file && needsShaping(text)) {
          const face = (plainFaces.get(file) ?? plainFaces.set(file, fontkit.create(file)).get(file)) as any;
          const glyphs = [...text].map((ch) => face.glyphForCodePoint(ch.codePointAt(0)!)).filter((g: any) => g && g.id);
          if (glyphs.length) {
            const natural = (glyphs.reduce((n: number, g: any) => n + g.advanceWidth, 0) / face.unitsPerEm) * run.fontSize;
            const tz = natural > 0 && width > 0 ? clamp((width / natural) * 100, 20, 400) : 100;
            inView(mul(base, mul(translate(run.x + offset, run.baseline), FLIP_Y)), () =>
              page.pushOperators(
                beginText(),
                setFontAndSize(fontKeyOn(page, piece.font), run.fontSize),
                setTextRenderingMode(TextRenderingMode.Invisible),
                setCharacterSqueeze(tz),
                showText(PDFHexString.of(glyphs.map((g: any) => g.id.toString(16).padStart(4, '0')).join(''))),
                endText(),
              ),
            );
          }
          continue;
        }
        if (needsShaping(text)) {
          if (shaper && file) {
            // Draw the glyphs HarfBuzz chose, each at its own position.
            const shaped = shaper.shape(file, text);
            const natural = shaped.advance * run.fontSize;
            const sx = natural > 0 && width > 0 ? clamp(width / natural, 0.5, 2) : 1;
            const ops = [beginText(), setFillingColor(color), setFontAndSize(fontKeyOn(page, piece.font), run.fontSize)];
            if (invisible) ops.push(setTextRenderingMode(TextRenderingMode.Invisible));
            if (style.opacity < 1) {
              const gs = page.node.newExtGState('GS', doc.context.obj({ Type: 'ExtGState', ca: style.opacity, CA: style.opacity }));
              ops.unshift(setGraphicsState(gs));
            }
            for (const g of shaped.glyphs) {
              ops.push(
                setTextMatrix(sx, 0, 0, 1, g.x * run.fontSize * sx, g.y * run.fontSize),
                showText(PDFHexString.of(g.gid.toString(16).padStart(4, '0'))),
              );
            }
            // ActualText keeps the logical string available to search and copy.
            const actual = doc.context.obj({ ActualText: PDFHexString.fromText(text) });
            inView(mul(base, mul(translate(run.x + offset, run.baseline), FLIP_Y)), () =>
              page.pushOperators(
                PDFOperator.of(PDFOperatorNames.BeginMarkedContentSequence, [PDFName.of('Span'), actual as unknown as PDFName]),
                ...ops,
                endText(),
                endMarkedContent(),
              ),
            );
            shapedRuns++;
            continue;
          }
          unshaped = true;
        }
        const natural = piece.font.widthOfTextAtSize(text, run.fontSize);
        // Squeeze/stretch horizontally so the text occupies exactly the width seen on screen,
        // whatever the metric differences between the browser font and the PDF font.
        const squeeze = natural > 0 && width > 0 ? clamp((width / natural) * 100, 50, 200) : 100;
        const pre = Math.abs(squeeze - 100) > 0.5 ? [setCharacterSqueeze(squeeze)] : [];
        // Recognised text of a scan: in the file for search and copy, but not painted.
        if (invisible) pre.push(setTextRenderingMode(TextRenderingMode.Invisible));
        inView(
          mul(base, mul(translate(run.x + offset, run.baseline), FLIP_Y)),
          () => {
            page.drawText(text, { x: 0, y: 0, size: run.fontSize, font: piece.font, color, opacity: style.opacity });
          },
          pre,
        );
      }
      if (style.underline) {
        inView(mul(base, mul(translate(run.x, run.baseline), FLIP_Y)), () => {
          page.drawLine({
            start: { x: 0, y: -run.fontSize * 0.11 },
            end: { x: run.width, y: -run.fontSize * 0.11 },
            thickness: Math.max(0.5, run.fontSize * 0.06),
            color,
            opacity: style.opacity,
          });
        });
      }
    };

    /** Upright box in view space -> [x1, y1, x2, y2] in PDF user space (annotation rectangles). */
    const pdfRect = (o: { x: number; y: number; width: number; height: number }): [number, number, number, number] => {
      const [ax, ay] = applyMatrix(toPdf, o.x, o.y);
      const [bx, by] = applyMatrix(toPdf, o.x + o.width, o.y + o.height);
      return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)];
    };

    const boxFrame = (o: { x: number; y: number; height: number; rotation?: number }): Matrix =>
      mul(mul(translate(o.x, o.y), rotateDeg(o.rotation ?? 0)), [1, 0, 0, -1, 0, o.height]);

    // Edited original text first (it belongs to the page content), then everything else in z-order.
    const ordered = [...list.filter(isPageEdit), ...list.filter((o) => !isPageEdit(o) && o.type !== 'redact')];

    // Redaction boxes also cover and remove what was added on top of them: nothing that overlaps a
    // redaction may be drawn, or its text would still be in the file under the black box.
    const boxes: Rect[] = redactions.map((r) => ({ x: r.x, y: r.y, width: r.width, height: r.height }));
    const touches = (r: Rect) => boxes.some((b) => r.x < b.x + b.width && r.x + r.width > b.x && r.y < b.y + b.height && r.y + r.height > b.y);
    const spanOf = (m: Matrix, x: number, y: number, w: number, h: number): Rect => {
      const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([px, py]) => applyMatrix(m, px, py));
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
    };
    const runTouches = (m: Matrix, run: TextRun) => touches(spanOf(m, run.x, run.baseline - run.fontSize * 0.95, run.width, run.fontSize * 1.3));
    const skip = new Set<string>();
    if (boxes.length) {
      for (const o of ordered) {
        const turned = mul(translate((o as { x?: number }).x ?? 0, (o as { y?: number }).y ?? 0), rotateDeg((o as { rotation?: number }).rotation ?? 0));
        const area =
          o.type === 'image' ? spanOf(turned, 0, 0, o.width, o.height)
          : o.type === 'table' ? spanOf(turned, 0, 0, layoutTable(o).width, layoutTable(o).height)
          : o.type === 'link' || o.type === 'note' || o.type === 'field' ? { x: o.x, y: o.y, width: o.width, height: o.height }
          : null;
        if (area && touches(area)) skip.add(o.id);
      }
    }

    for (const o of ordered) {
      if (skip.has(o.id)) {
        droppedByRedaction++;
        continue;
      }
      switch (o.type) {
        case 'celledit': {
          // Written into the page's own text in its own font: nothing left to draw.
          if (!o.scan && cellsWritten.has(o.id) && (cellsCleared.has(o.id) || !o.orig)) break;
          if (o.orig && (o.scan || !cellsCleared.has(o.id))) {
            // On a scan the old digits are part of the picture: covering them is all there is to do.
            if (!o.scan) coveredPages.add(pageIndex);
            const m = cellGlyphBox(o);
            inView(boxFrame(m), () => page.drawRectangle({ x: 0, y: 0, width: m.width, height: m.height, color: hexToRgb(o.maskColor) }));
          }
          if ((!o.scan && cellsWritten.has(o.id)) || !o.text.trim()) break;
          // The font of the cell lacks a character (subsets keep only the glyphs the document
          // used): another weight of the same typeface on this page is the closest match.
          const own = o.scan ? undefined : cellFonts.get(o.id);
          const family = own ? familyFontFor(doc, page, own, o.text) : null;
          if (family) {
            const width = (family.widths.reduce((s, w) => s + w, 0) * o.fontSize) / 1000;
            const x = o.align === 'right' ? o.right - width : o.align === 'center' ? (o.left + o.right) / 2 - width / 2 : o.left;
            const color = hexToRgb(o.color);
            const heavier = family.fakeBold
              ? [setStrokingColor(color), setLineWidth(o.fontSize * 0.048), setTextRenderingMode(TextRenderingMode.FillAndOutline)]
              : [];
            inView(mul(translate(x, o.baseline), FLIP_Y), () =>
              page.pushOperators(
                beginText(),
                setFontAndSize(family.resource, o.fontSize),
                setFillingColor(color),
                ...heavier,
                showText(PDFHexString.of(family.codes.flat().map((b) => b.toString(16).padStart(2, '0')).join(''))),
                endText(),
              ),
            );
            cellsInFamily++;
            break;
          }
          // No font of the PDF can write it: the bundled Unicode font (or the closest standard one) is used.
          // On a scan, the standard font closest to the printed type (sans-serif, serif or typewriter).
          const style: TextStyle = {
            fontFamily: hasBundledFont() && !o.scan ? FALLBACK_FONT_ID : resolvePdfFont(o.realFontName, o.generic).family,
            fontSize: o.fontSize, bold: o.bold, italic: o.italic, underline: false, color: o.color, align: o.align, opacity: 1,
          };
          const fallbackBefore: boolean = usedFallback;
          const pieces = await piecesFor(o.text, style, pageIndex);
          // On a scan a sign such as ₹ in the bundled font is expected (the note says so).
          if (o.scan) usedFallback = fallbackBefore;
          if (!pieces) break;
          const width = pieces.reduce((s, p) => s + p.font.widthOfTextAtSize(p.text, o.fontSize), 0);
          const x = o.align === 'right' ? o.right - width : o.align === 'center' ? (o.left + o.right) / 2 - width / 2 : o.left;
          drawRun([1, 0, 0, 1, 0, 0], { text: o.text, x, baseline: o.baseline, width, fontSize: o.fontSize }, pieces, style);
          if (o.scan) cellsOnScans++;
          else cellsInOtherFont++;
          break;
        }
        case 'textedit': {
          const layout = layoutTextEdit(o);
          const pieces = await Promise.all(layout.runs.map((r) => piecesFor(r.text, o.style, pageIndex)));
          const mask = hexToRgb(o.maskColor);
          for (const m of layout.masks) {
            // Text that was really removed needs no cover; the rest is covered as before.
            if (removedMasks.has(m)) continue;
            // On a scan the "text" is a picture: covering it is all there is to do, and nothing is left to find.
            if (!o.ocr) coveredPages.add(pageIndex);
            inView(boxFrame(m), () => page.drawRectangle({ x: 0, y: 0, width: m.width, height: m.height, color: mask }));
          }
          if (pieces.every(Boolean)) {
            layout.runs.forEach((run, k) => {
              if (boxes.length && runTouches([1, 0, 0, 1, 0, 0], run)) droppedByRedaction++;
              else drawRun([1, 0, 0, 1, 0, 0], run, pieces[k]!, o.style);
            });
          }
          break;
        }
        case 'text': {
          const layout = layoutTextObject(o);
          const base = mul(translate(o.x, o.y), rotateDeg(o.rotation));
          if (o.frame) {
            const f = o.frame;
            inView(boxFrame({ x: o.x, y: o.y, height: layout.height, rotation: o.rotation }), () =>
              page.drawRectangle({
                x: -f.padding, y: -f.padding, width: o.width + f.padding * 2, height: layout.height + f.padding * 2,
                borderColor: hexToRgb(f.color), borderWidth: f.width, borderOpacity: o.opacity,
              }),
            );
          }
          // Runs of a formatted text box can be bold or italic on their own.
          const pieces = await Promise.all(layout.lines.map((l) => piecesFor(l.text, runStyle(o, l), pageIndex)));
          if (pieces.every(Boolean)) {
            layout.lines.forEach((line, k) => {
              if (!line.text.trim()) return;
              if (boxes.length && runTouches(base, line)) droppedByRedaction++;
              else drawRun(base, line, pieces[k]!, runStyle(o, line));
            });
          }
          break;
        }
        case 'link': {
          // An edited or deleted link of the original document: take the old annotation out first.
          const old = o.sourceRef ? /^(\d+)R(\d+)?$/.exec(o.sourceRef) : null;
          if (old) {
            const ref = PDFRef.of(Number(old[1]), Number(old[2] ?? 0));
            const annots = page.node.Annots();
            const at = annots ? annots.asArray().indexOf(ref) : -1;
            if (annots && at >= 0) annots.remove(at);
          }
          if (o.removed) break;
          const target = o.targetPageId ? input.pages.findIndex((p) => p.id === o.targetPageId) : -1;
          const dict: Record<string, unknown> = { Type: 'Annot', Subtype: 'Link', Rect: pdfRect(o), Border: [0, 0, 0] };
          if (target >= 0) dict.Dest = [doc.getPage(target).ref, 'Fit'];
          else if (o.url.trim()) dict.A = { Type: 'Action', S: 'URI', URI: PDFString.of(normalizeUrl(o.url)) };
          else {
            warnings.push(`A link on page ${pageIndex + 1} has no address and was left out.`);
            break;
          }
          addAnnotation(page, doc.context.obj(dict as never) as unknown as PDFDict);
          break;
        }
        case 'note': {
          const [r, g, b] = hexToTriple(o.color);
          // The note carries its own icon, so it looks the same in every viewer.
          const icon = doc.context.stream(
            `${r} ${g} ${b} rg 0.5 0.5 17 17 re f 0.3 0.3 0.3 RG 0.7 w 0.5 0.5 17 17 re S 4 12.5 m 14 12.5 l S 4 9 m 14 9 l S 4 5.5 m 10 5.5 l S`,
            { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 18, 18] },
          );
          const common = { Type: 'Annot', Subtype: 'Text', Rect: pdfRect(o), M: PDFString.fromDate(new Date()), F: 4 };
          const parent = addAnnotation(
            page,
            doc.context.obj({
              ...common, Name: 'Comment', C: [r, g, b], Open: false,
              Contents: PDFHexString.fromText(o.text), T: PDFHexString.fromText(o.author),
              AP: { N: doc.context.register(icon) },
            } as never) as unknown as PDFDict,
          );
          for (const reply of o.replies) {
            if (!reply.text.trim()) continue;
            addAnnotation(
              page,
              doc.context.obj({
                ...common, IRT: parent, RT: 'R', Contents: PDFHexString.fromText(reply.text), T: PDFHexString.fromText(reply.author),
              } as never) as unknown as PDFDict,
            );
          }
          break;
        }
        case 'field': {
          const [x1, y1, x2, y2] = pdfRect(o);
          const place = {
            x: x1, y: y1, width: x2 - x1, height: y2 - y1, borderWidth: 1, borderColor: rgb(0.45, 0.45, 0.5), backgroundColor: rgb(1, 1, 1),
            ...(info.rotation ? { rotate: degrees(info.rotation) } : {}),
          };
          try {
            const form = doc.getForm();
            if (o.kind === 'checkbox') {
              const box = form.createCheckBox(o.name);
              box.addToPage(page, place);
              if (o.checked) box.check();
            } else {
              const field = form.createTextField(o.name);
              if (o.value) field.setText(o.value);
              field.addToPage(page, place);
              field.setFontSize(o.fontSize);
            }
            formTouched = true;
          } catch (e: any) {
            throw new ExportError(`The form field "${o.name}" on page ${pageIndex + 1} could not be created: ${e?.message ?? e}`);
          }
          break;
        }
        case 'table': {
          const layout = layoutTable(o);
          const h = layout.height;
          // Local frame with the origin at the table's bottom-left corner and y pointing up.
          inView(boxFrame({ x: o.x, y: o.y, height: h, rotation: o.rotation }), () => {
            if (o.fill) page.drawRectangle({ x: 0, y: 0, width: layout.width, height: h, color: hexToRgb(o.fill) });
            if (o.headerRow) page.drawRectangle({ x: 0, y: h - layout.rowY[1], width: layout.width, height: layout.rowY[1], color: hexToRgb(o.headerFill) });
            if (o.borderWidth > 0) {
              const line = { thickness: o.borderWidth, color: hexToRgb(o.borderColor), lineCap: LineCapStyle.Projecting };
              for (const x of layout.colX) page.drawLine({ start: { x, y: 0 }, end: { x, y: h }, ...line });
              for (const y of layout.rowY) page.drawLine({ start: { x: 0, y: h - y }, end: { x: layout.width, y: h - y }, ...line });
            }
          });
          const base = mul(translate(o.x, o.y), rotateDeg(o.rotation));
          for (const cell of layout.cells) {
            const pieces = await Promise.all(cell.runs.map((r) => piecesFor(r.text, cell.style, pageIndex)));
            if (pieces.every(Boolean)) cell.runs.forEach((run, k) => run.text.trim() && drawRun(base, run, pieces[k]!, cell.style));
          }
          break;
        }
        case 'mark': {
          const color = hexToRgb(o.color);
          const at = (fx: number, fy: number) => `${o.x + fx * o.width} ${o.y + fy * o.height}`;
          if (o.mark === 'dot') {
            inView(boxFrame(o), () => page.drawEllipse({ x: o.width / 2, y: o.height / 2, xScale: o.width * 0.32, yScale: o.height * 0.32, color, opacity: o.opacity }));
          } else {
            const d = o.mark === 'check' ? `M ${at(0.12, 0.55)} L ${at(0.4, 0.84)} L ${at(0.9, 0.16)}` : `M ${at(0.18, 0.18)} L ${at(0.82, 0.82)} M ${at(0.82, 0.18)} L ${at(0.18, 0.82)}`;
            inView(
              FLIP_Y,
              () => page.drawSvgPath(d, { x: 0, y: 0, borderColor: color, borderWidth: o.strokeWidth, borderOpacity: o.opacity, borderLineCap: LineCapStyle.Round }),
              [setLineJoin(LineJoinStyle.Round)],
            );
          }
          break;
        }
        case 'image': {
          const image = await imageFor(o.assetId);
          inView(boxFrame(o), () => page.drawImage(image, { x: 0, y: 0, width: o.width, height: o.height, opacity: o.opacity }));
          break;
        }
        case 'imagecut':
          // Its paint operator is gone; only when that was not possible is the picture covered.
          if (!removedCuts.has(o.id)) {
            coveredImagePages.add(pageIndex);
            inView(boxFrame(o), () => page.drawRectangle({ x: 0, y: 0, width: o.width, height: o.height, color: hexToRgb(o.fill) }));
          }
          break;
        case 'whiteout':
          inView(boxFrame(o), () => page.drawRectangle({ x: 0, y: 0, width: o.width, height: o.height, color: hexToRgb(o.fill) }));
          break;
        case 'highlight': {
          const color = hexToRgb(o.color);
          // Multiply keeps the text under a highlight as dark as it was.
          const blendMode = o.mode === 'highlight' ? BlendMode.Multiply : undefined;
          for (const r of markShapes(o)) {
            inView(boxFrame(r), () => page.drawRectangle({ x: 0, y: 0, width: r.width, height: r.height, color, opacity: o.opacity, blendMode }));
          }
          break;
        }
        case 'rect':
        case 'ellipse': {
          const common = {
            color: o.fill ? hexToRgb(o.fill) : undefined,
            borderColor: o.stroke && o.strokeWidth > 0 ? hexToRgb(o.stroke) : undefined,
            borderWidth: o.stroke ? o.strokeWidth : 0,
            opacity: o.fill ? o.opacity : undefined,
            borderOpacity: o.stroke ? o.opacity : undefined,
          };
          inView(boxFrame(o), () => {
            if (o.type === 'rect') page.drawRectangle({ x: 0, y: 0, width: o.width, height: o.height, ...common });
            else page.drawEllipse({ x: o.width / 2, y: o.height / 2, xScale: o.width / 2, yScale: o.height / 2, ...common });
          });
          break;
        }
        case 'line':
        case 'arrow': {
          const [x1, y1, x2, y2] = o.points;
          const color = hexToRgb(o.stroke);
          const len = Math.hypot(x2 - x1, y2 - y1) || 1;
          const ux = (x2 - x1) / len;
          const uy = (y2 - y1) / len;
          const head = o.type === 'arrow' ? arrowHeadSize(o.strokeWidth) : 0;
          // The shaft stops inside the head so the tip stays sharp.
          const ex = x2 - ux * head * 0.6;
          const ey = y2 - uy * head * 0.6;
          inView(FLIP_Y, () => {
            page.drawSvgPath(`M ${x1} ${y1} L ${o.type === 'arrow' ? ex : x2} ${o.type === 'arrow' ? ey : y2}`, {
              x: 0, y: 0, borderColor: color, borderWidth: o.strokeWidth, borderOpacity: o.opacity,
              borderLineCap: o.type === 'arrow' ? LineCapStyle.Butt : LineCapStyle.Round,
            });
            if (o.type === 'arrow') {
              const bx = x2 - ux * head;
              const by = y2 - uy * head;
              const nx = (-uy * head) / 2;
              const ny = (ux * head) / 2;
              page.drawSvgPath(`M ${x2} ${y2} L ${bx + nx} ${by + ny} L ${bx - nx} ${by - ny} Z`, {
                x: 0, y: 0, color, opacity: o.opacity, borderWidth: 0,
              });
            }
          });
          break;
        }
        case 'path': {
          const p = o.points;
          let d = `M ${p[0]} ${p[1]}`;
          if (p.length === 2) d += ` L ${p[0] + 0.01} ${p[1]}`;
          for (let k = 2; k + 1 < p.length; k += 2) d += ` L ${p[k]} ${p[k + 1]}`;
          inView(
            FLIP_Y,
            () =>
              page.drawSvgPath(d, {
                x: 0, y: 0, borderColor: hexToRgb(o.stroke), borderWidth: o.strokeWidth,
                borderOpacity: o.opacity, borderLineCap: LineCapStyle.Round,
              }),
            [setLineJoin(LineJoinStyle.Round)],
          );
          break;
        }
      }
      written++;
    }

    // The redaction boxes themselves go on top of everything, in solid black.
    for (const r of redactions) inView(boxFrame(r), () => page.drawRectangle({ x: 0, y: 0, width: r.width, height: r.height, color: rgb(0, 0, 0) }));

    // Text recognised on a scanned page (OCR) becomes an invisible text layer, so the
    // exported PDF can be searched and copied from. Words the user edited are left out.
    // Words that lie under a redaction are not written (that is what is being hidden).
    const words = (input.ocrText?.[pageIndex] ?? []).filter((w) => !touches({ x: w.x, y: w.baseline - w.fontSize, width: w.width, height: w.fontSize * 1.3 }));
    if (words.length) {
      // Words of changed table cells are left out too: the new value is drawn as real text.
      const masks = [...edits.flatMap((e) => layoutTextEdit(e).masks), ...cells.filter((c) => c.orig).map(cellGlyphBox)];
      const style: TextStyle = { fontFamily: 'Helvetica', fontSize: 10, bold: false, italic: false, underline: false, color: '#000000', align: 'left', opacity: 1 };
      for (const w of words) {
        const cx = w.x + w.width / 2;
        if (masks.some((m) => cx >= m.x && cx <= m.x + m.width && w.baseline >= m.y && w.baseline <= m.y + m.height + 2)) continue;
        const run: TextRun = { text: w.str, x: w.x, baseline: w.baseline, width: w.width, fontSize: w.fontSize };
        const fallbackBefore: boolean = usedFallback;
        const pieces = await piecesFor(w.str, style, pageIndex).catch(() => null);
        // Which font draws invisible text does not matter to anyone: no warning for it.
        usedFallback = fallbackBefore;
        // A word no font can encode is simply not added to the hidden layer.
        if (!pieces) {
          unsupported.pop();
          continue;
        }
        drawRun([1, 0, 0, 1, 0, 0], run, pieces, style, true);
        ocrWords++;
      }
    }
  }

  if (unsupported.length) {
    throw new ExportError('Some text uses characters the selected font cannot draw. Nothing was exported.', [...new Set(unsupported)]);
  }

  if (usedFallback) warnings.push('Characters missing from the chosen font were drawn with the bundled Noto Sans font.');
  if (cellsInFamily) {
    warnings.push(
      `${cellsInFamily} changed table cell${cellsInFamily > 1 ? 's use' : ' uses'} another weight of the PDF's own typeface, because the font of ${cellsInFamily > 1 ? 'those cells' : 'that cell'} lacks some digits.`,
    );
  }
  if (cellsOnScans) {
    notes.push(
      `${cellsOnScans} changed number${cellsOnScans > 1 ? 's' : ''} on scanned pages ${cellsOnScans > 1 ? 'were' : 'was'} covered with the paper colour and written in the font closest to the scan.`,
    );
  }
  if (cellsInOtherFont) {
    warnings.push(
      `${cellsInOtherFont} changed table cell${cellsInOtherFont > 1 ? 's' : ''} could not be written in the PDF's own font (it lacks some characters) and ${cellsInOtherFont > 1 ? 'use' : 'uses'} the closest standard font.`,
    );
  }
  if (droppedByRedaction) {
    warnings.push(
      droppedByRedaction + ' line' + (droppedByRedaction > 1 ? 's' : '') + ' of text, pictures or other items that you added overlapped a redaction and were left out, so that nothing under the black boxes stays in the file.',
    );
  }
  if (flattenedPages.length && !anyCleaning(input.privacy?.clean)) {
    warnings.push('The file still carries its properties, bookmarks, comments and attachments, which may mention what you redacted. Use File > Remove hidden data to clear them.');
  }
  if (unshaped) {
    warnings.push(
      'Some text is in a script that needs letter joining (for example Hindi or Arabic) but could not be shaped, ' +
        'either because the shaping engine did not load or because the text uses a standard font. Check those lines in the result.',
    );
  }
  if (rightToLeft) {
    warnings.push('Right-to-left text was shaped line by line. Lines that mix it with numbers or Latin words may be ordered incorrectly.');
  }
  if (coveredImagePages.size) {
    warnings.push(
      `On page ${[...coveredImagePages].map((p) => p + 1).join(', ')} a picture of the original document could not be taken out of the page and was covered instead.`,
    );
  }
  if (coveredPages.size) {
    warnings.push(
      `On page ${[...coveredPages].map((p) => p + 1).join(', ')} some replaced text could not be taken out of the file and was covered instead. ` +
        'It is hidden but can still be found by search. Use Secure redact if it must be removed.',
    );
  }

  // Values typed into the form fields the PDF already had.
  const values = Object.entries(input.formValues ?? {});
  if (values.length) {
    const failed: string[] = [];
    const form = doc.getForm();
    for (const [name, value] of values) {
      try {
        const field = form.getField(name);
        if (field instanceof PDFTextField) field.setText(String(value));
        else if (field instanceof PDFCheckBox) value ? field.check() : field.uncheck();
        else if (field instanceof PDFRadioGroup) value ? field.select(String(value)) : field.clear();
        else if (field instanceof PDFDropdown || field instanceof PDFOptionList) field.select(String(value));
        else throw new Error('unsupported field type');
        formTouched = true;
      } catch {
        failed.push(name);
      }
    }
    if (failed.length) warnings.push(`These form fields could not be filled: ${failed.join(', ')}.`);
  }

  if (input.privacy?.props) notes.push(...applyProperties(doc, input.privacy.props));
  // Remove every object nothing points to any more (deleted and flattened pages, removed data),
  // so that it is not left inside the saved file where only the viewers cannot see it.
  if (flattenedPages.length > 0 || structureChanged || input.privacy?.props || anyCleaning(input.privacy?.clean)) pruneUnreachable(doc);

  onProgress?.(pageIndexes.length, pageIndexes.length, 'Saving PDF');
  let bytes: Uint8Array;
  try {
    bytes = await doc.save();
  } catch (e: any) {
    if (!formTouched) throw new ExportError(`The edited PDF could not be serialised: ${e?.message ?? e}`);
    // Some forms cannot have the look of their fields rebuilt; the values are still saved.
    try {
      bytes = await doc.save({ updateFieldAppearances: false });
      warnings.push('The look of some form fields could not be refreshed. Their values are saved; a PDF viewer will redraw them.');
    } catch (e2: any) {
      throw new ExportError(`The edited PDF could not be serialised: ${e2?.message ?? e2}`);
    }
  }

  // Validation: the result must parse again and keep every page.
  try {
    const check = await PDFDocument.load(bytes, { updateMetadata: false });
    if (check.getPageCount() !== input.pages.length) throw new Error('page count changed');
  } catch (e: any) {
    throw new ExportError(`The exported PDF failed validation (${e?.message ?? e}). Nothing was downloaded.`);
  }

  return { bytes, pagesModified: pageIndexes.length, objectsWritten: written, flattenedPages, removedGlyphs, removedImages, shapedRuns, structureChanged, ocrWords, notes, warnings };
}

/**
 * Makes the document's pages match the editor's page list: order, deleted pages, blank
 * pages, pages taken from other PDFs and rotation. The document is changed in place, so
 * bookmarks, form fields and metadata of the original survive. Returns true if anything changed.
 */
async function applyPageStructure(doc: PDFDocument, input: ExportInput, notes: string[]): Promise<boolean> {
  const originals = doc.getPages();
  const slots = input.pages;
  for (const p of slots) {
    if (p.source === 'main' && !originals[p.srcIndex]) throw new ExportError('The page list refers to a page the PDF does not have.');
    if (p.source !== 'main' && p.source !== 'blank' && !input.sources?.[p.source]) {
      throw new ExportError(`The PDF that page ${p.index + 1} was added from is no longer available.`);
    }
  }
  const sameOrder = slots.length === originals.length && slots.every((p, i) => p.source === 'main' && p.srcIndex === i);
  if (!sameOrder) {
    // A page taken out of its place in the page tree must carry what it inherited from there.
    for (const pg of originals) {
      for (const key of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) {
        const name = PDFName.of(key);
        if (!pg.node.has(name)) {
          const inherited = pg.node.getInheritableAttribute(name);
          if (inherited) pg.node.set(name, inherited);
        }
      }
    }
    // A page that appears more than once (a duplicate) needs its own copy for every extra use.
    const copied = new Map<string, PDFPage[]>();
    const queue = (key: string, pages: PDFPage[]) => copied.set(key, [...(copied.get(key) ?? []), ...pages]);
    const seenMain = new Set<number>();
    const extraMain: number[] = [];
    for (const p of slots) {
      if (p.source !== 'main') continue;
      if (seenMain.has(p.srcIndex)) extraMain.push(p.srcIndex);
      seenMain.add(p.srcIndex);
    }
    if (extraMain.length) {
      const pages = await doc.copyPages(doc, extraMain);
      extraMain.forEach((idx, k) => queue(`main:${idx}`, [pages[k]]));
    }
    for (let i = originals.length - 1; i >= 0; i--) doc.removePage(i);

    for (const source of new Set(slots.map((p) => p.source))) {
      if (source === 'main' || source === 'blank') continue;
      let src: PDFDocument;
      try {
        src = await PDFDocument.load(input.sources![source], { updateMetadata: false });
      } catch (e: any) {
        throw new ExportError(`An added PDF could not be read for export: ${e?.message ?? e}`);
      }
      const wanted = slots.filter((p) => p.source === source).map((p) => p.srcIndex);
      const pages = await doc.copyPages(src, wanted);
      wanted.forEach((idx, k) => queue(`${source}:${idx}`, [pages[k]]));
    }

    const kept = new Set<number>();
    for (const p of slots) {
      if (p.source === 'main') {
        // First use: the original page itself. Further uses: its copies.
        doc.addPage(kept.has(p.srcIndex) ? copied.get(`main:${p.srcIndex}`)!.shift()! : originals[p.srcIndex]);
        kept.add(p.srcIndex);
      } else if (p.source === 'blank') {
        doc.addPage([p.viewBox[2] - p.viewBox[0], p.viewBox[3] - p.viewBox[1]]);
      } else {
        doc.addPage(copied.get(`${p.source}:${p.srcIndex}`)!.shift()!);
      }
    }
    // Deleted pages: remove the page object and its content so their text is not left in the file,
    // except content that pages still in the file share (some programs draw a common part once).
    const goneAnnotations = new Set<string>();
    const contentRefs = (node: PDFDict) => {
      const contents = node.get(PDFName.of('Contents'));
      return (contents instanceof PDFArray ? contents.asArray() : [contents]).filter((r): r is PDFRef => r instanceof PDFRef);
    };
    const inUse = new Set(doc.getPages().flatMap((pg) => contentRefs(pg.node).map((r) => r.tag)));
    originals.forEach((pg, i) => {
      if (kept.has(i)) return;
      annotationRefs(doc, pg.node).forEach((t) => goneAnnotations.add(t));
      for (const r of contentRefs(pg.node)) if (!inUse.has(r.tag)) doc.context.delete(r);
      doc.context.delete(pg.ref);
    });
    dropFieldsOfRemovedPages(doc, goneAnnotations);
    // The accessibility tags of a tagged PDF repeat the text of its pages as alternative text.
    if (kept.size < originals.length && dropStructureTree(doc)) notes.push('Accessibility tags (they could repeat the text of deleted pages)');
  }
  let rotated = false;
  slots.forEach((p, i) => {
    if (!p.userRotation) return;
    doc.getPage(i).setRotation(degrees(p.rotation));
    rotated = true;
  });
  return !sameOrder || rotated;
}

/** Decoded content of a page (all its content streams joined), or null if it cannot be read. */
function readPageContent(doc: PDFDocument, page: PDFPage): Uint8Array | null {
  const contents = page.node.Contents();
  if (!contents) return null;
  const streams = contents instanceof PDFArray ? contents.asArray().map((r) => doc.context.lookup(r)) : [contents];
  const parts: Uint8Array[] = [];
  for (const s of streams) {
    // A part the file no longer has draws nothing, as in every viewer.
    if (s === undefined) continue;
    if (!(s instanceof PDFRawStream)) return null;
    parts.push(decodePDFRawStream(s).decode());
  }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length + 1, 0));
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
    out[off++] = 10; // streams are separated by white space
  }
  return out;
}

/**
 * Area of the glyphs of a changed table cell (its old text, or the text whose font it
 * borrows). Only glyph centres inside it count, so it is kept within the line.
 */
export function cellGlyphBox(o: CellEditObject): Rect {
  const b = o.orig ?? o.anchor!;
  const top = Math.max(b.top, o.baseline - o.fontSize * 0.95);
  const bottom = Math.min(b.bottom, o.baseline + o.fontSize * 0.3);
  // Scanned ink is blurred over a pixel or two around the recognised box.
  const pad = o.scan ? 1 : 0.5;
  return { x: b.x - pad, y: top, width: b.right - b.x + pad * 2, height: Math.max(1, bottom - top) };
}

/** Arrow head length (= width) used by both the screen renderer and the exporter. */
export const arrowHeadSize = (strokeWidth: number) => Math.max(8, strokeWidth * 4);

/** Convenience for callers that only have a PDFPage (tests): derive PageInfo like PDF.js would. */
export function pageInfoFromPdfLib(page: PDFPage, index: number): PageInfo {
  const crop = page.getCropBox();
  return makePageInfo(
    {
      id: `main:${index}`, source: 'main', srcIndex: index, userUnit: 1, baseRotation: page.getRotation().angle,
      viewBox: [crop.x, crop.y, crop.x + crop.width, crop.y + crop.height],
    },
    index,
  );
}
