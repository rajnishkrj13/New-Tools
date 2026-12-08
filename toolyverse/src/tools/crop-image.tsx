'use client';

import { useState } from 'react';
import { EXT, drawCanvas, encode, needsBackground, outTypeFor } from '@/lib/image';
import { CropBox, pixelRect, useCropper } from './CropBox';
import { Bench, FileDrop, Notice, baseName, download, type ToolProps } from './kit';

const RATIOS: { label: string; r: number | null }[] = [
  { label: 'Free', r: null },
  { label: '1:1', r: 1 },
  { label: '4:3', r: 4 / 3 },
  { label: '3:4', r: 3 / 4 },
  { label: '16:9', r: 16 / 9 },
  { label: 'Passport 35×45', r: 35 / 45 },
];

export default function CropImage(props: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  // Pages made for one job can start locked to a ratio (the passport photo page: 35 × 45 mm).
  const [ratio, setRatio] = useState<number | null>(() => RATIOS.find((r) => r.label.toLowerCase().startsWith(props.preset?.ratio ?? '-'))?.r ?? null);
  const cropper = useCropper(file, ratio);
  const { picture, rect, dims, error } = cropper;

  const save = async () => {
    if (!picture || !file) return;
    const type = outTypeFor(file);
    const r = pixelRect(rect, dims);
    const blob = await encode(drawCanvas(picture, r.w, r.h, needsBackground(type) ? '#ffffff' : undefined, r), type, 0.95);
    download(blob, `${baseName(file.name)}-cropped.${EXT[type]}`);
  };

  if (!file) return <FileDrop accept="image/jpeg,image/png,image/webp" onFiles={(f) => setFile(f[0])} props={props} label="Choose an image" hint="JPG, PNG or WebP" />;

  return (
    <Bench>
      <div className="flex flex-wrap items-center gap-2">
        {RATIOS.map((r) => (
          <button key={r.label} type="button" onClick={() => setRatio(r.r)} className={`btn btn-ghost !min-h-9 !px-3 text-sm ${ratio === r.r ? '!border-ink !bg-paper-2' : ''}`}>
            {r.label}
          </button>
        ))}
        <button type="button" className="btn btn-ghost !min-h-9 !px-3 text-sm" onClick={cropper.rotate}>
          Rotate 90°
        </button>
        <span className="label ml-auto">
          {Math.round(rect.w)} × {Math.round(rect.h)} px
        </span>
      </div>
      {error && <Notice tone="bad">{error}</Notice>}
      <div className="mt-4">
        <CropBox cropper={cropper} ratio={ratio} alt="Image being cropped" />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={save} disabled={!picture}>
          Download cropped image
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => (setFile(null), cropper.clear())}>
          Another image
        </button>
      </div>
    </Bench>
  );
}
