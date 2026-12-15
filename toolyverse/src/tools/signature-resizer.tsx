'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { drawCanvas, encode, encodeJpeg } from '@/lib/image';
import { cleanSignature, fitRange, frameAround, inkBounds, kbLimits, whiteToAlpha, type Fitted, type Rect } from '@/lib/photo';
import { CropBox, pixelRect, reshapeFrame, startFrame, useCropper, useDebounced, type Picture } from './CropBox';
import { Bench, FileDrop, Notice, Segmented, Spinner, baseName, download, formatSize, type ToolProps } from './kit';
import { BlobImage } from './Preview';

type Clean = 'off' | 'colour' | 'black';

/** What forms ask for, with the sizes many of them use; the boxes below can be changed. */
const KINDS = [
  { id: 'signature', label: 'Signature', w: '140', h: '60', min: '10', max: '20', file: 'signature' },
  { id: 'thumb', label: 'Thumb impression', w: '240', h: '240', min: '20', max: '50', file: 'thumb-impression' },
  { id: 'declaration', label: 'Handwritten declaration', w: '800', h: '400', min: '50', max: '100', file: 'declaration' },
];

const pixels = (s: string) => s.replace(/\D/g, '').slice(0, 4);
const kb = (s: string) => s.replace(/[^\d.]/g, '').slice(0, 6);

/** A frame around the ink, found on a small cleaned copy of the picture. */
function findInk(p: Picture, ratio: number | null): Rect | null {
  const k = Math.min(1, 800 / Math.max(p.width, p.height));
  const small = drawCanvas(p, p.width * k, p.height * k, '#ffffff');
  const ctx = small.getContext('2d')!;
  const data = ctx.getImageData(0, 0, small.width, small.height);
  cleanSignature(data.data, small.width, small.height, 'black');
  const ink = inkBounds(data.data, small.width, small.height);
  return ink && frameAround({ x: ink.x / k, y: ink.y / k, w: ink.w / k, h: ink.h / k }, { w: p.width, h: p.height }, ratio);
}

/** The framed part, cleaned, fitted inside the size on white. */
function render(p: Picture, crop: Rect, out: { w: number; h: number }, clean: Clean) {
  // Clean at up to three times the final size (never more than the photo has, nor 2.5 megapixels), then reduce it smoothly.
  const k = Math.min(1, 3 * Math.max(out.w / crop.w, out.h / crop.h), Math.sqrt(2_500_000 / (crop.w * crop.h)));
  const work = drawCanvas(p, crop.w * k, crop.h * k, '#ffffff', crop);
  if (clean !== 'off') {
    const wctx = work.getContext('2d')!;
    const data = wctx.getImageData(0, 0, work.width, work.height);
    cleanSignature(data.data, work.width, work.height, clean);
    wctx.putImageData(data, 0, 0);
  }
  const canvas = document.createElement('canvas');
  canvas.width = out.w;
  canvas.height = out.h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.w, out.h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const s = Math.min(out.w / work.width, out.h / work.height);
  ctx.drawImage(work, (out.w - work.width * s) / 2, (out.h - work.height * s) / 2, work.width * s, work.height * s);
  return canvas;
}

function Group({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <span className="label mb-1 block">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[0.8rem] text-ink-3">{hint}</span>}
    </div>
  );
}

