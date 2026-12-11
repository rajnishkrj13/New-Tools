/**
 * Reading and changing the resolution (DPI) recorded in a JPG or PNG file, without touching
 * the picture: only the few bytes that record it change.
 *
 * A JPG can record it in three places, and programs read different ones: the JFIF header
 * (dots per inch or per cm), the EXIF data (XResolution, YResolution, ResolutionUnit) and
 * Photoshop's own resource block. All that are present are set; a JFIF header is added when the
 * file has none. A PNG records it in its pHYs chunk, in pixels per metre.
 */

export type DpiFormat = 'jpeg' | 'png';

export interface ImageFacts {
  format: DpiFormat;
  /** As shown, after the turn recorded by the camera (EXIF orientation). */
  width: number;
  height: number;
  /** The resolution recorded in the file, to the nearest whole DPI; null when none is. */
  dpi: { x: number; y: number } | null;
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const INCH = 0.0254;

export function formatOf(b: Uint8Array): DpiFormat | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length > 8 && PNG_SIGNATURE.every((v, i) => b[i] === v)) return 'png';
  return null;
}

const u16be = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u32be = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const put16be = (b: Uint8Array, i: number, v: number) => ((b[i] = (v >> 8) & 255), (b[i + 1] = v & 255));
const put32be = (b: Uint8Array, i: number, v: number) => {
  b[i] = (v >>> 24) & 255;
  b[i + 1] = (v >>> 16) & 255;
  b[i + 2] = (v >>> 8) & 255;
  b[i + 3] = v & 255;
};
const ascii = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));

function concat(...parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

// ---- JPG ------------------------------------------------------------------------------------------

interface Segment {
  marker: number;
  /** Where the marker starts, where its data starts and where the next segment starts. */
  start: number;
  data: number;
  end: number;
}

/** The segments before the picture data starts. */
function segments(b: Uint8Array): Segment[] {
  const out: Segment[] = [];
  let i = 2;
  while (i + 3 < b.length && b[i] === 0xff) {
    let marker = b[i + 1];
    while (marker === 0xff && i + 2 < b.length) marker = b[++i + 1];
    if (marker === 0xda || marker === 0xd9) break; // the picture data, or the end
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      i += 2;
      continue;
    }
    const length = u16be(b, i + 2);
    if (length < 2 || i + 2 + length > b.length) break;
    out.push({ marker, start: i, data: i + 4, end: i + 2 + length });
    i += 2 + length;
  }
  return out;
}

const isJfif = (b: Uint8Array, s: Segment) => s.marker === 0xe0 && s.end - s.data >= 12 && ascii(b, s.data, 5) === 'JFIF\0';
const isExif = (b: Uint8Array, s: Segment) => s.marker === 0xe1 && s.end - s.data >= 14 && ascii(b, s.data, 6) === 'Exif\0\0';
const isPhotoshop = (b: Uint8Array, s: Segment) => s.marker === 0xed && s.end - s.data >= 14 && ascii(b, s.data, 14) === 'Photoshop 3.0\0';
const isFrame = (m: number) => m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;

interface ExifEntry {
  tag: number;
  type: number;
  count: number;
  /** Where the entry's 4-byte value field is. */
  field: number;
}

