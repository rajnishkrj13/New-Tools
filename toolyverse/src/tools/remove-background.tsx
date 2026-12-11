'use client';

import { useRef, useState } from 'react';
import { encode, loadBitmap } from '@/lib/image';
import { cutOut, findPerson, loadMatting, type Matte } from '@/lib/matting';
import { Bench, FileDrop, Notice, Segmented, Spinner, baseName, download, sizeProblem, type ToolProps } from './kit';

type Fill = 'none' | 'white' | 'colour';
const FILLS: { value: Fill; label: string }[] = [
  { value: 'none', label: 'Transparent' },
  { value: 'white', label: 'White' },
  { value: 'colour', label: 'Colour' },
];
const SWATCHES = ['#ffffff', '#dbe9f6', '#3d7cc9', '#d9d9d9', '#c0392b'];
// A light grey and white checkerboard shows where the picture is transparent.
const CHECKS = { backgroundImage: 'conic-gradient(#d6d6d6 25%, #fff 0 50%, #d6d6d6 0 75%, #fff 0)', backgroundSize: '18px 18px' };

type Stage = 'idle' | 'loading' | 'working' | 'done';

export default function RemoveBackground(props: ToolProps) {
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState<string | null>(null);
  const [fill, setFill] = useState<Fill>('none');
  const [colour, setColour] = useState('#dbe9f6');
  const [preview, setPreview] = useState<{ url: string; w: number; h: number; name: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const job = useRef<{ bitmap: ImageBitmap; matte: Matte; name: string } | null>(null);

  const backgroundFor = (f: Fill, c: string) => (f === 'white' ? '#ffffff' : f === 'colour' ? c : null);

  const show = async (f: Fill, c: string) => {
    const current = job.current;
    if (!current) return;
    const { bitmap, matte, name } = current;
    const canvas = cutOut(bitmap, bitmap.width, bitmap.height, matte, backgroundFor(f, c));
    const blob = await encode(canvas, 'image/png');
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old.url);
      return { url: URL.createObjectURL(blob), w: bitmap.width, h: bitmap.height, name };
    });
  };

  const open = async (file: File) => {
    setError(null);
    const problem = sizeProblem(file, props);
    if (problem) return setError(problem);
    job.current?.bitmap.close();
    job.current = null;
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old.url);
      return null;
    });
    try {
      setStage('loading');
      const bitmap = await loadBitmap(file);
      await loadMatting();
      setStage('working');
      const matte = await findPerson(bitmap, bitmap.width, bitmap.height);
      job.current = { bitmap, matte, name: baseName(file.name) };
      await show(fill, colour);
      setStage('done');
    } catch (e) {
      setStage('idle');
      const offline = typeof navigator !== 'undefined' && !navigator.onLine;
      setError(
        offline
          ? 'The background remover is not on this device yet and there is no connection. Connect once, and it is kept for next time.'
          : `That did not work: ${e instanceof Error ? e.message : String(e)}. Try another picture, or reload the page.`,
      );
    }
  };

  const choose = (f: Fill, c = colour) => {
    setFill(f);
    setColour(c);
    void show(f, c);
  };

  const save = async () => {
    const current = job.current;
    if (!current) return;
    setSaving(true);
    try {
      const { bitmap, matte, name } = current;
      const background = backgroundFor(fill, colour);
      const canvas = cutOut(bitmap, bitmap.width, bitmap.height, matte, background);
      if (background) download(await encode(canvas, 'image/jpeg', 0.92), `${name}-${fill === 'white' ? 'white' : 'new'}-background.jpg`, 'image/jpeg');
      else download(await encode(canvas, 'image/png'), `${name}-no-background.png`, 'image/png');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Bench>
      {stage === 'idle' && (
        <FileDrop
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onFiles={(f) => void open(f[0])}
          props={props}
          label="Choose a photo"
          hint="Made for photos of people: portraits, passport and profile photos"
        />
      )}
      {stage === 'loading' && <Spinner text="Loading the background remover: about 21 MB the first time, then kept on this device…" />}
      {stage === 'working' && <Spinner text="Finding the person…" />}
      {error && <Notice tone="bad">{error}</Notice>}

      {stage === 'done' && preview && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented label="Background" value={fill} options={FILLS} onChange={(f) => choose(f)} />
            {fill === 'colour' && (
              <div className="flex items-center gap-2" role="group" aria-label="Background colour">
                {SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Colour ${c}`}
                    aria-pressed={colour === c}
                    onClick={() => choose('colour', c)}
                    className={`h-8 w-8 border ${colour === c ? 'border-2 border-ink' : 'border-rule-2'}`}
                    style={{ background: c }}
                  />
                ))}
                <input type="color" aria-label="Any colour" value={colour} onChange={(e) => choose('colour', e.target.value)} className="h-8 w-10 cursor-pointer border border-rule-2 bg-card" />
              </div>
            )}
          </div>
          <div className="flex justify-center border border-rule p-2" style={fill === 'none' ? CHECKS : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL */}
            <img src={preview.url} alt="The photo with its background removed" width={preview.w} height={preview.h} className="h-auto max-h-[520px] w-auto max-w-full" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn" disabled={saving} onClick={() => void save()}>
              {fill === 'none' ? 'Download PNG' : 'Download JPG'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                job.current?.bitmap.close();
                job.current = null;
                setPreview((old) => {
                  if (old) URL.revokeObjectURL(old.url);
                  return null;
                });
                setStage('idle');
              }}
            >
              Choose another photo
            </button>
            <span className="text-[0.85rem] text-ink-3">
              {preview.w} × {preview.h} px{fill === 'none' ? ', transparent PNG' : ', JPG'}
            </span>
          </div>
          <p className="text-[0.82rem] text-ink-3">
            Made for people. Fine hair against a busy background is the hardest part: a plain background behind the person gives the cleanest edge.
          </p>
        </div>
      )}
      {stage === 'done' && !preview && <Spinner text="Drawing…" />}
    </Bench>
  );
}
