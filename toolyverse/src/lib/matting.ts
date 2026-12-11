/**
 * Taking the background out of a portrait with MODNet (see data/models/modnet), run in the
 * browser by onnxruntime-web. The runtime is loaded from /ort when needed rather than bundled:
 * its WebAssembly file alone is 15 MB, and only this tool uses it.
 */
import type * as Ort from 'onnxruntime-web';

/** The model sees pictures with the shorter side this long, both sides a multiple of 32. */
export const MODEL_SIDE = 512;
const STEP = 32;
/** A very long picture is run at most this long, which is plenty for the matte. */
const MAX_SIDE = 1536;

export interface Matte {
  /** 0 (background) to 1 (person) for each pixel, row by row. */
  alpha: Float32Array;
  w: number;
  h: number;
}

/** The size the model works at for a picture of w × h. */
export function modelSize(w: number, h: number): { w: number; h: number } {
  const scale = Math.min(MODEL_SIDE / Math.min(w, h), MAX_SIDE / Math.max(w, h));
  const fit = (n: number) => Math.max(STEP, Math.round((n * scale) / STEP) * STEP);
  return { w: fit(w), h: fit(h) };
}

/** RGBA pixels as the model's input: the red, then green, then blue planes, each value scaled to -1..1. */
export function toInput(rgba: Uint8ClampedArray, w: number, h: number): Float32Array {
  const n = w * h;
  const out = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    out[i] = rgba[i * 4] / 127.5 - 1;
    out[n + i] = rgba[i * 4 + 1] / 127.5 - 1;
    out[2 * n + i] = rgba[i * 4 + 2] / 127.5 - 1;
  }
  return out;
}

/**
 * The matte as an RGBA mask: white, with the matte as its alpha. Values under 4% become fully
 * clear and over 96% fully solid, which removes the faint haze the model leaves in backgrounds
 * without hardening the soft edge of hair.
 */
export function maskPixels(alpha: Float32Array, w: number, h: number): Uint8ClampedArray<ArrayBuffer> {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const a = (alpha[i] - 0.04) / 0.92;
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255;
    px[i * 4 + 3] = a <= 0 ? 0 : a >= 1 ? 255 : Math.round(a * 255);
  }
  return px;
}

type OrtModule = typeof Ort;
let ready: Promise<{ ort: OrtModule; session: Ort.InferenceSession }> | null = null;

/** Loads the runtime and the model, once a visit (the service worker keeps the files for later visits). */
export function loadMatting(): Promise<{ ort: OrtModule; session: Ort.InferenceSession }> {
  if (!ready) {
    ready = (async () => {
      const runtime = '/ort/ort.wasm.min.mjs';
      const ort = (await import(/* webpackIgnore: true */ runtime)) as OrtModule;
      ort.env.wasm.wasmPaths = '/ort/';
      // Several threads need a cross-origin isolated page, which this site is not.
      ort.env.wasm.numThreads = 1;
      const session = await ort.InferenceSession.create('/models/modnet-quantized.onnx', { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
      return { ort, session };
    })();
    // A failed load (no connection, say) can be tried again.
    ready.catch(() => {
      ready = null;
    });
  }
  return ready;
}

/** Finds the person in a picture: a matte at the model's size. */
export async function findPerson(source: CanvasImageSource, w: number, h: number): Promise<Matte> {
  const { ort, session } = await loadMatting();
  const size = modelSize(w, h);
  const canvas = document.createElement('canvas');
  canvas.width = size.w;
  canvas.height = size.h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, size.w, size.h);
  const input = new ort.Tensor('float32', toInput(ctx.getImageData(0, 0, size.w, size.h).data, size.w, size.h), [1, 3, size.h, size.w]);
  const result = await session.run({ [session.inputNames[0]]: input });
  const output = result[session.outputNames[0]];
  const alpha = new Float32Array(output.data as Float32Array);
  input.dispose();
  output.dispose();
  return { alpha, ...size };
}

/** The picture with the background taken out (transparent), or on a colour when one is given. */
export function cutOut(source: CanvasImageSource, w: number, h: number, matte: Matte, background: string | null): HTMLCanvasElement {
  const mask = document.createElement('canvas');
  mask.width = matte.w;
  mask.height = matte.h;
  mask.getContext('2d')!.putImageData(new ImageData(maskPixels(matte.alpha, matte.w, matte.h), matte.w, matte.h), 0, 0);
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(source, 0, 0, w, h);
  // Keep the picture only where the mask is, scaled up smoothly to the picture's size.
  ctx.globalCompositeOperation = 'destination-in';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(mask, 0, 0, w, h);
  if (background) {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalCompositeOperation = 'source-over';
  return out;
}
