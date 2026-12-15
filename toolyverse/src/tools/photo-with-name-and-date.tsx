'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { encodeJpeg } from '@/lib/image';
import { captionDate, captionLayout, exifDate, fitRange, kbLimits, type DateFormat, type Fitted, type Rect } from '@/lib/photo';
import { CropBox, pixelRect, useCropper, useDebounced, type Picture } from './CropBox';
import { Bench, Field, FileDrop, Notice, Segmented, Spinner, baseName, download, formatSize, type ToolProps } from './kit';
import { BlobImage } from './Preview';

type Place = 'below' | 'over';
type TextSize = 's' | 'm' | 'l';

const SCALE: Record<TextSize, number> = { s: 0.05, m: 0.06, l: 0.072 };
const SIZES = [
  { label: '3.5 × 4.5 cm (413 × 531)', w: '413', h: '531' },
  { label: '200 × 230', w: '200', h: '230' },
  { label: '350 × 450', w: '350', h: '450' },
];
const FORMATS: DateFormat[] = ['dd-mm-yyyy', 'dd/mm/yyyy', 'dd.mm.yyyy', 'dd mmm yyyy'];

const font = (px: number) => `700 ${px}px Arial, Helvetica, "Nirmala UI", "Noto Sans Devanagari", sans-serif`;
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const pixels = (s: string) => s.replace(/\D/g, '').slice(0, 4);
const kb = (s: string) => s.replace(/[^\d.]/g, '').slice(0, 6);

/** The framed part of the photo filling the photo area, and the name and date in a white band at the bottom. */
function render(picture: Picture, crop: Rect, out: { w: number; h: number }, lines: string[], scale: number, place: Place) {
  const canvas = document.createElement('canvas');
  canvas.width = out.w;
  canvas.height = out.h;
  const ctx = canvas.getContext('2d')!;
  const layout = captionLayout(lines, out.w, out.h, scale, (text, px) => {
    ctx.font = font(px);
    return ctx.measureText(text).width;
  });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.w, out.h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const photoH = place === 'below' ? out.h - layout.strip : out.h;
  // The frame has the photo area's shape; while it is being reshaped, take the middle of it.
  let { x, y, w, h } = crop;
  const shape = out.w / photoH;
  if (w / h > shape) {
    x += (w - h * shape) / 2;
    w = h * shape;
  } else {
    y += (h - w / shape) / 2;
    h = w / shape;
  }
  ctx.drawImage(picture, x, y, w, h, 0, 0, out.w, photoH);
  if (layout.strip) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, out.h - layout.strip, out.w, layout.strip);
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of layout.lines) {
      ctx.font = font(l.px);
      ctx.fillText(l.text, out.w / 2, l.y);
    }
  }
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

