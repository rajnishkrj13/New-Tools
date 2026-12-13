import type { PDFPageProxy } from 'pdfjs-dist';
import * as pdfjs from 'pdfjs-dist';

/**
 * The fonts PDF.js loaded from the document, for drawing changed text on screen exactly as
 * PDF.js draws the page: PDF.js renames glyphs inside the fonts it loads, so each character
 * is drawn with the glyph code PDF.js gave it, at the width the PDF gives it.
 */

export interface PdfFace {
  /** CSS font shorthand without the size, as PDF.js sets it. */
  css: (size: number) => string;
  bold: boolean;
  italic: boolean;
  /** Character → glyph code in the loaded font and advance (thousandths of the font size). */
  chars: Map<string, { fontChar: string; width: number }>;
}

/** By PDF.js font name, which names the document too (g_d<doc>_f<font>), so documents never mix. */
const faces = new Map<string, PdfFace>();
const learned = new WeakSet<object>();

export const faceOf = (fontName: string): PdfFace | undefined => faces.get(fontName);

/**
 * The face to draw `text` with in place of the font `fontName`: that font when it has every
 * character, else another font of the same document with the same slant that has them
 * (a subset often lacks digits its document never used in that weight). `fakeBold` asks
 * for the text to be drawn heavier, as the exporter does.
 */
export function faceForText(fontName: string, text: string): { face: PdfFace; fakeBold: boolean } | null {
  const own = faces.get(fontName);
  const has = (f: PdfFace) => [...text].every((ch) => f.chars.has(ch));
  if (own && has(own)) return { face: own, fakeBold: false };
  if (!own) return null;
  const doc = fontName.replace(/_f\d+$/, '_');
  const others = [...faces.entries()].filter(([name, f]) => name !== fontName && name.startsWith(doc) && f.italic === own.italic && (!f.bold || own.bold) && has(f));
  const best = others.sort((a, b) => Number(b[1].bold) - Number(a[1].bold))[0];
  return best ? { face: best[1], fakeBold: own.bold && !best[1].bold } : null;
}

/** Share of a page's text drawn invisibly (render mode 3 or 7), by page: a scanner's searchable layer. */
const hidden = new WeakMap<object, number>();
export const hiddenTextShare = (page: PDFPageProxy): number => hidden.get(page) ?? 0;

/** Records the characters a page draws with each font (its operator list is cached by PDF.js). */
export async function learnFaces(page: PDFPageProxy): Promise<void> {
  if (learned.has(page)) return;
  learned.add(page);
  let list: { fnArray: ArrayLike<number>; argsArray: ArrayLike<any> };
  try {
    list = await page.getOperatorList();
  } catch {
    return;
  }
  const OPS = pdfjs.OPS as unknown as Record<string, number>;
  let current: PdfFace | null = null;
  let fm0 = 0.001;
  let mode = 0;
  const modes: number[] = [];
  let shown = 0;
  let unseen = 0;
  for (let i = 0; i < list.fnArray.length; i++) {
    const fn = list.fnArray[i];
    const a = list.argsArray[i];
    if (fn === OPS.save) modes.push(mode);
    else if (fn === OPS.restore) mode = modes.pop() ?? 0;
    else if (fn === OPS.setTextRenderingMode) mode = Number(a?.[0]) || 0;
    if (fn === OPS.showText) {
      const n = ((a?.[0] ?? []) as any[]).filter((g) => g && typeof g === 'object').length;
      if (mode === 3 || mode === 7) unseen += n;
      else shown += n;
    }
    if (fn === OPS.setFont) {
      const name = a?.[0];
      current = typeof name === 'string' ? faceFor(page, name) : null;
      fm0 = current ? (fontObject(page, name)?.fontMatrix?.[0] ?? 0.001) : 0.001;
    } else if (fn === OPS.showText && current) {
      for (const g of (a?.[0] ?? []) as any[]) {
        if (!g || typeof g !== 'object' || typeof g.unicode !== 'string' || [...g.unicode].length !== 1) continue;
        if (g.isInFont === false || current.chars.has(g.unicode)) continue;
        current.chars.set(g.unicode, { fontChar: g.fontChar, width: (g.width || 0) * fm0 * 1000 });
      }
    }
  }
  if (shown + unseen) hidden.set(page, unseen / (shown + unseen));
}

function fontObject(page: PDFPageProxy, name: string): any {
  for (const objs of [(page as any).commonObjs, (page as any).objs]) {
    try {
      if (objs?.has(name)) return objs.get(name);
    } catch {
      /* not resolved */
    }
  }
  return null;
}

function faceFor(page: PDFPageProxy, name: string): PdfFace | null {
  const known = faces.get(name);
  if (known) return known;
  const f = fontObject(page, name);
  if (!f) return null;
  const weight = f.black ? '900' : f.bold ? 'bold' : 'normal';
  const style = f.italic ? 'italic' : 'normal';
  const fallback = f.fallbackName || 'sans-serif';
  // Without a font file (a standard font the PDF does not embed) PDF.js draws with a system font.
  const family = f.missingFile ? fallback : `"${f.loadedName ?? name}", ${fallback}`;
  const face: PdfFace = {
    css: (size) => `${style} ${weight} ${size}px ${family}`,
    bold: !!(f.bold || f.black),
    italic: !!f.italic,
    chars: new Map(),
  };
  faces.set(name, face);
  return face;
}
