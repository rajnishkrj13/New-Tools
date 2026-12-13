import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFPage, PDFRawStream, PDFRef, PDFStream, decodePDFRawStream } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { GlyphEncoder } from './TextRemover';

/**
 * Writing new characters in a font the PDF already has, so changed text looks exactly like
 * the text around it.
 *
 * A character is written with, in this order:
 *   1. the code the page itself uses for it in that font,
 *   2. the code the font's ToUnicode map gives it,
 *   3. for TrueType fonts embedded whole (CID = glyph id), the glyph the font program has for
 *      it: its width and Unicode value are then added to the font, so it shows and copies
 *      correctly.
 * When none works the character cannot be written in this font and the caller draws the
 * text with another font instead.
 */

const streamBytes = (doc: PDFDocument, obj: unknown): Uint8Array | null => {
  const s = obj instanceof PDFRef ? doc.context.lookup(obj) : obj;
  try {
    if (s instanceof PDFRawStream) return decodePDFRawStream(s).decode();
    if (s instanceof PDFStream) return s.getContents();
  } catch {
    /* unreadable */
  }
  return null;
};

const latin1 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return s;
};

const utf16 = (hex: string) => {
  const units: number[] = [];
  for (let i = 0; i + 3 < hex.length; i += 4) units.push(parseInt(hex.slice(i, i + 4), 16));
  if (hex.length === 2) units.push(parseInt(hex, 16));
  return String.fromCharCode(...units);
};

/** Code → text of a ToUnicode CMap (bfchar and bfrange sections). */
export function parseToUnicode(cmap: string): Map<number, string> {
  const out = new Map<number, string>();
  for (const block of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const m of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g)) out.set(parseInt(m[1], 16), utf16(m[2]));
  }
  for (const block of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const m of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]*>|\[[^\]]*\])/g)) {
      const lo = parseInt(m[1], 16);
      const hi = parseInt(m[2], 16);
      if (hi < lo || hi - lo > 65535) continue;
      if (m[3].startsWith('[')) {
        const list = [...m[3].matchAll(/<([0-9a-fA-F]*)>/g)].map((x) => utf16(x[1]));
        list.forEach((t, i) => lo + i <= hi && out.set(lo + i, t));
      } else {
        const base = m[3].slice(1, -1);
        const head = base.slice(0, -4);
        const last = parseInt(base.slice(-4) || '0', 16);
        for (let c = lo; c <= hi; c++) out.set(c, utf16(head) + String.fromCharCode(last + c - lo));
      }
    }
  }
  return out;
}

/** Widths of a CIDFont's /W array, by CID. */
function parseW(arr: PDFArray | undefined): Map<number, number> {
  const out = new Map<number, number>();
  if (!arr) return out;
  const items = arr.asArray();
  const num = (o: unknown) => (o instanceof PDFNumber ? o.asNumber() : NaN);
  for (let i = 0; i < items.length; ) {
    const first = num(items[i]);
    const next = items[i + 1];
    if (next instanceof PDFArray) {
      next.asArray().forEach((w, k) => out.set(first + k, num(w)));
      i += 2;
    } else {
      const last = num(next);
      const w = num(items[i + 2]);
      for (let c = first; c <= last && c - first < 65536; c++) out.set(c, w);
      i += 3;
    }
  }
  return out;
}

interface Glyph {
  code: number[];
  w0: number;
}

class Codec implements GlyphEncoder {
  /** Characters this codec could write, found so far. */
  private cache = new Map<string, Glyph | null>();
  constructor(private readonly lookup: (ch: string) => Glyph | null) {}
  encode(text: string, seen: Map<string, { code: number[]; w0: number }>) {
    const codes: number[][] = [];
    const widths: number[] = [];
    for (const ch of text) {
      let g: Glyph | null | undefined = seen.get(ch);
      if (!g) {
        if (!this.cache.has(ch)) this.cache.set(ch, this.lookup(ch));
        g = this.cache.get(ch);
      }
      if (!g) return null;
      codes.push(g.code);
      widths.push(g.w0);
    }
    return { codes, widths };
  }
}

const codecs = new WeakMap<PDFDict, GlyphEncoder | null>();

/** Encoder for a font of a page, by its resource name; null when the font cannot be written to. */
export function encoderForPageFont(doc: PDFDocument, page: PDFPage, resource: string): GlyphEncoder | null {
  try {
    const fonts = page.node.Resources()?.lookupMaybe(PDFName.of('Font'), PDFDict);
    const font = fonts?.lookupMaybe(PDFName.of(resource), PDFDict);
    if (!font) return null;
    if (!codecs.has(font)) codecs.set(font, makeCodec(doc, font));
    return codecs.get(font) ?? null;
  } catch {
    return null;
  }
}

