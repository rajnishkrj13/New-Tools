import { describe, expect, it } from 'vitest';
import { MODEL_SIDE, maskPixels, modelSize, toInput } from '../src/lib/matting';

describe('background remover', () => {
  it('sizes pictures for the model: shorter side 512, both sides multiples of 32', () => {
    expect(modelSize(3000, 4000)).toEqual({ w: 512, h: 672 });
    expect(modelSize(4000, 3000)).toEqual({ w: 672, h: 512 });
    expect(modelSize(300, 300)).toEqual({ w: MODEL_SIDE, h: MODEL_SIDE });
    // A panorama is capped on its long side; a sliver is never narrower than 32.
    expect(modelSize(10000, 1000)).toEqual({ w: 1536, h: 160 });
    expect(modelSize(5000, 10)).toEqual({ w: 1536, h: 32 });
    for (const [w, h] of [[1234, 987], [601, 2001], [35, 45]]) {
      const s = modelSize(w, h);
      expect(s.w % 32).toBe(0);
      expect(s.h % 32).toBe(0);
    }
  });

  it('feeds the model red, green and blue planes scaled to -1..1', () => {
    // Two pixels: pure red, then pure green.
    const px = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]);
    const input = toInput(px, 2, 1);
    expect(Array.from(input)).toEqual([1, -1, -1, 1, -1, -1]);
  });

  it('turns the matte into a white mask, clearing faint haze and filling near-solid parts', () => {
    const mask = maskPixels(new Float32Array([0, 0.03, 0.5, 0.97, 1]), 5, 1);
    const alpha = [3, 7, 11, 15, 19].map((i) => mask[i]);
    expect(alpha).toEqual([0, 0, 128, 255, 255]);
    expect(mask[0]).toBe(255);
    expect(mask[10]).toBe(255);
  });
});
