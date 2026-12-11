/**
 * Photos and signatures for online application forms: the KB limits portals set, padding a
 * JPEG up to a minimum size, cleaning a photographed signature and finding it on the paper,
 * and the name-and-date caption under a photo. Plain functions on bytes and pixels, so they
 * run the same in the browser and in tests.
 */

export type Rect = { x: number; y: number; w: number; h: number };

// ---- Crop frames -------------------------------------------------------------------------------

/** The first frame on a picture: the largest centred area of the ratio, a little in from the edges. */
export function startFrame(w: number, h: number, ratio: number | null, inset = 0.1): Rect {
  let fw = w * (1 - 2 * inset);
  let fh = h * (1 - 2 * inset);
  if (ratio) {
    if (fw / fh > ratio) fw = fh * ratio;
    else fh = fw / ratio;
  }
  return { x: (w - fw) / 2, y: (h - fh) / 2, w: fw, h: fh };
}

/** A frame kept inside the picture, at least 8 px, and in the ratio when one is set. */
export function fitFrame(r: Rect, dims: { w: number; h: number }, ratio: number | null): Rect {
  let w = Math.max(8, Math.min(r.w, dims.w));
  let h = Math.max(8, Math.min(r.h, dims.h));
  if (ratio) {
    if (w / h > ratio) w = h * ratio;
    else h = w / ratio;
  }
  return { x: Math.min(Math.max(0, r.x), dims.w - w), y: Math.min(Math.max(0, r.y), dims.h - h), w, h };
}

/** The frame in a new ratio: about the same area, around the same centre, inside the picture. */
export function reshapeFrame(r: Rect, dims: { w: number; h: number }, ratio: number): Rect {
  const area = Math.max(r.w * r.h, 64);
  let w = Math.sqrt(area * ratio);
  let h = w / ratio;
  const s = Math.min(1, dims.w / w, dims.h / h);
  w *= s;
  h *= s;
  return fitFrame({ x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h }, dims, ratio);
}

/** Whole pixels that stay inside the picture, for drawing the framed part. */
export function pixelRect(r: Rect, dims: { w: number; h: number }): Rect {
  const x = Math.max(0, Math.floor(r.x));
  const y = Math.max(0, Math.floor(r.y));
  return { x, y, w: Math.max(1, Math.min(Math.round(r.w), dims.w - x)), h: Math.max(1, Math.min(Math.round(r.h), dims.h - y)) };
}

// ---- File size ---------------------------------------------------------------------------------

/**
 * A form's limits in bytes. The maximum counts a KB as 1000 bytes and the minimum as 1024, so
 * the file passes however the portal counts: 50 KB means at most 50,000 bytes, 20 KB at least
 * 20,480. Null when the minimum is above the maximum.
 */
export function kbLimits(minKb: number | null, maxKb: number | null): { min: number; max: number } | null {
  const max = maxKb && maxKb > 0 ? Math.floor(maxKb * 1000) : Infinity;
  const lo = minKb && minKb > 0 ? minKb : 0;
  if (lo && Number.isFinite(max) && lo > (maxKb as number)) return null;
  return { min: Math.min(Math.ceil(lo * 1024), max), max };
}

/**
 * Makes a JPEG at least `target` bytes by adding blank comment segments after its headers.
 * Every viewer and decoder skips comments, so the picture is exactly the same; only the file
 * is larger. That is what a form's minimum size checks.
 */
export function padJpeg(jpeg: Uint8Array, target: number): Uint8Array {
  if (jpeg.length >= target) return jpeg;
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error('Not a JPEG file.');
  // After the APPn headers (JFIF, EXIF) and any comments, which decoders expect first.
  let at = 2;
  while (at + 4 <= jpeg.length && jpeg[at] === 0xff && ((jpeg[at + 1] >= 0xe0 && jpeg[at + 1] <= 0xef) || jpeg[at + 1] === 0xfe)) {
    at += 2 + ((jpeg[at + 2] << 8) | jpeg[at + 3]);
  }
  // A segment is the marker (2 bytes), its length (2) and up to 65,533 bytes of text.
  let need = Math.max(4, target - jpeg.length);
  const sizes: number[] = [];
  while (need > 0) {
    let size = Math.min(need, 65537);
    if (need - size > 0 && need - size < 4) size -= 4;
    sizes.push(size);
    need -= size;
  }
  const out = new Uint8Array(jpeg.length + sizes.reduce((a, b) => a + b, 0));
  out.set(jpeg.subarray(0, at), 0);
  let o = at;
  for (const size of sizes) {
    const len = size - 2;
    out[o] = 0xff;
    out[o + 1] = 0xfe;
    out[o + 2] = len >> 8;
    out[o + 3] = len & 0xff;
    out.fill(0x20, o + 4, o + size);
    o += size;
  }
  out.set(jpeg.subarray(at), o);
  return out;
}

