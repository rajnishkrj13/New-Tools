import { describe, expect, it } from 'vitest';
import {
  captionDate,
  captionLayout,
  cleanSignature,
  exifDate,
  fitFrame,
  fitRange,
  frameAround,
  inkBounds,
  kbLimits,
  padJpeg,
  pixelRect,
  reshapeFrame,
  startFrame,
  whiteToAlpha,
} from '../src/lib/photo';

/** Form photos and signatures: KB limits, padding, signature clean-up, crop frames and captions. */

/** A small JPEG-shaped file: SOI, a JFIF header, filler standing in for the image data, EOI. */
function fakeJpeg(size: number): Uint8Array {
  const head = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xdb];
  const out = new Uint8Array(Math.max(size, head.length + 2)).fill(0x11);
  out.set(head, 0);
  out[out.length - 2] = 0xff;
  out[out.length - 1] = 0xd9;
  return out;
}

/** The markers of a JPEG, walking the segment lengths until the image data. */
function markers(jpeg: Uint8Array): number[] {
  const found: number[] = [];
  let at = 2;
  while (at + 4 <= jpeg.length && jpeg[at] === 0xff) {
    found.push(jpeg[at + 1]);
    if (jpeg[at + 1] === 0xdb) break;
    at += 2 + ((jpeg[at + 2] << 8) | jpeg[at + 3]);
  }
  return found;
}

describe('KB limits', () => {
  it('counts the maximum in 1000s and the minimum in 1024s, so either way of counting passes', () => {
    expect(kbLimits(20, 50)).toEqual({ min: 20480, max: 50000 });
    expect(kbLimits(null, 50)).toEqual({ min: 0, max: 50000 });
    expect(kbLimits(20, null)).toEqual({ min: 20480, max: Infinity });
    expect(kbLimits(49, 50)).toEqual({ min: 50000, max: 50000 });
    expect(kbLimits(60, 50)).toBeNull();
  });
});

describe('padding a JPEG', () => {
  it('adds comments after the headers until the file is exactly the size asked for', () => {
    const jpeg = fakeJpeg(600);
    const padded = padJpeg(jpeg, 20480);
    expect(padded.length).toBe(20480);
    expect(markers(padded)).toEqual([0xe0, 0xfe, 0xdb]);
    // Everything after the headers is the original, untouched.
    expect(padded.subarray(padded.length - (jpeg.length - 20))).toEqual(jpeg.subarray(20));
  });

  it('uses several comments for large amounts and never leaves a gap it cannot fill', () => {
    const jpeg = fakeJpeg(600);
    for (const target of [200_000, 600 + 65537 + 2, 600 + 65537 + 4, 602]) {
      const padded = padJpeg(jpeg, target);
      expect(padded.length, String(target)).toBe(Math.max(target, 604));
      expect(markers(padded).at(-1)).toBe(0xdb);
    }
    expect(padJpeg(jpeg, 100)).toBe(jpeg);
    expect(() => padJpeg(new Uint8Array(10), 100)).toThrow();
  });
});

describe('fitting a file between two sizes', () => {
  // Quality 0.05 makes about 1 KB, quality 1 about 100 KB.
  const sizeAt = (q: number) => Math.round(1000 + 99_000 * q * q);
  const encoder = (calls: number[]) => async (q: number) => {
    calls.push(q);
    return fakeJpeg(sizeAt(q));
  };

  it('keeps the highest quality under the maximum', async () => {
    const calls: number[] = [];
    const fit = await fitRange(encoder(calls), { min: 20480, max: 50000 });
    expect(fit.fits).toBe(true);
    expect(fit.padded).toBe(0);
    expect(fit.bytes.length).toBeLessThanOrEqual(50000);
    expect(sizeAt(fit.quality + 0.01)).toBeGreaterThan(50000);
    expect(calls.length).toBeLessThanOrEqual(10);
  });

  it('pads a file that is too small even at full quality', async () => {
    const fit = await fitRange(async () => fakeJpeg(5000), { min: 10240, max: 20000 });
    expect(fit).toMatchObject({ quality: 1, padded: 5240, fits: true });
    expect(fit.bytes.length).toBe(10240);
  });

  it('says so when even the lowest quality is too big', async () => {
    const fit = await fitRange(async () => fakeJpeg(5000), { min: 0, max: 3000 });
    expect(fit.fits).toBe(false);
  });

  it('without a maximum, raises the quality only as far as the minimum needs', async () => {
    expect((await fitRange(encoder([]), { min: 0, max: Infinity })).quality).toBe(0.92);
    const higher = await fitRange(encoder([]), { min: 90_000, max: Infinity });
    expect(higher.bytes.length).toBeGreaterThanOrEqual(90_000);
    expect(higher.quality).toBeGreaterThan(0.92);
    expect(higher.quality).toBeLessThan(1);
    expect(higher.padded).toBe(0);
    const padded = await fitRange(encoder([]), { min: 150_000, max: Infinity });
    expect(padded).toMatchObject({ quality: 1, padded: 150_000 - sizeAt(1) });
  });
});