export default function SignatureResizer(props: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [w, setW] = useState('140');
  const [h, setH] = useState('60');
  const [minKb, setMinKb] = useState('10');
  const [maxKb, setMaxKb] = useState('20');
  const [lock, setLock] = useState(true);
  const [clean, setClean] = useState<Clean>('colour');
  const [made, setMade] = useState<{ blob: Blob; fit: Fitted; w: number; h: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const W = Math.round(Number(w));
  const H = Math.round(Number(h));
  const out = W >= 16 && H >= 16 && W <= 3000 && H <= 3000 ? { w: W, h: H } : null;
  const ratio = useDebounced(lock && out ? out.w / out.h : null, 350);
  const cropper = useCropper(file, ratio, (p) => findInk(p, ratio));
  const { picture, rect, dims } = cropper;
  const limits = kbLimits(Number(minKb) || null, Number(maxKb) || null);
  const kind = KINDS.find((k) => k.w === w && k.h === h && k.min === minKb && k.max === maxKb);

  useEffect(() => {
    if (!picture || !out || !limits || rect.w < 1) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const canvas = render(picture, pixelRect(rect, dims), out, clean);
        const fit = await fitRange((q) => encodeJpeg(canvas, q), limits);
        if (!cancelled) {
          setMade({ blob: new Blob([fit.bytes.slice().buffer], { type: 'image/jpeg' }), fit, w: out.w, h: out.h });
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [picture, rect, out?.w, out?.h, clean, limits?.min, limits?.max]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (id: string) => {
    const k = KINDS.find((x) => x.id === id);
    if (!k) return;
    setW(k.w);
    setH(k.h);
    setMinKb(k.min);
    setMaxKb(k.max);
  };
  const find = () => picture && cropper.setRect(findInk(picture, ratio) ?? startFrame(dims.w, dims.h, ratio));
  // The same signature with no background at all, for placing on a document.
  const savePng = async () => {
    if (!picture || !out || !file) return;
    const canvas = render(picture, pixelRect(rect, dims), out, clean);
    const ctx = canvas.getContext('2d')!;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    whiteToAlpha(data.data);
    ctx.putImageData(data, 0, 0);
    download(await encode(canvas, 'image/png'), `${baseName(file.name)}-${kind?.file ?? 'signature'}-${out.w}x${out.h}-transparent.png`);
  };
  const whole = () => {
    const all = { x: 0, y: 0, w: dims.w, h: dims.h };
    cropper.setRect(ratio ? reshapeFrame(all, dims, ratio) : all);
  };

  if (!file) return <FileDrop accept="image/jpeg,image/png,image/webp" onFiles={(f) => (setFile(f[0]), setMade(null))} props={props} label="Choose the signature photo" hint="A photo or scan: JPG, PNG or WebP" />;

  const fit = made?.fit;
  return (
    <Bench>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[340px_1fr]">
        <div className="space-y-5">
          <Group label="What it is" hint="Sets the size and KB below to common values; change them to match your form.">
            <Segmented label="What it is" value={kind?.id ?? 'custom'} onChange={choose} options={[...KINDS.map((k) => ({ value: k.id, label: k.label })), { value: 'custom', label: 'Other' }]} />
          </Group>
          <Group label="Size in pixels">
            <div className="flex items-center gap-2">
              <input className="field !w-24" inputMode="numeric" aria-label="Width in pixels" value={w} onChange={(e) => setW(pixels(e.target.value))} />
              <span aria-hidden="true">×</span>
              <input className="field !w-24" inputMode="numeric" aria-label="Height in pixels" value={h} onChange={(e) => setH(pixels(e.target.value))} />
            </div>
          </Group>
          <Group label="File size in KB" hint="Leave the first box empty if the form sets no minimum.">
            <div className="flex items-center gap-2">
              <input className="field !w-20" inputMode="decimal" aria-label="Smallest file size in KB" value={minKb} onChange={(e) => setMinKb(kb(e.target.value))} />
              <span>to</span>
              <input className="field !w-20" inputMode="decimal" aria-label="Largest file size in KB" value={maxKb} onChange={(e) => setMaxKb(kb(e.target.value))} />
              <span>KB</span>
            </div>
          </Group>
          <Group label="Clean up" hint="White paper evens out shadows and keeps the ink’s colour; Black ink also makes the ink black.">
            <Segmented label="Clean up" value={clean} onChange={setClean} options={[{ value: 'colour', label: 'White paper' }, { value: 'black', label: 'Black ink' }, { value: 'off', label: 'Off' }]} />
          </Group>
          <label className="flex items-start gap-2 text-[0.92rem]">
            <input type="checkbox" className="mt-1" checked={lock} onChange={(e) => setLock(e.target.checked)} />
            <span>Frame in the shape of the size. Untick to frame freely; the result is then fitted inside the size on white.</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" disabled={!made || busy} onClick={() => made && download(made.blob, `${baseName(file.name)}-${kind?.file ?? 'signature'}-${made.w}x${made.h}.jpg`)}>
              Download JPG
            </button>
            <button type="button" className="btn btn-ghost" disabled={!made || busy} onClick={() => void savePng()}>
              Transparent PNG
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => (setFile(null), setMade(null), cropper.clear())}>
              Another picture
            </button>
          </div>
          <p className="text-[0.82rem] text-ink-3">Forms want the JPG. The transparent PNG has no background at all, for placing your signature on a letter or a PDF; it is not cut to the KB limit.</p>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-ghost !min-h-9 !px-3 text-sm" onClick={find} disabled={!picture}>
              Find the signature
            </button>
            <button type="button" className="btn btn-ghost !min-h-9 !px-3 text-sm" onClick={whole} disabled={!picture}>
              Whole picture
            </button>
            <button type="button" className="btn btn-ghost !min-h-9 !px-3 text-sm" onClick={cropper.rotate} disabled={!picture}>
              Rotate 90°
            </button>
          </div>
          {cropper.error && <Notice tone="bad">{cropper.error}</Notice>}
          <div className="mt-3">
            <CropBox cropper={cropper} ratio={ratio} alt="The signature photo, with the frame that chooses the part to keep" />
          </div>
          <div className="mt-5 flex flex-wrap items-start gap-5">
            <div className="max-w-full bg-paper-2 p-3" style={{ width: made ? Math.min(made.w * 2, 480) + 24 : 200 }}>
              <BlobImage blob={made?.blob ?? null} alt="The result, shown enlarged" className="block h-auto w-full border border-ink" />
            </div>
            <div className="min-w-0 flex-[1_1_220px] text-[0.92rem]" aria-live="polite">
              {made && (
                <p className="font-mono">
                  {made.w} × {made.h} px · {formatSize(made.blob.size)} <span className="text-ink-3">({made.blob.size.toLocaleString('en-IN')} bytes)</span>
                </p>
              )}
              {fit && <p className="text-ink-3">JPG quality {Math.round(fit.quality * 100)}% · shown at twice its size</p>}
              {busy && <Spinner text="Making the file…" />}
              {!out && <Notice tone="bad">Type a width and a height between 16 and 3000 pixels.</Notice>}
              {!limits && <Notice tone="bad">The smallest file size is larger than the largest.</Notice>}
              {error && <Notice tone="bad">{error}</Notice>}
              {fit && !fit.fits && <Notice tone="warn">Even at the lowest quality this is over {maxKb} KB. Choose a smaller size in pixels, or check the limit.</Notice>}
              {fit && fit.padded > 0 && (
                <Notice tone="ok">
                  At its best quality the file is {formatSize(fit.bytes.length - fit.padded)}, under the {minKb} KB minimum, so blank data was added to reach it. The picture is exactly the same.
                </Notice>
              )}
            </div>
          </div>
        </div>
      </div>
    </Bench>
  );
}