export interface Fitted {
  bytes: Uint8Array;
  /** JPEG quality, 0 to 1. */
  quality: number;
  /** Blank bytes added to reach the minimum. */
  padded: number;
  /** False when even the lowest quality is above the maximum. */
  fits: boolean;
}

/** Below this the file is already sharp enough; above it the size grows fast for little gain. */
const GOOD = 0.92;

/**
 * The best-looking JPEG between two sizes. With a maximum, the highest quality that fits under
 * it; without one, a good quality, raised if that helps reach the minimum. A file still below
 * the minimum is padded up to it.
 */
export async function fitRange(encodeAt: (quality: number) => Promise<Uint8Array>, limits: { min: number; max: number }): Promise<Fitted> {
  const { min, max } = limits;
  let best: { bytes: Uint8Array; quality: number };
  if (Number.isFinite(max)) {
    const top = await encodeAt(1);
    if (top.length <= max) best = { bytes: top, quality: 1 };
    else {
      let found: typeof best | null = null;
      let lo = 0.05;
      let hi = 1;
      for (let i = 0; i < 8; i++) {
        const q = (lo + hi) / 2;
        const bytes = await encodeAt(q);
        if (bytes.length <= max) {
          found = { bytes, quality: q };
          lo = q;
        } else hi = q;
      }
      if (!found) {
        const bytes = await encodeAt(0.05);
        if (bytes.length > max) return { bytes, quality: 0.05, padded: 0, fits: false };
        found = { bytes, quality: 0.05 };
      }
      best = found;
    }
  } else {
    best = { bytes: await encodeAt(GOOD), quality: GOOD };
    if (best.bytes.length < min) {
      const top = { bytes: await encodeAt(1), quality: 1 };
      if (top.bytes.length >= min) {
        // The lowest quality above GOOD that reaches the minimum, so the file is no bigger than it has to be.
        let lo = GOOD;
        let hi = 1;
        best = top;
        for (let i = 0; i < 5; i++) {
          const q = (lo + hi) / 2;
          const bytes = await encodeAt(q);
          if (bytes.length >= min) {
            best = { bytes, quality: q };
            hi = q;
          } else lo = q;
        }
      } else best = top;
    }
  }
  if (best.bytes.length >= min) return { ...best, padded: 0, fits: true };
  const bytes = padJpeg(best.bytes, min);
  return { bytes, quality: best.quality, padded: bytes.length - best.bytes.length, fits: true };
}

// ---- Signatures -------------------------------------------------------------------------------

/**
 * The paper's colour around each point, from a grid of blocks: in each block the 90th
 * percentile of every channel, which is paper unless ink covers almost all of it. Between block
 * centres the colour is interpolated, so a shadow across the page is followed smoothly.
 */
function paperGrid(px: Uint8ClampedArray, w: number, h: number) {
  const block = Math.max(8, Math.ceil(Math.max(w, h) / 16));
  const gw = Math.ceil(w / block);
  const gh = Math.ceil(h / block);
  const grid = new Float32Array(gw * gh * 3);
  const hist = new Uint32Array(256 * 3);
  for (let gy = 0; gy < gh; gy++)
    for (let gx = 0; gx < gw; gx++) {
      hist.fill(0);
      const x1 = Math.min(w, (gx + 1) * block);
      const y1 = Math.min(h, (gy + 1) * block);
      for (let y = gy * block; y < y1; y++)
        for (let x = gx * block; x < x1; x++) {
          const i = (y * w + x) * 4;
          hist[px[i]]++;
          hist[256 + px[i + 1]]++;
          hist[512 + px[i + 2]]++;
        }
      const count = (x1 - gx * block) * (y1 - gy * block);
      for (let c = 0; c < 3; c++) {
        let seen = 0;
        let v = 255;
        for (let k = 0; k < 256; k++) {
          seen += hist[c * 256 + k];
          if (seen >= count * 0.9) {
            v = k;
            break;
          }
        }
        grid[(gy * gw + gx) * 3 + c] = Math.max(v, 1);
      }
    }
  return { block, gw, gh, grid };
}

/**
 * Cleans a photographed or scanned signature in place: the paper turns white even where the
 * light was uneven, and the ink turns dark. 'colour' keeps the ink's colour (blue stays blue);
 * 'black' makes it black.
 */
