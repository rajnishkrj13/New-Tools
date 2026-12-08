/**
 * Compress PDF to a size: the gentlest setting that brings a PDF under a size limit. Each try
 * redraws the PDF's photos (Compress PDF's engine) at one step of a ladder, from barely touched
 * to the smallest still worth having; the step is found by halving the ladder, so a PDF is
 * rewritten about five times at most.
 */
import { compressPdfImages, type CompressLevel, type CompressResult, type Recoder } from '@editor/engines/PdfTools';

/** Each step makes photos smaller than the one before: fewer pixels and a lower JPEG quality. */
export const SIZE_STEPS: CompressLevel[] = [
  { maxSide: 2400, quality: 0.82 },
  { maxSide: 2000, quality: 0.78 },
  { maxSide: 1700, quality: 0.72 },
  { maxSide: 1500, quality: 0.66 },
  { maxSide: 1300, quality: 0.6 },
  { maxSide: 1150, quality: 0.55 },
  { maxSide: 1000, quality: 0.5 },
  { maxSide: 900, quality: 0.45 },
  { maxSide: 800, quality: 0.4 },
  { maxSide: 700, quality: 0.36 },
  { maxSide: 600, quality: 0.32 },
  { maxSide: 500, quality: 0.28 },
];

/** Below this many pixels on the longer side, small print in a scanned A4 page gets hard to read. */
export const SOFT_BELOW = 900;

/**
 * Upload limits are counted in KB of 1,000 or of 1,024 bytes depending on the portal, so a
 * limit of "100 KB" is taken as 100,000 bytes: a file under it passes either way.
 */
export const limitBytes = (kb: number) => Math.floor(kb * 1000);

export interface SizeResult extends CompressResult {
  /** The result is within the limit. */
  reached: boolean;
  /** The file was within the limit before anything was done; `bytes` is the original. */
  already: boolean;
  /** The step used, or null when no photo was changed. */
  level: CompressLevel | null;
  /** How many times the PDF was rewritten. */
  tries: number;
}

export async function compressToSize(bytes: Uint8Array, limit: number, recode: Recoder, onTry?: (level: CompressLevel, n: number) => void): Promise<SizeResult> {
  if (bytes.length <= limit) return { bytes, shrunk: 0, candidates: 0, reached: true, already: true, level: null, tries: 0 };
  let tries = 0;
  const run = (i: number) => {
    tries++;
    onTry?.(SIZE_STEPS[i], tries);
    return compressPdfImages(bytes, SIZE_STEPS[i], recode);
  };
  const last = SIZE_STEPS.length - 1;
  // The smallest step first: if even that is too big, there is nothing to search for.
  const smallest = await run(last);
  if (smallest.bytes.length > limit) return { ...smallest, reached: false, already: false, level: smallest.shrunk ? SIZE_STEPS[last] : null, tries };
  let lo = 0;
  let hi = last;
  let best = smallest;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const r = await run(mid);
    if (r.bytes.length <= limit) {
      hi = mid;
      best = r;
    } else lo = mid + 1;
  }
  return { ...best, reached: true, already: false, level: SIZE_STEPS[hi], tries };
}
