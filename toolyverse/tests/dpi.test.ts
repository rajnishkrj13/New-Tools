import { crc32 as zlibCrc32, deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { crc32, printSize, readImage, setDpi } from '../src/lib/dpi';

/** Change Image DPI: the resolution recorded in a JPG or PNG changes, and nothing else does. */

const bytes = (s: string) => [...s].map((c) => c.charCodeAt(0));
const be16 = (v: number) => [(v >> 8) & 255, v & 255];
const be32 = (v: number) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
const segment = (marker: number, data: number[]) => [0xff, marker, ...be16(data.length + 2), ...data];

const jfif = (unit: number, x: number, y: number) => segment(0xe0, [...bytes('JFIF\0'), 1, 1, unit, ...be16(x), ...be16(y), 0, 0]);
const frame = (w: number, h: number) => segment(0xc0, [8, ...be16(h), ...be16(w), 1, 1, 0x11, 0]);
// The picture data: a scan header, some entropy-coded bytes, and the end of the image.
const PICTURE = [0xff, 0xda, 0x00, 0x08, 1, 1, 0, 0, 0x3f, 0, 0x12, 0x34, 0xff, 0x00, 0x56, 0x78, 0x9a, 0xff, 0xd9];

/** EXIF with XResolution, YResolution, ResolutionUnit and, if given, Orientation, in either byte order. */
function exif(little: boolean, res: number, unit: number, orientation?: number) {
  const u16 = (v: number) => (little ? be16(v).reverse() : be16(v));
  const u32 = (v: number) => (little ? be32(v).reverse() : be32(v));
  const tags: [number, number, number][] = [...(orientation ? [[0x0112, 3, orientation] as [number, number, number]] : []), [0x011a, 5, 0], [0x011b, 5, 0], [0x0128, 3, unit]];
  const dataAt = 8 + 2 + 12 * tags.length + 4;
  let next = dataAt;
  const entries = tags.flatMap(([tag, type, value]) => {
    if (type === 3) return [...u16(tag), ...u16(3), ...u32(1), ...u16(value), 0, 0];
    const at = next;
    next += 8;
    return [...u16(tag), ...u16(5), ...u32(1), ...u32(at)];
  });
  const rationals = [...u32(res), ...u32(1), ...u32(res), ...u32(1)];
  const tiff = [...(little ? bytes('II') : bytes('MM')), ...u16(42), ...u32(8), ...u16(tags.length), ...entries, ...u32(0), ...rationals];
  return { segment: segment(0xe1, [...bytes('Exif\0\0'), ...tiff]), rationalsAt: 4 + 6 + dataAt };
}

/** Photoshop's resource block with a resolution resource (16.16 fixed-point, pixels per inch). */
function photoshop(res: number) {
  const info = [...be32(res * 65536), ...be16(1), ...be16(1), ...be32(res * 65536), ...be16(1), ...be16(1)];
  return segment(0xed, [...bytes('Photoshop 3.0\0'), ...bytes('8BIM'), ...be16(0x0404), 0, 0, ...be32(2), 0, 0, ...bytes('8BIM'), ...be16(0x03ed), 0, 0, ...be32(16), ...info]);
}

const jpeg = (...parts: number[][]) => new Uint8Array([0xff, 0xd8, ...parts.flat(), ...frame(600, 800), ...PICTURE]);
const endsWithPicture = (b: Uint8Array) => expect([...b.subarray(b.length - PICTURE.length)]).toEqual(PICTURE);

describe('JPG resolution', () => {
  it('reads and changes the JFIF header without changing anything else', () => {
    const before = jpeg(jfif(1, 72, 72));
    expect(readImage(before)).toEqual({ format: 'jpeg', width: 600, height: 800, dpi: { x: 72, y: 72 } });
    const after = setDpi(before, 300);
    expect(after.length).toBe(before.length);
    expect(readImage(after)?.dpi).toEqual({ x: 300, y: 300 });
    endsWithPicture(after);
    expect([...after].filter((v, i) => v !== before[i]).length).toBeLessThanOrEqual(5);
  });

  it('reads a JFIF header in dots per centimetre, and one with no unit as no resolution', () => {
    expect(readImage(jpeg(jfif(2, 118, 118)))?.dpi).toEqual({ x: 300, y: 300 });
    expect(readImage(jpeg(jfif(0, 1, 1)))?.dpi).toBeNull();
    expect(readImage(setDpi(jpeg(jfif(0, 1, 1)), 200))?.dpi).toEqual({ x: 200, y: 200 });
  });

  for (const little of [true, false]) {
    it(`sets the EXIF resolution too (${little ? 'Intel' : 'Motorola'} byte order) and adds a JFIF header when there is none`, () => {
      const e = exif(little, 72, 2, 6);
      const before = jpeg(e.segment);
      // Orientation 6: the camera was turned, so the picture shows 800 wide and 600 high.
      expect(readImage(before)).toEqual({ format: 'jpeg', width: 800, height: 600, dpi: { x: 72, y: 72 } });
      const after = setDpi(before, 200);
      expect([...after.subarray(0, 4)]).toEqual([0xff, 0xd8, 0xff, 0xe0]);
      expect(after.length).toBe(before.length + 18);
      expect(readImage(after)?.dpi).toEqual({ x: 200, y: 200 });
      const at = 2 + 18 + e.rationalsAt;
      const u32 = (i: number) => (little ? [...after.subarray(i, i + 4)].reverse() : [...after.subarray(i, i + 4)]);
      expect([u32(at), u32(at + 4), u32(at + 8), u32(at + 12)]).toEqual([be32(200), be32(1), be32(200), be32(1)]);
      endsWithPicture(after);
    });
  }

  it('turns an EXIF resolution in centimetres into inches', () => {
    const before = jpeg(exif(true, 118, 3).segment);
    expect(readImage(before)?.dpi).toEqual({ x: 300, y: 300 });
    const after = setDpi(before, 150);
    // Without the JFIF header, the EXIF data alone says 150 per inch.
    const withoutJfif = new Uint8Array([...after.subarray(0, 2), ...after.subarray(20)]);
    expect(readImage(withoutJfif)?.dpi).toEqual({ x: 150, y: 150 });
  });

  it('sets the resolution Photoshop keeps for itself', () => {
    const before = jpeg(jfif(1, 72, 72), photoshop(72));
    const after = setDpi(before, 300);
    const withoutJfif = new Uint8Array([...after.subarray(0, 2), ...after.subarray(2 + 18)]);
    expect(readImage(withoutJfif)?.dpi).toEqual({ x: 300, y: 300 });
    expect(after.length).toBe(before.length);
  });
});

/** A real 2 × 1 PNG, with correct checksums, and optionally a pHYs chunk. */
function png(physPerMetre?: number) {
  const chunk = (type: string, data: number[]) => {
    const body = new Uint8Array([...bytes(type), ...data]);
    return [...be32(data.length), ...body, ...be32(zlibCrc32(body))];
  };
  const pixels = deflateSync(new Uint8Array([0, 255, 0, 0, 0, 0, 255]));
  return new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...chunk('IHDR', [...be32(2), ...be32(1), 8, 2, 0, 0, 0]),
    ...(physPerMetre ? chunk('pHYs', [...be32(physPerMetre), ...be32(physPerMetre), 1]) : []),
    ...chunk('IDAT', [...pixels]),
    ...chunk('IEND', []),
  ]);
}