export function cleanSignature(px: Uint8ClampedArray, w: number, h: number, ink: 'colour' | 'black' = 'colour'): void {
  const { block, gw, gh, grid } = paperGrid(px, w, h);
  const norm = new Float32Array(w * h * 3);
  const lumHist = new Uint32Array(101);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(Math.max(y / block - 0.5, 0), gh - 1);
    const y0 = Math.floor(fy);
    const y1 = Math.min(y0 + 1, gh - 1);
    const ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(Math.max(x / block - 0.5, 0), gw - 1);
      const x0 = Math.floor(fx);
      const x1 = Math.min(x0 + 1, gw - 1);
      const tx = fx - x0;
      const i = y * w + x;
      for (let c = 0; c < 3; c++) {
        const a = grid[(y0 * gw + x0) * 3 + c] * (1 - tx) + grid[(y0 * gw + x1) * 3 + c] * tx;
        const b = grid[(y1 * gw + x0) * 3 + c] * (1 - tx) + grid[(y1 * gw + x1) * 3 + c] * tx;
        norm[i * 3 + c] = Math.min(1, px[i * 4 + c] / (a * (1 - ty) + b * ty));
      }
      lumHist[Math.round((0.299 * norm[i * 3] + 0.587 * norm[i * 3 + 1] + 0.114 * norm[i * 3 + 2]) * 100)]++;
    }
  }
  // Black point: the darkest ink (1st percentile), but never above half, so a page without ink stays as it is.
  let seen = 0;
  let black = 0.5;
  for (let k = 0; k <= 100; k++) {
    seen += lumHist[k];
    if (seen >= w * h * 0.01) {
      black = Math.min(k / 100, 0.5);
      break;
    }
  }
  // Anything at least 85% as bright as the paper around it is paper.
  const white = 0.85;
  const level = (v: number) => {
    const s = Math.min(1, Math.max(0, (v - black) / (white - black)));
    return Math.round(Math.pow(s, 1.4) * 255);
  };
  for (let i = 0; i < w * h; i++) {
    const r = norm[i * 3];
    const g = norm[i * 3 + 1];
    const b = norm[i * 3 + 2];
    if (ink === 'black') {
      const v = level(0.299 * r + 0.587 * g + 0.114 * b);
      px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v;
    } else {
      px[i * 4] = level(r);
      px[i * 4 + 1] = level(g);
      px[i * 4 + 2] = level(b);
    }
    px[i * 4 + 3] = 255;
  }
}

/**
 * The box around the ink on a cleaned signature (white paper), leaving out stray specks: the
 * outermost 0.2% of dark pixels on each side do not count. Null when there is no ink.
 */
export function inkBounds(px: Uint8ClampedArray, w: number, h: number, threshold = 150): Rect | null {
  const cols = new Uint32Array(w);
  const rows = new Uint32Array(h);
  let total = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2] < threshold) {
        cols[x]++;
        rows[y]++;
        total++;
      }
    }
  if (total < 12) return null;
  const cut = total * 0.002;
  const edge = (counts: Uint32Array, fromEnd: boolean) => {
    let seen = 0;
    for (let k = 0; k < counts.length; k++) {
      const j = fromEnd ? counts.length - 1 - k : k;
      seen += counts[j];
      if (seen > cut) return j;
    }
    return fromEnd ? counts.length - 1 : 0;
  };
  const x0 = edge(cols, false);
  const x1 = edge(cols, true);
  const y0 = edge(rows, false);
  const y1 = edge(rows, true);
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** A frame around the ink with a margin, in the given shape if there is one, kept inside the picture. */
export function frameAround(ink: Rect, dims: { w: number; h: number }, ratio: number | null, margin = 0.08): Rect {
  const m = Math.max(ink.w, ink.h) * margin + 2;
  let w = ink.w + 2 * m;
  let h = ink.h + 2 * m;
  if (ratio) {
    if (w / h > ratio) h = w / ratio;
    else w = h * ratio;
  }
  // Too big for the picture: as large as fits, still in shape.
  const s = Math.min(1, dims.w / w, dims.h / h);
  w *= s;
  h *= s;
  const cx = ink.x + ink.w / 2;
  const cy = ink.y + ink.h / 2;
  return {
    x: Math.min(Math.max(0, cx - w / 2), dims.w - w),
    y: Math.min(Math.max(0, cy - h / 2), dims.h - h),
    w,
    h,
  };
}

// ---- Photo with name and date ------------------------------------------------------------------

/**
 * The day a camera photo was taken (YYYY-MM-DD), from the EXIF data in the start of a JPEG:
 * DateTimeOriginal, else the file's DateTime. Null when there is none, as with photos sent
 * through WhatsApp, which strips it.
 */
