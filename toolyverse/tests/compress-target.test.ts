import { describe, expect, it } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { compressPdfImages, type CompressLevel, type Recoder } from '@editor/engines/PdfTools';
import { SIZE_STEPS, compressToSize, limitBytes } from '../src/lib/pdf/compress-target';

/**
 * Compress PDF to a size. Redrawing photos needs a browser canvas, so the photos here are JPEG
 * headers pdf-lib can embed, and the "redrawn" photo is a block of bytes whose size depends on the
 * step, like a real JPEG's does: the search itself is what is tested.
 */
function fakeJpeg(width: number, height: number, size: number): Uint8Array {
  const out = new Uint8Array(size);
  out.set([0xff, 0xd8], 0);
  // SOF0: length 17, 8 bits, height, width, 3 colour components.
  out.set([0xff, 0xc0, 0x00, 0x11, 0x08, height >> 8, height & 255, width >> 8, width & 255, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01], 2);
  out.set([0xff, 0xd9], size - 2);
  return out;
}

/** About 60 bytes per pixel of the longer side at full quality, like a scanned page. */
const sizeAt = (l: CompressLevel) => Math.round(l.maxSide * l.quality * 60);
const recode: Recoder = async (_jpeg, l) => ({ bytes: fakeJpeg(l.maxSide, Math.round(l.maxSide * 1.4), sizeAt(l)), width: l.maxSide, height: Math.round(l.maxSide * 1.4) });

async function scannedPdf(pages: number, photoBytes: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) {
    const img = await doc.embedJpg(fakeJpeg(2480, 3508, photoBytes));
    doc.addPage([595, 842]).drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
  }
  return doc.save();
}

describe('compress PDF to a size', () => {
  it('counts a KB as 1,000 bytes, so the result passes either way a portal counts', () => {
    expect(limitBytes(100)).toBe(100_000);
    expect(limitBytes(1000)).toBe(1_000_000);
  });

  it('leaves a PDF that already fits as it is', async () => {
    const pdf = await scannedPdf(1, 50_000);
    const r = await compressToSize(pdf, limitBytes(200), recode);
    expect(r).toMatchObject({ already: true, reached: true, tries: 0, level: null });
    expect(r.bytes).toBe(pdf);
  });

  it('finds the gentlest step that fits, in a handful of tries', async () => {
    const pdf = await scannedPdf(3, 400_000);
    const limit = limitBytes(150);
    const sizes = [];
    for (const l of SIZE_STEPS) sizes.push((await compressPdfImages(pdf, l, recode)).bytes.length);
    // Every step is smaller than the one before, so halving the ladder finds the answer.
    for (let i = 1; i < sizes.length; i++) expect(sizes[i]).toBeLessThan(sizes[i - 1]);
    const expected = sizes.findIndex((s) => s <= limit);
    expect(expected).toBeGreaterThan(0);

    const seen: number[] = [];
    const r = await compressToSize(pdf, limit, recode, (l) => seen.push(l.maxSide));
    expect(r.reached).toBe(true);
    expect(r.already).toBe(false);
    expect(r.bytes.length).toBeLessThanOrEqual(limit);
    expect(r.level).toEqual(SIZE_STEPS[expected]);
    expect(r.shrunk).toBe(3);
    expect(r.tries).toBeLessThanOrEqual(5);
    expect(seen[0]).toBe(SIZE_STEPS[SIZE_STEPS.length - 1].maxSide);
    expect(await PDFDocument.load(r.bytes)).toBeTruthy();
  });

  it('says so when even the smallest step is too big, and still offers the smallest file', async () => {
    const pdf = await scannedPdf(20, 300_000);
    const r = await compressToSize(pdf, limitBytes(100), recode);
    expect(r.reached).toBe(false);
    expect(r.tries).toBe(1);
    expect(r.level).toEqual(SIZE_STEPS[SIZE_STEPS.length - 1]);
    expect(r.bytes.length).toBeLessThan(pdf.length);
    expect(r.bytes.length).toBeGreaterThan(limitBytes(100));
  });

  it('reports a PDF without photos instead of pretending to compress it', async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (let i = 0; i < 40; i++) doc.addPage().drawText('Lorem ipsum dolor sit amet. '.repeat(60), { font, size: 9, x: 20, y: 800, maxWidth: 560, lineHeight: 11 });
    const pdf = await doc.save({ useObjectStreams: false });
    const r = await compressToSize(pdf, Math.floor(pdf.length / 2), recode);
    expect(r).toMatchObject({ reached: false, candidates: 0, shrunk: 0, level: null });
  });
});