/** The first IFD of a segment's EXIF data, with the means to read and write numbers in its byte order. */
function exifIfd0(b: Uint8Array, s: Segment) {
  const tiff = s.data + 6;
  const little = b[tiff] === 0x49 && b[tiff + 1] === 0x49;
  if (!little && !(b[tiff] === 0x4d && b[tiff + 1] === 0x4d)) return null;
  const r16 = (i: number) => (little ? b[i] | (b[i + 1] << 8) : u16be(b, i));
  const r32 = (i: number) => (little ? (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0 : u32be(b, i));
  const w16 = (o: Uint8Array, i: number, v: number) => (little ? ((o[i] = v & 255), (o[i + 1] = (v >> 8) & 255)) : put16be(o, i, v));
  const w32 = (o: Uint8Array, i: number, v: number) => (little ? ((o[i] = v & 255), (o[i + 1] = (v >> 8) & 255), (o[i + 2] = (v >> 16) & 255), (o[i + 3] = (v >>> 24) & 255)) : put32be(o, i, v));
  const ifd = tiff + r32(tiff + 4);
  if (ifd + 2 > s.end) return null;
  const entries: ExifEntry[] = [];
  const n = r16(ifd);
  for (let k = 0; k < n && ifd + 2 + 12 * (k + 1) <= s.end; k++) {
    const e = ifd + 2 + 12 * k;
    entries.push({ tag: r16(e), type: r16(e + 2), count: r32(e + 4), field: e + 8 });
  }
  /** Where a single RATIONAL value is, if it lies inside the segment. */
  const rational = (e: ExifEntry) => {
    const at = tiff + r32(e.field);
    return e.type === 5 && e.count === 1 && at + 8 <= s.end ? at : null;
  };
  return { entries, r16, r32, w16, w32, rational };
}

/** Photoshop's resolution resource (8BIM 0x03ED): where its 16 bytes start. */
function photoshopResolution(b: Uint8Array, s: Segment): number | null {
  let i = s.data + 14;
  while (i + 12 <= s.end && ascii(b, i, 4) === '8BIM') {
    const id = u16be(b, i + 4);
    const nameLength = b[i + 6];
    const sizeAt = i + 6 + ((nameLength + 2) & ~1); // a Pascal string padded to an even length
    if (sizeAt + 4 > s.end) return null;
    const size = u32be(b, sizeAt);
    const data = sizeAt + 4;
    if (id === 0x03ed && size >= 16 && data + 16 <= s.end) return data;
    i = data + size + (size & 1);
  }
  return null;
}

function readJpeg(b: Uint8Array): ImageFacts | null {
  const segs = segments(b);
  const frame = segs.find((s) => isFrame(s.marker));
  if (!frame || frame.end - frame.data < 5) return null;
  let width = u16be(b, frame.data + 3);
  let height = u16be(b, frame.data + 1);
  let dpi: ImageFacts['dpi'] = null;

  const jfif = segs.find((s) => isJfif(b, s));
  if (jfif) {
    const unit = b[jfif.data + 7];
    const k = unit === 1 ? 1 : unit === 2 ? 2.54 : 0;
    if (k) dpi = { x: Math.round(u16be(b, jfif.data + 8) * k), y: Math.round(u16be(b, jfif.data + 10) * k) };
  }
  const exif = segs.find((s) => isExif(b, s));
  const ifd = exif && exifIfd0(b, exif);
  if (ifd) {
    const tag = (t: number) => ifd.entries.find((e) => e.tag === t);
    const orientation = tag(0x0112);
    if (orientation && orientation.type === 3 && ifd.r16(orientation.field) >= 5) [width, height] = [height, width];
    if (!dpi) {
      const unit = tag(0x0128);
      const k = !unit || ifd.r16(unit.field) === 2 ? 1 : ifd.r16(unit.field) === 3 ? 2.54 : 0;
      const value = (t: number) => {
        const e = tag(t);
        const at = e && ifd.rational(e);
        return at === null || at === undefined ? 0 : ifd.r32(at) / (ifd.r32(at + 4) || 1);
      };
      const x = value(0x011a);
      const y = value(0x011b);
      if (k && x && y) dpi = { x: Math.round(x * k), y: Math.round(y * k) };
    }
  }
  if (!dpi) {
    const ps = segs.find((s) => isPhotoshop(b, s));
    const at = ps && photoshopResolution(b, ps);
    if (at) dpi = { x: Math.round(u32be(b, at) / 65536), y: Math.round(u32be(b, at + 8) / 65536) };
  }
  return { format: 'jpeg', width, height, dpi };
}

function setJpeg(b: Uint8Array, dpi: number): Uint8Array {
  const segs = segments(b);
  const out = b.slice();
  for (const s of segs) {
    if (isJfif(b, s)) {
      out[s.data + 7] = 1; // dots per inch
      put16be(out, s.data + 8, dpi);
      put16be(out, s.data + 10, dpi);
    } else if (isExif(b, s)) {
      const ifd = exifIfd0(b, s);
      for (const e of ifd?.entries ?? []) {
        const at = (e.tag === 0x011a || e.tag === 0x011b) && ifd!.rational(e);
        if (at) {
          ifd!.w32(out, at, dpi);
          ifd!.w32(out, at + 4, 1);
        } else if (e.tag === 0x0128 && e.type === 3) ifd!.w16(out, e.field, 2); // inches
      }
    } else if (isPhotoshop(b, s)) {
      const at = photoshopResolution(b, s);
      if (at) {
        put32be(out, at, dpi * 65536);
        put16be(out, at + 4, 1); // pixels per inch
        put32be(out, at + 8, dpi * 65536);
        put16be(out, at + 12, 1);
      }
    }
  }
  if (segs.some((s) => isJfif(b, s))) return out;
  // No JFIF header: add one straight after the start of the file, where it belongs.
  const app0 = new Uint8Array([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0, 0, 0, 0, 0x00, 0x00]);
  put16be(app0, 12, dpi);
  put16be(app0, 14, dpi);
  return concat(out.subarray(0, 2), app0, out.subarray(2));
}

// ---- PNG ------------------------------------------------------------------------------------------

interface Chunk {
  type: string;
  start: number;
  data: number;
  length: number;
  end: number;
}

function chunks(b: Uint8Array): Chunk[] {
  const out: Chunk[] = [];
  let i = 8;
  while (i + 12 <= b.length) {
    const length = u32be(b, i);
    const end = i + 12 + length;
    if (end > b.length) break;
    out.push({ type: ascii(b, i + 4, 4), start: i, data: i + 8, length, end });
    i = end;
  }
  return out;
}

let crcTable: Uint32Array | null = null;
export function crc32(b: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function readPng(b: Uint8Array): ImageFacts | null {
  const list = chunks(b);
  const header = list[0];
  if (!header || header.type !== 'IHDR' || header.length < 8) return null;
  const phys = list.find((c) => c.type === 'pHYs' && c.length === 9);
  const metres = phys && b[phys.data + 8] === 1;
  return {
    format: 'png',
    width: u32be(b, header.data),
    height: u32be(b, header.data + 4),
    dpi: metres ? { x: Math.round(u32be(b, phys.data) * INCH), y: Math.round(u32be(b, phys.data + 4) * INCH) } : null,
  };
}

function setPng(b: Uint8Array, dpi: number): Uint8Array {
  const list = chunks(b);
  const perMetre = Math.round(dpi / INCH);
  const chunk = new Uint8Array(21);
  put32be(chunk, 0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // pHYs
  put32be(chunk, 8, perMetre);
  put32be(chunk, 12, perMetre);
  chunk[16] = 1; // the unit is the metre
  put32be(chunk, 17, crc32(chunk.subarray(4, 17)));
  const old = list.find((c) => c.type === 'pHYs');
  if (old) return concat(b.subarray(0, old.start), chunk, b.subarray(old.end));
  // pHYs has to come before the picture data.
  const at = list.find((c) => c.type === 'IDAT')?.start ?? list[0]?.end;
  if (at === undefined) throw new Error('This PNG file is damaged.');
  return concat(b.subarray(0, at), chunk, b.subarray(at));
}

// ---- Both -----------------------------------------------------------------------------------------

/** Format, size and recorded resolution; null when the file is not a readable JPG or PNG. */
export function readImage(b: Uint8Array): ImageFacts | null {
  const f = formatOf(b);
  return f === 'jpeg' ? readJpeg(b) : f === 'png' ? readPng(b) : null;
}

/** The same file with `dpi` recorded as its resolution; the picture itself is not changed. */
export function setDpi(b: Uint8Array, dpi: number): Uint8Array {
  if (!Number.isInteger(dpi) || dpi < 1 || dpi > 65535) throw new Error('The DPI must be a whole number from 1 to 65535.');
  const f = formatOf(b);
  if (f === 'jpeg') return setJpeg(b, dpi);
  if (f === 'png') return setPng(b, dpi);
  throw new Error('Choose a JPG or PNG file.');
}

/** Printed size at a resolution, in centimetres and inches. */
export function printSize(px: number, dpi: number) {
  return { inches: px / dpi, cm: (px / dpi) * 2.54 };
}
