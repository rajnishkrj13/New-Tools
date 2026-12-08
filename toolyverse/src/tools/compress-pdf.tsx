'use client';

import Link from 'next/link';
import { useState } from 'react';
import { COMPRESS_LEVELS, compressPdfImages } from '@editor/engines/PdfTools';
import { recodeJpeg } from '@/lib/image';
import { SOFT_BELOW, compressToSize, limitBytes, type SizeResult } from '@/lib/pdf/compress-target';
import { Bench, Field, FileDrop, Notice, Segmented, Spinner, baseName, download, formatSize, type ToolProps } from './kit';
import { usePdfFile } from './usePdfFile';

type Mode = 'size' | 'balanced' | 'small';

/** Common upload limits, in KB. */
const SIZES = [100, 200, 300, 500, 1000, 2000];
const sizeLabel = (kb: number) => (kb >= 1000 && kb % 1000 === 0 ? `${kb / 1000} MB` : `${kb} KB`);

export default function CompressPdf(props: ToolProps) {
  const pdf = usePdfFile();
  // Pages made for one limit ("compress PDF to 100 KB") start in size mode with that limit.
  const presetKb = Number(props.preset?.kb) > 0 ? Number(props.preset?.kb) : 0;
  const [mode, setMode] = useState<Mode>(presetKb ? 'size' : 'balanced');
  const [kb, setKb] = useState(String(presetKb || 200));
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState<(SizeResult & { mode: Mode; kb: number }) | null>(null);

  if (!pdf.file || !pdf.bytes)
    return (
      <>
        <FileDrop accept="application/pdf,.pdf" onFiles={(f) => (setResult(null), pdf.open(f[0]))} props={props} label="Choose a PDF" />
        {pdf.error && <Notice tone="bad">{pdf.error}</Notice>}
      </>
    );

  const run = async () => {
    const want = Number(kb);
    if (mode === 'size' && !(want > 0)) return pdf.setError('Enter the size the PDF has to fit in, in KB.');
    pdf.setError(null);
    setBusy('Compressing the photos inside…');
    setResult(null);
    try {
      if (mode === 'size') {
        const r = await compressToSize(pdf.bytes!, limitBytes(want), recodeJpeg, (l, n) =>
          setBusy(`Try ${n}: photos at up to ${l.maxSide.toLocaleString('en-IN')} pixels, quality ${Math.round(l.quality * 100)}%…`),
        );
        setResult({ ...r, mode, kb: want });
      } else {
        const r = await compressPdfImages(pdf.bytes!, COMPRESS_LEVELS[mode], recodeJpeg);
        setResult({ ...r, reached: true, already: false, level: COMPRESS_LEVELS[mode], tries: 1, mode, kb: 0 });
      }
    } catch (e) {
      pdf.setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const before = pdf.bytes.length;
  const after = result?.bytes.length ?? before;
  const smaller = !!result && !result.already && after < before;
  const saved = `${Math.round((1 - after / before) * 100)}% smaller`;
  const photos = result ? `${result.shrunk} of ${result.candidates} photo${result.candidates === 1 ? '' : 's'} reduced` : '';
  // Shrinking the photos as far as they go saved under a sixth: the size is in text and fonts, not photos.
  const mostlyText = after > before * 0.85;
  const fileName = result?.mode === 'size' && result.reached ? `${baseName(pdf.file.name)}-${result.kb >= 1000 && result.kb % 1000 === 0 ? `${result.kb / 1000}mb` : `${result.kb}kb`}.pdf` : `${baseName(pdf.file.name)}-compressed.pdf`;
  const clear = () => (setResult(null), pdf.setError(null));

  return (
    <Bench>
      <p className="label">
        {pdf.file.name} · {pdf.pages} pages · {formatSize(before)}
      </p>
      <div className="mt-4">
        <Segmented
          label="Compression"
          value={mode}
          onChange={(v) => (setMode(v), clear())}
          options={[
            { value: 'size', label: 'To a size' },
            { value: 'balanced', label: 'Balanced · screen quality' },
            { value: 'small', label: 'Strong · smallest for email' },
          ]}
        />
      </div>
      {mode === 'size' && (
        <div className="mt-4">
          <Field label="Must fit in (KB)" hint="The PDF is kept under this size with the best quality that fits. 1 MB = 1000 KB.">
            <div className="flex flex-wrap gap-2">
              <input className="field !w-28" inputMode="numeric" aria-label="Size limit in KB" value={kb} onChange={(e) => (setKb(e.target.value.replace(/[^\d]/g, '')), clear())} />
              {SIZES.map((v) => (
                <button key={v} type="button" onClick={() => (setKb(String(v)), clear())} className={`btn btn-ghost !min-h-11 !px-3 ${kb === String(v) ? '!border-ink' : ''}`}>
                  {sizeLabel(v)}
                </button>
              ))}
            </div>
          </Field>
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="btn" disabled={!!busy} onClick={run}>
          {mode === 'size' && Number(kb) > 0 ? `Compress to under ${sizeLabel(Number(kb))}` : 'Compress'}
        </button>
        {smaller && (
          <button type="button" className="btn" onClick={() => download(result!.bytes, fileName, 'application/pdf')}>
            Download {formatSize(after)}
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={() => (pdf.reset(), setResult(null))}>
          Another PDF
        </button>
      </div>
      {busy && <Spinner text={busy} />}
      {pdf.error && <Notice tone="bad">{pdf.error}</Notice>}
      {result && result.mode !== 'size' && (
        <>
          {smaller ? (
            <Notice tone="ok">
              {formatSize(before)} → {formatSize(after)}: {saved} ({photos}).
            </Notice>
          ) : (
            <Notice tone="warn">{result.candidates ? 'The photos in this PDF are already small, so it could not be made smaller.' : 'This PDF has no photos to reduce; text and drawings are already compact.'}</Notice>
          )}
        </>
      )}
      {result && result.mode === 'size' && (
        <>
          {result.already && (
            <Notice tone="ok">
              This PDF is {formatSize(before)}, already under {sizeLabel(result.kb)}. You can upload it as it is.
            </Notice>
          )}
          {result.reached && !result.already && (
            <Notice tone="ok">
              {formatSize(before)} → {formatSize(after)}: under {sizeLabel(result.kb)}, {saved}. Photos redrawn at up to {result.level!.maxSide.toLocaleString('en-IN')} pixels, quality {Math.round(result.level!.quality * 100)}% ({photos}).
            </Notice>
          )}
          {result.reached && !result.already && result.level!.maxSide < SOFT_BELOW && (
            <Notice tone="warn">To fit, the pages were made quite small. Zoom in on the result and check that small print is still readable before you upload it.</Notice>
          )}
          {!result.reached && (
            <Notice tone="warn">
              {!result.candidates
                ? `This PDF has no photos to reduce: its ${formatSize(before)} is text, fonts and drawings, which are already compact.`
                : !result.shrunk
                  ? 'The photos in this PDF are already small, so it could not be made smaller.'
                  : mostlyText
                    ? `Its photos are only a small part of its ${formatSize(before)}: even at the lowest setting it is ${formatSize(after)}, still over ${sizeLabel(result.kb)}. The rest is text, fonts and drawings, which are already compact.`
                    : `The smallest this PDF gets is ${formatSize(after)}, still over ${sizeLabel(result.kb)}, even with its photos at the lowest setting.`}{' '}
              To get under the limit, keep only the pages that are asked for with{' '}
              <Link className="underline" href="/split-pdf">
                Split PDF
              </Link>
              {mostlyText || !result.candidates ? '.' : ', or scan the paper again in greyscale at 150 to 200 dpi.'}
            </Notice>
          )}
        </>
      )}
    </Bench>
  );
}