function makeCodec(doc: PDFDocument, font: PDFDict): GlyphEncoder | null {
  const subtype = font.lookup(PDFName.of('Subtype'));
  const toUni = streamBytes(doc, font.get(PDFName.of('ToUnicode')));
  const uniMap = toUni ? parseToUnicode(latin1(toUni)) : new Map<number, string>();
  const byChar = new Map<string, number>();
  for (const [code, text] of uniMap) if ([...text].length === 1 && !byChar.has(text)) byChar.set(text, code);

  if (subtype === PDFName.of('Type0')) {
    if (font.lookup(PDFName.of('Encoding')) !== PDFName.of('Identity-H')) return new Codec(() => null);
    const desc = font.lookup(PDFName.of('DescendantFonts'), PDFArray).lookup(0, PDFDict);
    const widths = parseW(desc.lookupMaybe(PDFName.of('W'), PDFArray));
    const dw = (desc.lookupMaybe(PDFName.of('DW'), PDFNumber) as PDFNumber | undefined)?.asNumber() ?? 1000;
    const widthOf = (cid: number) => widths.get(cid) ?? dw;
    // The font program, for characters the document never used: only when CIDs are glyph ids.
    let program: any = undefined;
    const loadProgram = () => {
      if (program !== undefined) return program;
      program = null;
      const gidMap = desc.lookup(PDFName.of('CIDToGIDMap'));
      if (desc.lookup(PDFName.of('Subtype')) !== PDFName.of('CIDFontType2') || (gidMap && gidMap !== PDFName.of('Identity'))) return null;
      const descriptor = desc.lookupMaybe(PDFName.of('FontDescriptor'), PDFDict);
      const bytes = streamBytes(doc, descriptor?.get(PDFName.of('FontFile2')));
      if (!bytes) return null;
      try {
        program = fontkit.create(bytes);
      } catch {
        program = null;
      }
      return program;
    };
    return new Codec((ch) => {
      const known = byChar.get(ch);
      if (known !== undefined) return { code: [known >> 8, known & 255], w0: widthOf(known) };
      const f = loadProgram();
      const cp = ch.codePointAt(0)!;
      let glyph: any;
      try {
        // A subset program often has no character map at all: then only the codes above work.
        if (!f || !f.hasGlyphForCodePoint(cp)) return null;
        glyph = f.glyphForCodePoint(cp);
      } catch {
        return null;
      }
      const cid = glyph?.id;
      if (!cid || cid > 65535) return null;
      // Subsetting can keep a glyph's slot but empty it: such a glyph would show nothing.
      try {
        if (ch.trim() && (!glyph.advanceWidth || !glyph.path?.commands?.length)) return null;
      } catch {
        return null;
      }
      // Another character already uses this glyph: write the code, the map stays as it is.
      const used = uniMap.get(cid);
      const w0 = widths.has(cid) ? widths.get(cid)! : Math.round((glyph.advanceWidth * 1000) / f.unitsPerEm);
      if (!widths.has(cid)) {
        widths.set(cid, w0);
        addWidth(doc, desc, cid, w0);
      }
      if (used === undefined) {
        uniMap.set(cid, ch);
        byChar.set(ch, cid);
        addToUnicode(doc, font, cid, ch);
      }
      return { code: [cid >> 8, cid & 255], w0 };
    });
  }

  if (subtype === PDFName.of('TrueType') || subtype === PDFName.of('Type1') || subtype === PDFName.of('MMType1')) {
    const first = (font.lookupMaybe(PDFName.of('FirstChar'), PDFNumber) as PDFNumber | undefined)?.asNumber() ?? 0;
    const widthArr = font.lookupMaybe(PDFName.of('Widths'), PDFArray);
    const widthOf = (code: number) => {
      const w = widthArr?.lookupMaybe(code - first, PDFNumber) as PDFNumber | undefined;
      return w?.asNumber();
    };
    return new Codec((ch) => {
      // Only codes the font maps to this character; a subset may lack anything else.
      const code = byChar.get(ch);
      if (code === undefined || code > 255) return null;
      const w0 = widthOf(code);
      return w0 ? { code: [code], w0 } : null;
    });
  }
  return new Codec(() => null);
}

interface FontLook {
  family: string | null;
  bold: boolean;
  italic: boolean;
}

const looks = new WeakMap<PDFDict, FontLook>();