export function exifDate(jpeg: Uint8Array): string | null {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return null;
  let at = 2;
  while (at + 4 <= jpeg.length && jpeg[at] === 0xff) {
    const marker = jpeg[at + 1];
    const len = (jpeg[at + 2] << 8) | jpeg[at + 3];
    if (marker === 0xda || marker === 0xd9 || len < 2) break;
    if (marker === 0xe1 && len > 8 && String.fromCharCode(...jpeg.subarray(at + 4, at + 10)) === 'Exif\0\0') return tiffDate(jpeg.subarray(at + 10, at + 2 + len));
    at += 2 + len;
  }
  return null;
}

function tiffDate(t: Uint8Array): string | null {
  if (t.length < 8) return null;
  const le = t[0] === 0x49;
  const u16 = (o: number) => (o >= 0 && o + 2 <= t.length ? (le ? t[o] | (t[o + 1] << 8) : (t[o] << 8) | t[o + 1]) : 0);
  const u32 = (o: number) => (le ? u16(o) + u16(o + 2) * 0x10000 : u16(o) * 0x10000 + u16(o + 2));
  const tags = (ifd: number) => {
    const found = new Map<number, number>();
    const n = Math.min(u16(ifd), 512);
    for (let i = 0; i < n && ifd + 2 + i * 12 + 12 <= t.length; i++) found.set(u16(ifd + 2 + i * 12), ifd + 2 + i * 12);
    return found;
  };
  const ifd0 = tags(u32(4));
  const exifAt = ifd0.get(0x8769);
  const exif = exifAt === undefined ? new Map<number, number>() : tags(u32(exifAt + 8));
  const entry = exif.get(0x9003) ?? exif.get(0x9004) ?? ifd0.get(0x0132);
  if (entry === undefined) return null;
  const count = u32(entry + 4);
  const from = count > 4 ? u32(entry + 8) : entry + 8;
  const m = /^(\d{4}):(\d{2}):(\d{2})/.exec(String.fromCharCode(...t.subarray(from, from + Math.min(count, 20))));
  return m && m[1] !== '0000' && m[2] !== '00' ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

export type DateFormat = 'dd-mm-yyyy' | 'dd/mm/yyyy' | 'dd.mm.yyyy' | 'dd mmm yyyy';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** A date from a date input (YYYY-MM-DD) the way it is printed under the photo. */
export function captionDate(iso: string, format: DateFormat): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return '';
  const [, y, mo, d] = m;
  if (format === 'dd mmm yyyy') return `${d} ${MONTHS[Number(mo) - 1] ?? mo} ${y}`;
  const sep = format[2];
  return `${d}${sep}${mo}${sep}${y}`;
}

export interface CaptionLine {
  text: string;
  /** Font size in pixels: smaller than the others only when the line would not fit. */
  px: number;
  /** Middle of the line, from the top of the picture. */
  y: number;
}

/**
 * Where the caption goes on a picture `w` × `h`: a band across the bottom, `strip` pixels high,
 * with one line per entry. The text is `scale` of the picture's height; a line too wide for
 * the picture is set smaller until it fits.
 */
export function captionLayout(lines: string[], w: number, h: number, scale: number, measure: (text: string, px: number) => number): { strip: number; lines: CaptionLine[] } {
  const text = lines.map((l) => l.trim()).filter(Boolean);
  if (!text.length) return { strip: 0, lines: [] };
  const base = Math.max(8, Math.round(h * scale));
  const pad = Math.round(base * 0.35);
  const lineH = Math.round(base * 1.25);
  const strip = pad * 2 + lineH * text.length;
  const room = w * 0.92;
  return {
    strip,
    lines: text.map((t, i) => {
      const width = measure(t, base);
      const px = width > room ? Math.max(6, Math.floor((base * room) / width)) : base;
      return { text: t, px, y: h - strip + pad + lineH * (i + 0.5) };
    }),
  };
}

/**
 * Turns white paper transparent, in place. Each pixel becomes the colour and opacity that,
 * laid over white, look exactly as it did, so ink keeps its colour and soft edges stay
 * smooth on any background. Near-white haze (within 4% of white) becomes fully transparent,
 * so paper that is not quite white does not leave a film.
 */
export function whiteToAlpha(px: Uint8ClampedArray): void {
  const floor = 10;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    const a = 255 - Math.min(r, g, b);
    if (a <= floor) {
      px[i] = px[i + 1] = px[i + 2] = px[i + 3] = 0;
      continue;
    }
    px[i] = 255 - ((255 - r) * 255) / a;
    px[i + 1] = 255 - ((255 - g) * 255) / a;
    px[i + 2] = 255 - ((255 - b) * 255) / a;
    px[i + 3] = (a * px[i + 3]) / 255;
  }
}