describe('signatures', () => {
  // Paper in a shadow: 230 on the left down to 150 on the right, slightly warm.
  const W = 240;
  const H = 120;
  const paper = (x: number) => 230 - (80 * x) / (W - 1);
  const isStroke = (x: number, y: number) => y >= 50 && y <= 57 && x >= 30 && x <= 210;
  const sheet = (ink: [number, number, number]) => {
    const px = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const v = paper(x);
        const bg = [v, v - 5, v - 15];
        const i = (y * W + x) * 4;
        for (let c = 0; c < 3; c++) px[i + c] = isStroke(x, y) ? bg[c] * ink[c] : bg[c];
        px[i + 3] = 255;
      }
    return px;
  };
  const at = (px: Uint8ClampedArray, x: number, y: number) => Array.from(px.subarray((y * W + x) * 4, (y * W + x) * 4 + 3));

  it('turns shadowed paper white and the ink black', () => {
    const px = sheet([0.35, 0.35, 0.35]);
    cleanSignature(px, W, H, 'black');
    for (const [x, y] of [[5, 5], [120, 100], [235, 10], [235, 115]]) for (const v of at(px, x, y)) expect(v, `${x},${y}`).toBeGreaterThanOrEqual(250);
    for (const [x, y] of [[35, 53], [120, 53], [205, 54]]) for (const v of at(px, x, y)) expect(v, `${x},${y}`).toBeLessThanOrEqual(60);
  });

  it('keeps blue ink blue', () => {
    const px = sheet([0.25, 0.3, 0.75]);
    cleanSignature(px, W, H, 'colour');
    const [r, g, b] = at(px, 120, 53);
    expect(b - r).toBeGreaterThanOrEqual(80);
    expect(r).toBeLessThanOrEqual(60);
    expect(g).toBeLessThan(b);
    expect(at(px, 120, 100)).toEqual([255, 255, 255]);
  });

  it('finds the ink and leaves a stray speck out', () => {
    const px = sheet([0.35, 0.35, 0.35]);
    const speck = (110 * W + 5) * 4;
    px[speck] = px[speck + 1] = px[speck + 2] = 20;
    cleanSignature(px, W, H, 'black');
    const ink = inkBounds(px, W, H)!;
    expect(ink.x).toBeGreaterThanOrEqual(28);
    expect(ink.x).toBeLessThanOrEqual(32);
    expect(ink.x + ink.w - 1).toBeGreaterThanOrEqual(208);
    expect(ink.x + ink.w - 1).toBeLessThanOrEqual(212);
    expect(ink.y).toBeGreaterThanOrEqual(48);
    expect(ink.y + ink.h - 1).toBeLessThanOrEqual(59);
    const blank = new Uint8ClampedArray(W * H * 4).fill(255);
    expect(inkBounds(blank, W, H)).toBeNull();
  });

  it('frames the ink with a margin, in the shape of the size and inside the picture', () => {
    const dims = { w: 400, h: 200 };
    const f = frameAround({ x: 100, y: 50, w: 100, h: 20 }, dims, 140 / 60);
    expect(f.w / f.h).toBeCloseTo(140 / 60, 5);
    expect(f.x).toBeLessThan(100);
    expect(f.x + f.w).toBeGreaterThan(200);
    expect(f.y).toBeLessThan(50);
    expect(f.y + f.h).toBeGreaterThan(70);
    const edge = frameAround({ x: 0, y: 0, w: 390, h: 30 }, dims, 1);
    expect(edge.x).toBeGreaterThanOrEqual(0);
    expect(edge.y).toBeGreaterThanOrEqual(0);
    expect(edge.w).toBeLessThanOrEqual(200);
    expect(edge.w).toBeCloseTo(edge.h, 5);
  });
});

describe('transparent signatures', () => {
  it('turns paper transparent and keeps how the ink looks on white', () => {
    const colours = [
      [255, 255, 255],
      [250, 249, 251],
      [0, 0, 0],
      [30, 60, 200],
      [120, 120, 120],
      [200, 40, 40],
      [180, 190, 240],
    ];
    const px = new Uint8ClampedArray(colours.flatMap((c) => [...c, 255]));
    whiteToAlpha(px);
    // Paper and near-white haze: fully transparent.
    expect([px[3], px[7]]).toEqual([0, 0]);
    // Solid black stays solid black.
    expect([...px.subarray(8, 12)]).toEqual([0, 0, 0, 255]);
    // Everything else, laid back over white, is the colour it was.
    for (let k = 3; k < colours.length; k++) {
      const a = px[k * 4 + 3] / 255;
      const over = [0, 1, 2].map((c) => a * px[k * 4 + c] + (1 - a) * 255);
      over.forEach((v, c) => expect(Math.abs(v - colours[k][c]), `colour ${k} channel ${c}`).toBeLessThanOrEqual(1.5));
    }
    // The lighter the ink, the more see-through.
    expect(px[3 * 4 + 3]).toBeGreaterThan(px[6 * 4 + 3]);
  });
});