/** Family, weight and slant of a font of the PDF, from its names and its font program. */
function lookOf(doc: PDFDocument, font: PDFDict): FontLook {
  const known = looks.get(font);
  if (known) return known;
  let desc: PDFDict | undefined = font;
  if (font.lookup(PDFName.of('Subtype')) === PDFName.of('Type0')) {
    desc = font.lookupMaybe(PDFName.of('DescendantFonts'), PDFArray)?.lookupMaybe(0, PDFDict);
  }
  const descriptor = desc?.lookupMaybe(PDFName.of('FontDescriptor'), PDFDict);
  const nameOf = (o: unknown) => (o instanceof PDFName ? o.decodeText() : '');
  let name = (nameOf(descriptor?.lookup(PDFName.of('FontName'))) || nameOf(font.lookup(PDFName.of('BaseFont')))).replace(/^[A-Z]{6}\+/, '');
  let family: string | null = null;
  // Office writes names such as "CIDFont+F1": the font program still knows its real name.
  const program = streamBytes(doc, descriptor?.get(PDFName.of('FontFile2'))) ?? streamBytes(doc, descriptor?.get(PDFName.of('FontFile3')));
  if (program) {
    try {
      const f: any = fontkit.create(program);
      if (f.postscriptName) name = f.postscriptName;
      family = f.familyName || null;
    } catch {
      /* names only */
    }
  }
  const generic = /^CIDFont\+F\d+$|^F\d+$/.test(name);
  if (!family && name && !generic) family = name.replace(/[-,](bold|italic|oblique|regular|black|semibold|light|mt|ps)+.*$/i, '');
  const weight = (descriptor?.lookupMaybe(PDFName.of('FontWeight'), PDFNumber) as PDFNumber | undefined)?.asNumber() ?? 0;
  const angle = (descriptor?.lookupMaybe(PDFName.of('ItalicAngle'), PDFNumber) as PDFNumber | undefined)?.asNumber() ?? 0;
  const look = {
    family: family?.toLowerCase() ?? null,
    bold: /bold|black|heavy|semibold|demi/i.test(name) || weight >= 600,
    italic: /italic|oblique/i.test(name) || Math.abs(angle) > 0.5,
  };
  looks.set(font, look);
  return look;
}

/**
 * Another font of the page from the same family that can write `text` (usually the regular
 * weight of a bold font whose subset lacks some digits). `fakeBold` asks for the text to be
 * drawn heavier, to stand in for the bold weight.
 */
export function familyFontFor(
  doc: PDFDocument,
  page: PDFPage,
  resource: string,
  text: string,
): { resource: string; codes: number[][]; widths: number[]; fakeBold: boolean } | null {
  try {
    const fonts = page.node.Resources()?.lookupMaybe(PDFName.of('Font'), PDFDict);
    const own = fonts?.lookupMaybe(PDFName.of(resource), PDFDict);
    if (!fonts || !own) return null;
    const want = lookOf(doc, own);
    if (!want.family) return null;
    const found: { resource: string; codes: number[][]; widths: number[]; fakeBold: boolean }[] = [];
    for (const [key] of fonts.entries()) {
      const name = key.decodeText();
      if (name === resource) continue;
      const dict = fonts.lookupMaybe(key, PDFDict);
      if (!dict) continue;
      const look = lookOf(doc, dict);
      if (look.family !== want.family || look.italic !== want.italic || (look.bold && !want.bold)) continue;
      const enc = encoderForPageFont(doc, page, name)?.encode(text, new Map());
      if (enc) found.push({ resource: name, ...enc, fakeBold: want.bold && !look.bold });
    }
    return found.sort((a, b) => Number(a.fakeBold) - Number(b.fakeBold))[0] ?? null;
  } catch {
    return null;
  }
}

/** Gives a glyph its width in the CIDFont, so viewers advance by the right amount. */
function addWidth(doc: PDFDocument, desc: PDFDict, cid: number, w0: number) {
  let w = desc.lookupMaybe(PDFName.of('W'), PDFArray);
  if (!w) {
    w = doc.context.obj([]);
    desc.set(PDFName.of('W'), w);
  }
  w.push(PDFNumber.of(cid));
  w.push(doc.context.obj([w0]));
}

/** Tells the ToUnicode map which character a glyph is, so the new text can be searched and copied. */
function addToUnicode(doc: PDFDocument, font: PDFDict, cid: number, ch: string) {
  const ref = font.get(PDFName.of('ToUnicode'));
  const bytes = streamBytes(doc, ref);
  if (!bytes) return;
  const text = latin1(bytes);
  const at = text.lastIndexOf('endcmap');
  if (at < 0) return;
  const hex = (n: number) => n.toString(16).toUpperCase().padStart(4, '0');
  const dst = [...ch].map((c) => {
    const cp = c.codePointAt(0)!;
    if (cp < 0x10000) return hex(cp);
    const v = cp - 0x10000;
    return hex(0xd800 + (v >> 10)) + hex(0xdc00 + (v & 1023));
  });
  const entry = `1 beginbfchar\n<${hex(cid)}> <${dst.join('')}>\nendbfchar\n`;
  const next = text.slice(0, at) + entry + text.slice(at);
  const stream = doc.context.flateStream(Uint8Array.from(next, (c) => c.charCodeAt(0) & 255));
  if (ref instanceof PDFRef) doc.context.assign(ref, stream);
  else font.set(PDFName.of('ToUnicode'), doc.context.register(stream));
}
