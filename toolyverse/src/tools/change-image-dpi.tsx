'use client';

import { useState } from 'react';
import { printSize, readImage, setDpi, type ImageFacts } from '@/lib/dpi';
import { Bench, FileDrop, Notice, Segmented, baseName, download, formatSize, type ToolProps } from './kit';
import { BlobImage } from './Preview';

const CHOICES = ['72', '96', '150', '200', '300', '600'];
const digits = (s: string) => s.replace(/\D/g, '').slice(0, 5);
const cm = (n: number) => n.toFixed(2).replace(/\.?0+$/, '');

interface Opened {
  file: File;
  bytes: Uint8Array;
  facts: ImageFacts;
}

export default function ChangeImageDpi(props: ToolProps) {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [dpi, setDpiText] = useState(/^\d{1,5}$/.test(props.preset?.dpi ?? '') ? props.preset!.dpi : '300');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const open = async (file: File) => {
    setError(null);
    setSaved(null);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const facts = readImage(bytes);
    if (!facts) {
      const webp = /webp/i.test(file.type) || /\.webp$/i.test(file.name);
      setError(webp ? 'This is a WebP image. Change it to JPG first with WebP to JPG (toolyverse.com/webp-to-jpg), then set its DPI here.' : 'This is not a JPG or PNG file. Choose a JPG or PNG.');
      return;
    }
    setOpened({ file, bytes, facts });
  };

  if (!opened)
    return (
      <>
        <FileDrop accept="image/jpeg,image/png,.jpg,.jpeg,.png" onFiles={(f) => void open(f[0])} props={props} label="Choose a JPG or PNG" hint="The picture is not changed: only the DPI written in the file" />
        {error && <Notice tone="bad">{error}</Notice>}
      </>
    );

  const { file, bytes, facts } = opened;
  const n = Number(dpi);
  const ok = Number.isInteger(n) && n >= 1 && n <= 65535 && dpi !== '';
  const w = ok ? printSize(facts.width, n) : null;
  const h = ok ? printSize(facts.height, n) : null;
  const ext = facts.format === 'png' ? 'png' : 'jpg';
  const same = facts.dpi && facts.dpi.x === n && facts.dpi.y === n;

  const save = () => {
    try {
      const out = setDpi(bytes, n);
      const name = `${baseName(file.name)}-${n}dpi.${ext}`;
      download(out, name, facts.format === 'png' ? 'image/png' : 'image/jpeg');
      const extra = out.length - bytes.length;
      setSaved(`Saved ${name}: ${n} DPI, the same ${facts.width} × ${facts.height} pixels, ${formatSize(out.length)}${extra > 0 ? ` (${extra} bytes more, for the header that records the DPI)` : ''}.`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Bench>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
        <div className="bg-paper-2 p-3">
          <BlobImage blob={file} alt={`The chosen image, ${file.name}`} className="mx-auto block max-h-[300px] w-auto max-w-full border border-ink" />
        </div>
        <div className="space-y-5">
          <div>
            <p className="font-mono text-[0.95rem] [overflow-wrap:anywhere]">
              {file.name} · {facts.format === 'png' ? 'PNG' : 'JPG'} · {facts.width} × {facts.height} px · {formatSize(bytes.length)}
            </p>
            <p className="mt-1 text-[0.92rem] text-ink-2">
              DPI in the file now:{' '}
              {facts.dpi ? (
                <strong>{facts.dpi.x === facts.dpi.y ? facts.dpi.x : `${facts.dpi.x} × ${facts.dpi.y}`}</strong>
              ) : (
                <>
                  <strong>none recorded</strong> (most programs then assume 72 or 96)
                </>
              )}
            </p>
          </div>

          <div>
            <span className="label mb-1 block">New DPI</span>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented label="New DPI" value={CHOICES.includes(dpi) ? dpi : ''} onChange={(v) => (setDpiText(v), setSaved(null))} options={CHOICES.map((c) => ({ value: c, label: c }))} />
              <input aria-label="Other DPI" className="field !min-h-10 !w-24" inputMode="numeric" value={dpi} onChange={(e) => (setDpiText(digits(e.target.value)), setSaved(null))} />
            </div>
          </div>

          {ok && w && h ? (
            <p className="text-[0.95rem]">
              At {n} DPI it prints{' '}
              <strong>
                {cm(w.cm)} × {cm(h.cm)} cm
              </strong>{' '}
              ({cm(w.inches)} × {cm(h.inches)} inches).
            </p>
          ) : (
            <Notice tone="bad">Type a DPI from 1 to 65535.</Notice>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" disabled={!ok} onClick={save}>
              Download at {ok ? n : '…'} DPI
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => (setOpened(null), setSaved(null), setError(null))}>
              Another image
            </button>
          </div>
          {same && !saved && <Notice>The file already says {n} DPI. Downloading it again writes the same value in every place a program might read it.</Notice>}
          {saved && <Notice tone="ok">{saved}</Notice>}
          {error && <Notice tone="bad">{error}</Notice>}
          <p className="text-[0.82rem] text-ink-3">
            Only the DPI number changes. The pixels, the quality and the KB size stay as they are, so the photo looks the same on screen; DPI only sets how large it prints.
          </p>
        </div>
      </div>
    </Bench>
  );
}