describe('crop frames', () => {
  const dims = { w: 1000, h: 800 };
  it('starts centred in the shape asked for, and stays inside the picture', () => {
    const f = startFrame(1000, 800, 35 / 45);
    expect(f.w / f.h).toBeCloseTo(35 / 45, 5);
    expect(f.x + f.w / 2).toBeCloseTo(500, 5);
    expect(fitFrame({ x: 900, y: -50, w: 300, h: 300 }, dims, null)).toEqual({ x: 700, y: 0, w: 300, h: 300 });
  });

  it('keeps the centre and about the area when the shape changes', () => {
    const r = reshapeFrame({ x: 400, y: 300, w: 200, h: 200 }, dims, 2);
    expect(r.w / r.h).toBeCloseTo(2, 5);
    expect(r.w * r.h).toBeCloseTo(40000, 0);
    expect(r.x + r.w / 2).toBeCloseTo(500, 5);
    const big = reshapeFrame({ x: 0, y: 0, w: 1000, h: 800 }, dims, 0.25);
    expect(big.h).toBeLessThanOrEqual(800);
    expect(big.w / big.h).toBeCloseTo(0.25, 5);
  });

  it('rounds to whole pixels that stay inside the picture', () => {
    expect(pixelRect({ x: 0.6, y: 10.2, w: 999.6, h: 20.4 }, dims)).toEqual({ x: 0, y: 10, w: 1000, h: 20 });
    expect(pixelRect({ x: 899.7, y: 0, w: 100.6, h: 10 }, dims)).toEqual({ x: 899, y: 0, w: 101, h: 10 });
  });
});

describe('photo with name and date', () => {
  it('prints the date in the style the form uses', () => {
    expect(captionDate('2026-12-08', 'dd-mm-yyyy')).toBe('08-12-2026');
    expect(captionDate('2026-12-08', 'dd/mm/yyyy')).toBe('08/12/2026');
    expect(captionDate('2026-12-08', 'dd.mm.yyyy')).toBe('08.12.2026');
    expect(captionDate('2026-12-08', 'dd mmm yyyy')).toBe('08 DEC 2026');
    expect(captionDate('', 'dd-mm-yyyy')).toBe('');
  });

  it('puts the lines in a band at the bottom and sets a long name smaller so it fits', () => {
    const measure = (t: string, px: number) => t.length * px * 0.6;
    const c = captionLayout(['RAMESH KUMAR', '08-12-2026'], 413, 531, 0.06, measure);
    expect(c.strip).toBe(102);
    expect(c.lines.map((l) => l.px)).toEqual([32, 32]);
    for (const l of c.lines) {
      expect(l.y).toBeGreaterThan(531 - c.strip);
      expect(l.y).toBeLessThan(531);
    }
    const long = captionLayout(['RAMESHWAR PRASAD CHAURASIYA SHARMA', ''], 200, 230, 0.06, measure);
    expect(long.lines).toHaveLength(1);
    expect(measure(long.lines[0].text, long.lines[0].px)).toBeLessThanOrEqual(200 * 0.92);
    expect(captionLayout([' ', ''], 413, 531, 0.06, measure)).toEqual({ strip: 0, lines: [] });
  });

  it('reads the day a photo was taken from its camera data, in either byte order', () => {
    const exifJpeg = (le: boolean, date: string) => {
      const u16 = (v: number) => (le ? [v & 0xff, v >> 8] : [v >> 8, v & 0xff]);
      const u32 = (v: number) => (le ? [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, v >>> 24] : [v >>> 24, (v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff]);
      const text = [...date].map((ch) => ch.charCodeAt(0)).concat(0);
      // TIFF header, IFD0 with the Exif pointer (at 8), the Exif IFD with DateTimeOriginal (at 26), the date (at 44).
      const tiff = [
        ...(le ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(8),
        ...u16(1), ...u16(0x8769), ...u16(4), ...u32(1), ...u32(26), ...u32(0),
        ...u16(1), ...u16(0x9003), ...u16(2), ...u32(text.length), ...u32(44), ...u32(0),
        ...text,
      ];
      const app1 = [0xff, 0xe1, ...[(tiff.length + 8) >> 8, (tiff.length + 8) & 0xff], ...[...'Exif'].map((ch) => ch.charCodeAt(0)), 0, 0, ...tiff];
      return new Uint8Array([0xff, 0xd8, ...app1, 0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]);
    };
    expect(exifDate(exifJpeg(true, '2025:03:14 10:20:30'))).toBe('2025-03-14');
    expect(exifDate(exifJpeg(false, '2024:11:02 08:00:00'))).toBe('2024-11-02');
    expect(exifDate(exifJpeg(true, '0000:00:00 00:00:00'))).toBeNull();
    expect(exifDate(fakeJpeg(200))).toBeNull();
    expect(exifDate(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});