export default function PhotoWithNameAndDate(props: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [caps, setCaps] = useState(true);
  const [date, setDate] = useState('');
  const [dateFrom, setDateFrom] = useState<'camera' | 'today' | 'typed' | null>(null);
  const [format, setFormat] = useState<DateFormat>('dd-mm-yyyy');
  const [place, setPlace] = useState<Place>('below');
  const [textSize, setTextSize] = useState<TextSize>('m');
  const [w, setW] = useState('413');
  const [h, setH] = useState('531');
  const [minKb, setMinKb] = useState('20');
  const [maxKb, setMaxKb] = useState('50');
  const [made, setMade] = useState<{ blob: Blob; fit: Fitted; w: number; h: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const W = Math.round(Number(w));
  const H = Math.round(Number(h));
  const out = W >= 50 && H >= 50 && W <= 4000 && H <= 4000 ? { w: W, h: H } : null;
  const lines = [caps ? name.toLocaleUpperCase('en-IN') : name, captionDate(date, format)];
  const scale = SCALE[textSize];
  const strip = out ? captionLayout(lines, out.w, out.h, scale, () => 0).strip : 0;
  const photoH = out ? (place === 'below' ? out.h - strip : out.h) : 0;
  // The frame takes the photo area's shape once typing stops.
  const ratio = useDebounced(out && photoH > 0 ? out.w / photoH : null, 350);
  const cropper = useCropper(file, ratio);
  const { picture, rect, dims } = cropper;
  const limits = kbLimits(Number(minKb) || null, Number(maxKb) || null);

  useEffect(() => {
    if (!picture || !out || !limits || rect.w < 1) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const canvas = render(picture, pixelRect(rect, dims), out, lines, scale, place);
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
  }, [picture, rect, out?.w, out?.h, lines[0], lines[1], scale, place, limits?.min, limits?.max]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = async (f: File) => {
    setFile(f);
    setMade(null);
    if (dateFrom === 'typed') return;
    // The day the photo was taken, from the camera's data when the photo has it; otherwise today.
    let found: string | null;
    try {
      found = exifDate(new Uint8Array(await f.slice(0, 131072).arrayBuffer()));
    } catch {
      found = null;
    }
    setDate(found ?? today());
    setDateFrom(found ? 'camera' : 'today');
  };

  if (!file) return <FileDrop accept="image/jpeg,image/png,image/webp" onFiles={(f) => choose(f[0])} props={props} label="Choose your photo" hint="JPG, PNG or WebP" />;

  const fit = made?.fit;
  return (
    <Bench>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[340px_1fr]">
        <div className="space-y-5">
          <Field label="Name">
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="As in your application" autoComplete="name" maxLength={60} />
          </Field>
          <label className="flex items-center gap-2 text-[0.92rem]">
            <input type="checkbox" checked={caps} onChange={(e) => setCaps(e.target.checked)} /> In capital letters
          </label>
          <Field label="Date the photo was taken" hint={dateFrom === 'camera' ? 'Read from the photo’s camera data; change it if it is wrong.' : undefined}>
            <input type="date" className="field" value={date} onChange={(e) => (setDate(e.target.value), setDateFrom('typed'))} />
          </Field>
          <Field label="Date style">
            <select className="field" value={format} onChange={(e) => setFormat(e.target.value as DateFormat)}>
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f.toUpperCase()}
                  {date ? ` (${captionDate(date, f)})` : ''}
                </option>
              ))}
            </select>
          </Field>
          <Group label="Where the name and date go">
            <Segmented label="Where the name and date go" value={place} onChange={setPlace} options={[{ value: 'below', label: 'Below the photo' }, { value: 'over', label: 'On the photo' }]} />
          </Group>
          <Group label="Text size">
            <Segmented label="Text size" value={textSize} onChange={setTextSize} options={[{ value: 's', label: 'Small' }, { value: 'm', label: 'Medium' }, { value: 'l', label: 'Large' }]} />
          </Group>
          <Group label="Photo size in pixels" hint="Width × height from the form, with the name and date inside it.">
            <div className="flex items-center gap-2">
              <input className="field !w-24" inputMode="numeric" aria-label="Width in pixels" value={w} onChange={(e) => setW(pixels(e.target.value))} />
              <span aria-hidden="true">×</span>
              <input className="field !w-24" inputMode="numeric" aria-label="Height in pixels" value={h} onChange={(e) => setH(pixels(e.target.value))} />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {SIZES.map((s) => (
                <button key={s.label} type="button" onClick={() => (setW(s.w), setH(s.h))} className={`btn btn-ghost !min-h-9 !px-3 text-sm ${w === s.w && h === s.h ? '!border-ink !bg-paper-2' : ''}`}>
                  {s.label}
                </button>
              ))}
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
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" disabled={!made || busy} onClick={() => made && download(made.blob, `${baseName(file.name)}-name-date.jpg`)}>
              Download JPG
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => (setFile(null), setMade(null), cropper.clear())}>
              Another photo
            </button>
          </div>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-ghost !min-h-9 !px-3 text-sm" onClick={cropper.rotate}>
              Rotate 90°
            </button>
            <span className="text-[0.85rem] text-ink-3">Move the frame so your face and the top of your shoulders fill it.</span>
          </div>
          {cropper.error && <Notice tone="bad">{cropper.error}</Notice>}
          <div className="mt-3">
            <CropBox cropper={cropper} ratio={ratio} alt="Your photo, with the frame that chooses the part to keep">
              {place === 'over' && out && strip > 0 && (
                <div className="absolute inset-x-0 bottom-0 border-t-2 border-dashed border-black bg-white/75" style={{ height: `${(strip / out.h) * 100}%` }} />
              )}
            </CropBox>
          </div>
          <div className="mt-5 flex flex-wrap items-start gap-5">
            <div className="bg-paper-2 p-3">
              <BlobImage blob={made?.blob ?? null} alt="The photo with name and date, as it will be saved" className="block h-auto w-[220px] max-w-full border border-ink" />
            </div>
            <div className="min-w-0 flex-[1_1_220px] text-[0.92rem]" aria-live="polite">
              {made && (
                <p className="font-mono">
                  {made.w} × {made.h} px · {formatSize(made.blob.size)} <span className="text-ink-3">({made.blob.size.toLocaleString('en-IN')} bytes)</span>
                </p>
              )}
              {fit && <p className="text-ink-3">JPG quality {Math.round(fit.quality * 100)}%</p>}
              {busy && <Spinner text="Making the photo…" />}
              {!out && <Notice tone="bad">Type a width and a height between 50 and 4000 pixels.</Notice>}
              {!limits && <Notice tone="bad">The smallest file size is larger than the largest.</Notice>}
              {error && <Notice tone="bad">{error}</Notice>}
              {!name.trim() && <Notice>Type your name to print it {place === 'below' ? 'below' : 'on'} the photo with the date.</Notice>}
              {fit && !fit.fits && <Notice tone="warn">Even at the lowest quality this is over {maxKb} KB. Choose a smaller size in pixels, or check the limit.</Notice>}
              {fit && fit.padded > 0 && (
                <Notice tone="ok">
                  At its best quality the photo is {formatSize(fit.bytes.length - fit.padded)}, under the {minKb} KB minimum, so blank data was added to the file to reach it. The picture is exactly the same.
                </Notice>
              )}
            </div>
          </div>
        </div>
      </div>
    </Bench>
  );
}
