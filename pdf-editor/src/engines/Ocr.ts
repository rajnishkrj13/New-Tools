import type { PageInfo } from '../types/pdf';
import type { RawTextItem } from '../types/text';
import { getPdfPage, release, renderPage } from './PdfRenderer';
import { detectLineStyle, styleFontName, type PagePixels, type ScanWord } from './ScanFontStyle';
import type { ReadArea } from './Ledger';

/**
 * Text recognition (OCR) for scanned pages, with Tesseract compiled to WebAssembly.
 * The engine and the language data are served by the app itself (public/ocr), so pages
 * are recognised on this device and nothing is sent anywhere.
 */

export type OcrLanguage = 'eng' | 'hin' | 'eng+hin';
export const OCR_LANGUAGES: { id: OcrLanguage; label: string }[] = [
  { id: 'eng', label: 'English' },
  { id: 'hin', label: 'Hindi' },
  { id: 'eng+hin', label: 'English and Hindi' },
];

export type Worker = { recognize: (image: unknown, options?: unknown, output?: unknown) => Promise<{ data: any }>; terminate: () => Promise<unknown> };
let active: { lang: OcrLanguage; worker: Promise<Worker> } | null = null;
let onProgress: ((fraction: number) => void) | null = null;

async function workerFor(lang: OcrLanguage): Promise<Worker> {
  if (active && active.lang !== lang) {
    const old = active;
    active = null;
    old.worker.then((w) => w.terminate()).catch(() => undefined);
  }
  if (!active) {
    const base = `${import.meta.env.BASE_URL}ocr/`;
    const worker = import('tesseract.js').then(
      ({ createWorker }) =>
        createWorker(lang.split('+'), 1, {
          workerPath: `${base}worker.min.js`,
          corePath: `${base}core`,
          langPath: `${base}lang`,
          gzip: true,
          // The worker script is loaded from this app, not wrapped in a blob that fetches it.
          workerBlobURL: false,
          logger: (m: { status: string; progress: number }) => {
            if (m.status === 'recognizing text') onProgress?.(m.progress);
          },
        }) as unknown as Promise<Worker>,
    );
    active = { lang, worker };
    worker.catch(() => {
      if (active?.worker === worker) active = null;
    });
  }
  return active.worker;
}

/** Frees the OCR engine's memory (about 100 MB while loaded). */
export function shutdownOcr() {
  const old = active;
  active = null;
  old?.worker.then((w) => w.terminate()).catch(() => undefined);
}

/**
 * The page at about 300 dpi, the resolution most scanners use, for measuring the look of the
 * printed text: at 200 dpi the feet and strokes of ordinary 10-11 pt text are only a pixel or
 * two wide. Null when it cannot be drawn (the text then keeps the plain sans-serif style).
 */
async function stylePixels(page: Awaited<ReturnType<typeof getPdfPage>>, info: PageInfo): Promise<PagePixels | null> {
  let canvas: HTMLCanvasElement | null = null;
  try {
    canvas = await renderPage(page, info, 300 / 72, 1).promise;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    return ctx ? ctx.getImageData(0, 0, canvas.width, canvas.height) : null;
  } catch {
    return null;
  } finally {
    release(canvas);
  }
}

/**
 * Recognises the text of one page and returns it word by word in view space, in the same
 * shape as text read from a PDF, so the rest of the editor can treat it the same way. Each
 * line also gets the look of its printed type (serif, sans-serif or monospace, bold, italic)
 * as its font, so edited text is drawn to match the scan.
 */
