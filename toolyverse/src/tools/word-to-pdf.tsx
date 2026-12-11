'use client';

import { useState } from 'react';
import { fitPages, wordToPrintPage, type WordPage } from '@/lib/word-print';
import { Bench, FileDrop, Notice, Spinner, baseName, sizeProblem, type ToolProps } from './kit';
import { PrintPreview } from './print-preview';

export default function WordToPdf(props: ToolProps) {
  const [doc, setDoc] = useState<(WordPage & { name: string }) | null>(null);
  const [layout, setLayout] = useState<ReturnType<typeof fitPages> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async (file: File) => {
    setError(null);
    const problem = sizeProblem(file, props);
    if (problem) return setError(problem);
    setBusy(true);
    try {
      const name = baseName(file.name);
      const page = await wordToPrintPage(new Uint8Array(await file.arrayBuffer()), name);
      setLayout(null);
      setDoc({ ...page, name });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Bench>
      {!doc && !busy && (
        <FileDrop
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onFiles={(f) => void open(f[0])}
          props={props}
          label="Choose a Word file"
          hint=".docx documents"
        />
      )}
      {busy && <Spinner text="Laying out the pages…" />}
      {error && <Notice tone="bad">{error}</Notice>}

      {doc && (
        <div className="flex flex-col gap-4">
          {layout && <p className="label">{layout.sheets === 1 ? '1 page' : `${layout.sheets} pages`}</p>}
          {layout && layout.overflowing > 0 && (
            <Notice>
              {layout.overflowing === 1 ? 'One page starts with a paragraph, table row or picture' : `${layout.overflowing} pages start with a paragraph, table row or picture`} taller
              than a sheet, so it continues on the next sheet, without the page&rsquo;s header and footer.
            </Notice>
          )}
          <PrintPreview
            html={doc.html}
            title={doc.name}
            pages="section.docx"
            onLayout={(d) => setLayout(fitPages(d))}
            note="Pages break where Word broke them when the file records it, as files saved by Microsoft Word do; other files are paged here, between lines and table rows."
            actions={
              <button type="button" className="btn btn-ghost" onClick={() => setDoc(null)}>
                Choose another file
              </button>
            }
          />
          <p className="text-[0.82rem] text-ink-3">
            Charts, SmartArt, some drawn shapes and EMF or WMF pictures are not shown. Tracked changes print as accepted, without comments.
          </p>
        </div>
      )}
    </Bench>
  );
}
