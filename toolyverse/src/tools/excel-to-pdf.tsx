'use client';

import { useState } from 'react';
import { excelToPrintPage, type SheetInfo } from '@/lib/excel-print';
import { Bench, FileDrop, Notice, Spinner, baseName, sizeProblem, type ToolProps } from './kit';
import { PrintPreview } from './print-preview';

interface Choices {
  fitWidth: boolean;
  indianGrouping: boolean;
  /** Sheets to print; every visible sheet when null. */
  sheets: string[] | null;
}

export default function ExcelToPdf(props: ToolProps) {
  const [file, setFile] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const [choices, setChoices] = useState<Choices>({ fitWidth: true, indianGrouping: true, sheets: null });
  const [sheets, setSheets] = useState<SheetInfo[]>([]);
  const [html, setHtml] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lay = async (f: { name: string; bytes: Uint8Array }, c: Choices) => {
    setBusy(true);
    setError(null);
    try {
      const page = await excelToPrintPage(f.bytes, { fitWidth: c.fitWidth, indianGrouping: c.indianGrouping, sheets: c.sheets ?? undefined }, f.name);
      setSheets(page.sheets);
      setHtml(page.html);
    } catch (e) {
      setHtml(null);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const open = async (picked: File) => {
    const problem = sizeProblem(picked, props);
    if (problem) return setError(problem);
    const f = { name: baseName(picked.name), bytes: new Uint8Array(await picked.arrayBuffer()) };
    const c = { ...choices, sheets: null };
    setFile(f);
    setChoices(c);
    await lay(f, c);
  };

  const change = (next: Partial<Choices>) => {
    const c = { ...choices, ...next };
    setChoices(c);
    if (file) void lay(file, c);
  };

  const printed = sheets.filter((s) => (choices.sheets ? choices.sheets.includes(s.name) : !s.hidden));
  const toggle = (name: string, on: boolean) => {
    const now = printed.map((s) => s.name);
    change({ sheets: on ? sheets.filter((s) => s.name === name || now.includes(s.name)).map((s) => s.name) : now.filter((n) => n !== name) });
  };

  return (
    <Bench>
      {!file && (
        <FileDrop
          accept=".xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onFiles={(f) => void open(f[0])}
          props={props}
          label="Choose an Excel file"
          hint=".xlsx workbooks"
        />
      )}
      {error && <Notice tone="bad">{error}</Notice>}
      {busy && <Spinner text="Laying out the sheets…" />}

      {file && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
            {sheets.length > 1 && (
              <fieldset>
                <legend className="label mb-1">Sheets</legend>
                {sheets.map((s) => (
                  <label key={s.name} className="mr-4 inline-flex items-center gap-2 text-[0.95rem]">
                    <input type="checkbox" className="h-4 w-4 accent-[var(--ink)]" checked={printed.some((p) => p.name === s.name)} onChange={(e) => toggle(s.name, e.target.checked)} />
                    {s.name}
                    {s.hidden && <span className="text-ink-3">(hidden)</span>}
                  </label>
                ))}
              </fieldset>
            )}
            <fieldset>
              <legend className="label mb-1">Layout</legend>
              <label className="mr-4 inline-flex items-center gap-2 text-[0.95rem]">
                <input type="checkbox" className="h-4 w-4 accent-[var(--ink)]" checked={choices.fitWidth} onChange={(e) => change({ fitWidth: e.target.checked })} />
                Fit wide sheets to the page width
              </label>
              <label className="inline-flex items-center gap-2 text-[0.95rem]">
                <input type="checkbox" className="h-4 w-4 accent-[var(--ink)]" checked={choices.indianGrouping} onChange={(e) => change({ indianGrouping: e.target.checked })} />
                Indian digit grouping (12,34,567)
              </label>
            </fieldset>
          </div>

          {html && (
            <>
              <PrintPreview
                html={html}
                title={file.name}
                pages="section.sheet > div"
                disabled={busy || printed.length === 0}
                note="Each sheet starts on a new page with its own paper size, orientation and margins from Excel."
                actions={
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setFile(null);
                      setHtml(null);
                      setSheets([]);
                    }}
                  >
                    Choose another file
                  </button>
                }
              />
              <p className="text-[0.82rem] text-ink-3">Pictures, charts, and Excel&rsquo;s own headers and footers are not included.</p>
            </>
          )}
        </div>
      )}
    </Bench>
  );
}