export async function recognizePage(info: PageInfo, lang: OcrLanguage, progress?: (fraction: number) => void): Promise<RawTextItem[]> {
  const page = await getPdfPage(info);
  // About 200 dpi: enough for print-sized text without making huge pictures.
  const canvas = await renderPage(page, info, 200 / 72, 1).promise;
  if (!canvas) throw new Error('The page could not be drawn for recognition.');
  const k = canvas.width / info.width;
  try {
    const worker = await workerFor(lang);
    onProgress = progress ?? null;
    const { data } = await worker.recognize(canvas, {}, { blocks: true });
    const pixels = await stylePixels(page, info);
    // Word boxes are in recognition pixels; the style picture is larger.
    const f = pixels ? pixels.width / canvas.width : 1;
    const items: RawTextItem[] = [];
    for (const block of data.blocks ?? []) {
      for (const para of block.paragraphs ?? []) {
        for (const line of para.lines ?? []) {
          const lineWords: ScanWord[] = (line.words ?? []).map((w: any) => ({ text: String(w.text ?? '').trim(), x0: w.bbox.x0 * f, y0: w.bbox.y0 * f, x1: w.bbox.x1 * f, y1: w.bbox.y1 * f }));
          const style = pixels ? detectLineStyle(pixels, lineWords) : null;
          const font = style ? styleFontName(style) : { realFontName: undefined, generic: 'sans-serif' };
          const lb = line.bbox;
          const base = line.baseline ?? { x0: lb.x0, y0: lb.y1, x1: lb.x1, y1: lb.y1 };
          // On a tilted page the line box also holds the rise of the line from end to end.
          const slope = base.x1 === base.x0 ? 0 : (base.y1 - base.y0) / (base.x1 - base.x0);
          const rise = Math.abs(slope) * (lb.x1 - lb.x0);
          // The top and bottom of the line's ink at x (they run parallel to the baseline).
          const topAt = (x: number) => lb.y0 + slope * (x - (slope >= 0 ? lb.x0 : lb.x1));
          const bottomAt = (x: number) => lb.y1 + slope * (x - (slope >= 0 ? lb.x1 : lb.x0));
          // The line box is tight around the ink: from the tallest letter to the lowest descender,
          // which is close to one font size for ordinary mixed-case text.
          const fontSize = Math.max(4, (lb.y1 - lb.y0 - rise) / k / 0.95);
          for (const word of line.words ?? []) {
            const text = String(word.text ?? '').trim();
            if (!text || (word.confidence ?? 100) < 25) continue;
            const b = word.bbox;
            const mid = (b.x0 + b.x1) / 2;
            const t = base.x1 === base.x0 ? 0 : (mid - base.x0) / (base.x1 - base.x0);
            const baseline = base.y0 + (base.y1 - base.y0) * t;
            items.push({
              str: text,
              x: b.x0 / k,
              width: Math.max(1, (b.x1 - b.x0) / k),
              baseline: baseline / k,
              fontSize,
              fontName: 'ocr',
              realFontName: font.realFontName,
              generic: font.generic,
              // The real extent of the line's ink plus a margin, so a cover hides every stroke.
              ascent: Math.max(0.8, (baseline - topAt(mid)) / k / fontSize + 0.1),
              descent: -Math.max(0.25, (bottomAt(mid) - baseline) / k / fontSize + 0.1),
              angle: 0,
            });
          }
        }
      }
    }
    return items;
  } finally {
    onProgress = null;
    release(canvas);
  }
}

/** What was read in one table cell, in view space; null when nothing could be read. */
export interface CellReading {
  text: string;
  x: number;
  width: number;
  baseline: number;
}

/**
 * Reads the given table cells of a page again, one at a time, as single lines of digits.
 * A cell alone is read far better than the whole page, where numbers beside a ₹ sign or a
 * table rule are often skipped (see amountCellsToReread).
 */
export async function rereadCells(info: PageInfo, lang: OcrLanguage, areas: ReadArea[], progress?: (fraction: number) => void): Promise<(CellReading | null)[]> {
  if (!areas.length) return [];
  const page = await getPdfPage(info);
  const canvas = await renderPage(page, info, 300 / 72, 1).promise;
  if (!canvas) return areas.map(() => null);
  try {
    const worker = await workerFor(lang);
    const crop = (r: CropRect) => {
      const c = document.createElement('canvas');
      c.width = r.width;
      c.height = r.height;
      c.getContext('2d')!.drawImage(canvas, r.left, r.top, r.width, r.height, 0, 0, r.width, r.height);
      return c;
    };
    return await readCells(worker, crop, canvas.width / info.width, [canvas.width, canvas.height], areas, progress);
  } finally {
    release(canvas);
  }
}

export interface CropRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The work of rereadCells on any picture: `crop` cuts a cell out of the page picture. */
export async function readCells(
  worker: Worker,
  crop: (r: CropRect) => unknown,
  k: number,
  [W, H]: [number, number],
  areas: ReadArea[],
  progress?: (fraction: number) => void,
): Promise<(CellReading | null)[]> {
  const out: (CellReading | null)[] = [];
  for (let i = 0; i < areas.length; i++) {
    const a = areas[i];
    const left = Math.max(0, Math.round(a.x * k));
    const top = Math.max(0, Math.round(a.y * k));
    const rect = { left, top, width: Math.min(W - left, Math.round(a.width * k)), height: Math.min(H - top, Math.round(a.height * k)) };
    let reading: CellReading | null = null;
    if (rect.width > 4 && rect.height > 4) {
      try {
        const { data } = await worker.recognize(
          crop(rect),
          // Single line, digits and their marks only; restored after this call.
          { tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789,.-' },
          { blocks: true },
        );
        const words = (data.blocks ?? []).flatMap((b: any) => (b.paragraphs ?? []).flatMap((p: any) => (p.lines ?? []).flatMap((l: any) => (l.words ?? []).map((w: any) => ({ w, l })))));
        // Confidence is no guide with a character list (right readings often score 0); the
        // ledger's arithmetic decides which readings are kept.
        const kept = words.filter(({ w }: any) => String(w.text ?? '').trim());
        if (kept.length) {
          const x0 = Math.min(...kept.map(({ w }: any) => w.bbox.x0));
          const x1 = Math.max(...kept.map(({ w }: any) => w.bbox.x1));
          const line = kept[kept.length - 1].l;
          const base = line.baseline && line.baseline.y0 > 0 ? (line.baseline.y0 + line.baseline.y1) / 2 : Math.max(...kept.map(({ w }: any) => w.bbox.y1));
          reading = {
            text: kept.map(({ w }: any) => String(w.text).trim()).join(' '),
            x: (left + x0) / k,
            width: (x1 - x0) / k,
            baseline: (top + base) / k,
          };
        }
      } catch {
        reading = null;
      }
    }
    out.push(reading);
    progress?.((i + 1) / areas.length);
  }
  return out;
}