/** Every chunk of a PNG, with whether its checksum is right. */
function chunksOf(b: Uint8Array) {
  const out: { type: string; data: number[]; ok: boolean }[] = [];
  for (let i = 8; i + 12 <= b.length; ) {
    const length = (b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3];
    const body = b.subarray(i + 4, i + 8 + length);
    const crc = ((b[i + 8 + length] << 24) | (b[i + 9 + length] << 16) | (b[i + 10 + length] << 8) | b[i + 11 + length]) >>> 0;
    out.push({ type: String.fromCharCode(...body.subarray(0, 4)), data: [...body.subarray(4)], ok: zlibCrc32(body) === crc });
    i += 12 + length;
  }
  return out;
}

describe('PNG resolution', () => {
  it('adds a pHYs chunk before the picture data, with a correct checksum', () => {
    const before = png();
    expect(readImage(before)).toEqual({ format: 'png', width: 2, height: 1, dpi: null });
    const after = setDpi(before, 300);
    expect(readImage(after)?.dpi).toEqual({ x: 300, y: 300 });
    const list = chunksOf(after);
    expect(list.map((c) => c.type)).toEqual(['IHDR', 'pHYs', 'IDAT', 'IEND']);
    expect(list.every((c) => c.ok)).toBe(true);
    expect(list[2].data).toEqual(chunksOf(before)[1].data);
  });

  it('replaces the pHYs chunk a PNG already has', () => {
    const after = setDpi(png(2835), 96);
    expect(readImage(png(2835))?.dpi).toEqual({ x: 72, y: 72 });
    expect(readImage(after)?.dpi).toEqual({ x: 96, y: 96 });
    expect(chunksOf(after).map((c) => c.type)).toEqual(['IHDR', 'pHYs', 'IDAT', 'IEND']);
    expect(chunksOf(after).every((c) => c.ok)).toBe(true);
  });

  it('computes the same checksum as zlib', () => {
    const sample = new Uint8Array([...bytes('pHYs'), 1, 2, 3, 250, 251, 252, 0, 7, 9]);
    expect(crc32(sample)).toBe(zlibCrc32(sample));
  });
});

describe('what is accepted', () => {
  it('refuses other files and impossible resolutions', () => {
    expect(readImage(new Uint8Array(bytes('GIF89a....')))).toBeNull();
    expect(() => setDpi(new Uint8Array(bytes('RIFF....WEBP')), 300)).toThrow(/JPG or PNG/);
    expect(() => setDpi(png(), 0)).toThrow();
    expect(() => setDpi(png(), 150.5)).toThrow();
  });

  it('gives the printed size', () => {
    expect(printSize(600, 300).inches).toBe(2);
    expect(printSize(600, 300).cm).toBeCloseTo(5.08, 5);
  });
});
