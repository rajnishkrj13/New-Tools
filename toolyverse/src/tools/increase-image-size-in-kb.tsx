'use client';

import { useEffect, useState } from 'react';
import { drawCanvas, encodeJpeg, loadBitmap } from '@/lib/image';
import { fitRange, kbLimits, type Fitted } from '@/lib/photo';
import { Bench, Field, FileDrop, Notice, Segmented, Spinner, baseName, download, formatSize, type ToolProps } from './kit';
import { BlobImage } from './Preview';

type How = 'keep' | 'enlarge';
interface Made {
  blob: Blob;
  /** Null when the original was already inside the limits and is kept as it is. */
  fit: Fitted | null;
  w: number;
  h: number;
  scale: number;
}

/** Enlargements tried in turn, up to 4000 pixels on the longer side. */
const STEPS = [1, 1.25, 1.5, 2, 2.5, 3, 4];
const kb = (s: string) => s.replace(/[^\d.]/g, '').slice(0, 6);

async function make(file: File, limits: { min: number; max: number }, how: How): Promise<Made> {
  const bitmap = await loadBitmap(file);
  try {
    // A JPG already inside the limits is kept: saving it again would only lose detail.
    if (file.type === 'image/jpeg' && file.size >= limits.min && file.size <= limits.max) return { blob: file, fit: null, w: bitmap.width, h: bitmap.height, scale: 1 };
    let scale = 1;
    if (how === 'enlarge') {
      // The smallest enlargement that reaches the minimum at full quality; the quality is then lowered as far as it can be.
      for (const s of STEPS) {
        if (s > 1 && Math.max(bitmap.width, bitmap.height) * s > 4000) break;
        scale = s;
        const bytes = await encodeJpeg(drawCanvas(bitmap, bitmap.width * s, bitmap.height * s, '#ffffff'), 1);
        if (bytes.length >= limits.min) break;
      }
    }
    const canvas = drawCanvas(bitmap, bitmap.width * scale, bitmap.height * scale, '#ffffff');
    const fit = await fitRange((q) => encodeJpeg(canvas, q), limits);
    return { blob: new Blob([fit.bytes.slice().buffer], { type: 'image/jpeg' }), fit, w: canvas.width, h: canvas.height, scale };
  } finally {
    bitmap.close();
  }
}

export default function IncreaseImageSize(props: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [minKb, setMinKb] = useState(() => (Number(props.preset?.kb) > 0 ? String(Number(props.preset?.kb)) : '50'));
  const [maxKb, setMaxKb] = useState('');
  const [how, setHow] = useState<How>('keep');
  const [made, setMade] = useState<Made | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const limits = kbLimits(Number(minKb) || null, Number(maxKb) || null);

  useEffect(() => {
    if (!file || !limits || !limits.min) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await make(file, limits, how);
        if (!cancelled) {
          setMade(r);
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
  }, [file, how, limits?.min, limits?.max]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!file) return <FileDrop accept="image/jpeg,image/png,image/webp" onFiles={(f) => (setFile(f[0]), setMade(null))} props={props} label="Choose an image" hint="JPG, PNG or WebP" />;

  const fit = made?.fit;
  const before = fit ? fit.bytes.length - fit.padded : 0;
  return (
    <Bench>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[360px_1fr]">
        <div className="space-y-5">
          <Field label="Make it at least (KB)">
            <div className="flex flex-wrap gap-2">
              <input className="field !w-28" inputMode="decimal" value={minKb} onChange={(e) => setMinKb(kb(e.target.value))} />
              {['20', '50', '100', '200'].map((v) => (
                <button key={v} type="button" onClick={() => setMinKb(v)} className={`btn btn-ghost !min-h-11 !px-3 ${minKb === v ? '!border-ink' : ''}`}>
                  {v}
                </button>
              ))}
            </div>
          </Field>
          <Field label="And at most (KB)" hint="Optional: the form’s upper limit, if it has one.">
            <input className="field !w-28" inputMode="decimal" value={maxKb} onChange={(e) => setMaxKb(kb(e.target.value))} />
          </Field>
          <div>
            <span className="label mb-1 block">How</span>
            <Segmented label="How" value={how} onChange={setHow} options={[{ value: 'keep', label: 'Keep the pixel size' }, { value: 'enlarge', label: 'Also enlarge it' }]} />
            <span className="mt-1 block text-[0.8rem] text-ink-3">
              {how === 'keep' ? 'Width and height stay the same, for forms that also check them.' : 'For forms that want a bigger picture too: it is enlarged in steps, up to 4000 pixels.'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" disabled={!made || busy} onClick={() => made && download(made.blob, `${baseName(file.name)}-${Math.round(made.blob.size / 1024)}kb.jpg`)}>
              Download JPG
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => (setFile(null), setMade(null))}>
              Another image
            </button>
          </div>
        </div>
        <div aria-live="polite">
          <dl className="grid grid-cols-3 border-l border-t border-ink font-mono text-[0.9rem]">
            {[
              ['Before', formatSize(file.size)],
              ['After', made ? formatSize(made.blob.size) : '…'],
              ['Pixels', made ? `${made.w} × ${made.h}` : '…'],
            ].map(([k, v]) => (
              <div key={k} className="border-b border-r border-ink px-3 py-2">
                <dt className="label">{k}</dt>
                <dd className="text-[1.15rem] font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          {made && <p className="mt-2 text-[0.85rem] text-ink-3">{made.blob.size.toLocaleString('en-IN')} bytes</p>}
          {busy && <Spinner text="Working…" />}
          {!limits && <Notice tone="bad">The smallest size is larger than the largest.</Notice>}
          {limits && !limits.min && <Notice>Type the smallest size the form accepts, in KB.</Notice>}
          {error && <Notice tone="bad">{error}</Notice>}
          {made && !fit && <Notice tone="ok">This JPG is already inside the limits, so it is kept exactly as it is.</Notice>}
          {fit && file.size > (limits?.max ?? Infinity) && <Notice>The image was over the maximum, so it was made smaller to fit instead.</Notice>}
          {fit && !fit.fits && <Notice tone="warn">Even at the lowest quality this is over {maxKb} KB. Choose “Keep the pixel size”, or check the limit.</Notice>}
          {made && fit && fit.fits && file.size <= (limits?.max ?? Infinity) && (
            <Notice tone="ok">
              {made.scale > 1 ? `Enlarged to ${made.w} × ${made.h} pixels and saved` : 'Saved again'} at JPG quality {Math.round(fit.quality * 100)}%
              {fit.padded > 0
                ? `, which made ${formatSize(before)}; blank data was then added to reach the minimum. The picture is exactly the same; only the file is larger.`
                : ', which alone made the file large enough.'}
            </Notice>
          )}
          {made && file.type !== 'image/jpeg' && <Notice>Saved as JPG, the format almost every form asks for.</Notice>}
          <div className="mt-3 flex min-h-[200px] items-center justify-center bg-paper-2 p-3">
            <BlobImage blob={made?.blob ?? null} alt="The image after increasing its size" className="max-h-[420px] max-w-full object-contain" />
          </div>
        </div>
      </div>
    </Bench>
  );
}
