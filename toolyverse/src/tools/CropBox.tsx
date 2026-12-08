'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { drawCanvas, encode, loadBitmap, rotate90 } from '@/lib/image';
import { fitFrame, reshapeFrame, startFrame, type Rect } from '@/lib/photo';

/**
 * The crop frame shared by Crop Image and the form photo tools: a picture with a frame you
 * drag, resize by its corners or move with the arrow keys, optionally locked to a ratio.
 * The frame is kept in the picture's own pixels; the picture on screen is only a preview.
 */

export type { Rect };
export { fitFrame, pixelRect, reshapeFrame, startFrame } from '@/lib/photo';
export type Picture = ImageBitmap | HTMLCanvasElement;
type Dims = { w: number; h: number };

/** A value that follows another after it has stopped changing for `ms`, so typing does not reshape the frame on every key. */
export function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Loads a picture for cropping and keeps its frame. A new `ratio` reshapes the frame around
 * its centre; `frame` can choose the first frame (the signature tool finds the ink).
 */
export function useCropper(file: File | null, ratio: number | null, frame?: (p: Picture) => Rect | null) {
  const [picture, setPicture] = useState<Picture | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [rect, setRect] = useState<Rect>({ x: 0, y: 0, w: 0, h: 0 });
  const [error, setError] = useState<string | null>(null);
  const [shapedFor, setShapedFor] = useState(ratio);
  const dims: Dims = picture ? { w: picture.width, h: picture.height } : { w: 1, h: 1 };

  // React's way of adjusting state to a changed value: reshape during render, not in an effect.
  if (ratio !== shapedFor) {
    setShapedFor(ratio);
    if (ratio && picture) setRect(reshapeFrame(rect, dims, ratio));
  }

  const show = async (src: Picture) => {
    // The on-screen copy is at most 2000 px across; that is plenty to place a frame.
    const k = Math.min(1, 2000 / Math.max(src.width, src.height));
    const blob = await encode(drawCanvas(src, src.width * k, src.height * k), 'image/png');
    setPicture(src);
    setRect(frame?.(src) ?? startFrame(src.width, src.height, ratio));
    setError(null);
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(blob);
    });
  };

  // Load only when another picture is chosen; a later ratio reshapes the frame instead.
  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    loadBitmap(file)
      .then((b) => (cancelled ? undefined : show(b)))
      .catch((e) => !cancelled && setError((e as Error).message));
    return () => {
      cancelled = true;
    };
  }, [file]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    picture,
    url,
    rect,
    setRect,
    dims,
    error,
    rotate: async () => {
      if (picture) await show(rotate90(picture));
    },
    clear: () => {
      setPicture(null);
      setError(null);
      setUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return null;
      });
    },
  };
}

export type Cropper = ReturnType<typeof useCropper>;

export function CropBox({ cropper, ratio, alt, children }: { cropper: Cropper; ratio: number | null; alt: string; children?: ReactNode }) {
  const { url, rect, setRect, dims } = cropper;
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: string; sx: number; sy: number; start: Rect } | null>(null);

  // Which part is dragged comes from data-mode: move, or a corner (nw, ne, sw, se).
  const onDown = (e: React.PointerEvent<HTMLElement>) => {
    const mode = e.currentTarget.dataset.mode ?? 'move';
    e.preventDefault();
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { mode, sx: e.clientX, sy: e.clientY, start: rect };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const k = box.current ? dims.w / box.current.getBoundingClientRect().width : 1;
    const dx = (e.clientX - d.sx) * k;
    const dy = (e.clientY - d.sy) * k;
    const s = d.start;
    if (d.mode === 'move') return setRect(fitFrame({ ...s, x: s.x + dx, y: s.y + dy }, dims, null));
    let { x, y, w, h } = s;
    if (d.mode.includes('e')) w = s.w + dx;
    if (d.mode.includes('s')) h = s.h + dy;
    if (d.mode.includes('w')) {
      x = s.x + dx;
      w = s.w - dx;
    }
    if (d.mode.includes('n')) {
      y = s.y + dy;
      h = s.h - dy;
    }
    if (ratio) {
      // Corner drags follow the width; the height obeys the ratio, anchored at the far edge.
      const nh = w / ratio;
      if (d.mode.includes('n')) y = s.y + s.h - nh;
      h = nh;
    }
    setRect(fitFrame({ x, y, w, h }, dims, ratio));
  };
  const onUp = () => (drag.current = null);

  // Arrow keys move the frame; with Shift they make it larger or smaller.
  const onKey = (e: React.KeyboardEvent) => {
    const step = Math.max(1, Math.round(Math.max(dims.w, dims.h) / 100));
    const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
    const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    if (!e.shiftKey) return setRect(fitFrame({ ...rect, x: rect.x + dx, y: rect.y + dy }, dims, null));
    // Right and Down make the frame wider or taller, Left and Up smaller, around its centre.
    let { w, h } = rect;
    if (dx) w += dx * 2;
    else h += dy * 2;
    if (ratio) {
      if (dx) h = w / ratio;
      else w = h * ratio;
    }
    setRect(fitFrame({ x: rect.x - (w - rect.w) / 2, y: rect.y - (h - rect.h) / 2, w, h }, dims, ratio));
  };

  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <div className="flex justify-center bg-paper-2 p-3">
      {url && (
        <div ref={box} className="relative inline-block touch-none select-none" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={alt} className="block max-h-[520px] max-w-full" draggable={false} />
          <div
            className="absolute cursor-move border-2 border-white outline outline-1 outline-black focus-visible:outline-[3px] focus-visible:outline-[var(--signal)]"
            style={{ left: pct(rect.x, dims.w), top: pct(rect.y, dims.h), width: pct(rect.w, dims.w), height: pct(rect.h, dims.h), boxShadow: '0 0 0 9999px rgba(20,18,15,0.55)' }}
            data-mode="move"
            onPointerDown={onDown}
            onKeyDown={onKey}
            tabIndex={0}
            role="group"
            aria-label="Crop frame. Drag it or use the arrow keys to move it; drag a corner or use Shift and the arrow keys to resize it."
          >
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="border border-white/30" />
              ))}
            </div>
            {children && <div className="pointer-events-none absolute inset-0">{children}</div>}
            {['nw', 'ne', 'sw', 'se'].map((c) => (
              <span
                key={c}
                role="presentation"
                data-mode={c}
                onPointerDown={onDown}
                className="absolute h-4 w-4 border-2 border-black bg-white"
                style={{ [c.includes('n') ? 'top' : 'bottom']: -8, [c.includes('w') ? 'left' : 'right']: -8, cursor: `${c}-resize` }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
