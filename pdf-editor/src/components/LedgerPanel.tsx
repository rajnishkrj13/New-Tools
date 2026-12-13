import { useEffect, useMemo } from 'react';
import { Calculator, CircleCheck, FileSpreadsheet, Loader2, RotateCcw, TriangleAlert, Wrench, X } from 'lucide-react';
import type { CellEditObject } from '../types/objects';
import { columnName, computeLedger, formatAmount, ruleText, type AmountCol, type LedgerCol } from '../engines/Ledger';
import { OCR_LANGUAGES, type OcrLanguage } from '../engines/Ocr';
import { ledgerWorkbook } from '../engines/LedgerXlsx';
import { getState, useEditorStore } from '../store/documentStore';
import { correctBalances, rereadScans, resetLedger, scanLedger, stopLedgerScan, typedInputs, useLedgerStore } from '../store/ledgerActions';
import { downloadBytes } from '../utils/imageUtils';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Right-hand panel of the Ledger tool: what was found, the totals, every line and the Excel download. */
export function LedgerPanel() {
  const tool = useEditorStore((s) => s.tool);
  const pages = useEditorStore((s) => s.pages);
  const docKey = useEditorStore((s) => s.docKey);
  const objects = useEditorStore((s) => s.objects);
  const fileName = useEditorStore((s) => s.doc?.fileName ?? 'ledger.pdf');
  const { status, progress, step, lang, hadScans, ledger, message, focus } = useLedgerStore();

  // Read the ledger when the tool opens, and again when pages are moved, added or removed.
  useEffect(() => {
    if (tool === 'ledger') void scanLedger();
  }, [tool, pages, docKey]);

  const edits = useMemo(() => {
    const m = new Map<string, CellEditObject>();
    for (const o of objects) if (o.type === 'celledit') m.set(o.cell, o);
    return m;
  }, [objects]);
  const result = useMemo(() => {
    if (!ledger) return null;
    const inputs: Record<string, string> = {};
    for (const [cell, o] of edits) if (o.input !== undefined) inputs[cell] = o.input;
    return computeLedger(ledger, inputs);
  }, [ledger, edits]);

  if (tool !== 'ledger') return null;
  const close = () => getState().setTool('select');
  const money = (minor: number | null, col: AmountCol, prefix = true) =>
    minor === null || !ledger ? '' : formatAmount(minor, ledger.decimals, prefix ? { ...ledger.formats[col], zero: null } : { ...ledger.formats[col], prefix: '' });
  const has = (col: AmountCol) => !!ledger?.rows.some((r) => r.ids[col]);
  const typedCount = [...edits.values()].filter((e) => e.input !== undefined).length;
  // The balances that did not add up do now: worked out again, or the amounts beside them corrected.
  const corrected =
    !!ledger &&
    !!result &&
    ledger.mismatches.every((r) => {
      const id = ledger.rows[r].ids.balance;
      return !!id && (edits.has(id) || !result.plans.some((p) => p.row === r && p.col === 'balance'));
    });
  const workedOut = [...edits.values()].filter((e) => e.input === undefined).length;
  const pageList = (list: number[]) => {
    if (!list.length) return '';
    const first = list[0] + 1;
    const last = list[list.length - 1] + 1;
    return first === last ? `page ${first}` : `pages ${first}–${last}`;
  };

  const openCell = (row: number, col: LedgerCol) => {
    if (!ledger) return;
    const r = ledger.rows[row];
    const page = col === 'balance' ? r.balancePage ?? r.mainPage : r.mainPage;
    getState().goToPage(page);
    useLedgerStore.setState({ focus: { row, col } });
  };

  const downloadExcel = () => {
    if (!ledger) return;
    const base = fileName.replace(/\.pdf$/i, '').replace(/-edited$/i, '');
    downloadBytes(ledgerWorkbook(ledger, typedInputs(), base), `${base}.xlsx`, XLSX);
  };

  return (
    <aside className="absolute bottom-0 right-0 top-0 z-30 flex w-[330px] shrink-0 flex-col border-l border-slate-200 bg-white shadow-float lg:static lg:shadow-none" aria-label="Ledger">
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
        <Calculator size={16} className="text-brand-600" />
        <div className="flex-1 text-sm font-semibold text-slate-900">Ledger</div>
        <button type="button" aria-label="Close the ledger" onClick={close} className="rounded p-1 text-slate-500 hover:bg-slate-100">
          <X size={15} />
        </button>
      </div>

      {(status === 'scanning' || status === 'reading') && (
        <div className="space-y-2 px-4 py-4 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Loader2 size={14} className="animate-spin text-brand-500" /> {step ?? 'Reading the pages…'} {Math.round(progress * 100)}%
          </div>
          {status === 'reading' && (
            <>
              <p className="leading-relaxed">
                This page is a scan or photo, so its text is being recognised on this device first (a few seconds a page; nothing is uploaded).
              </p>
              <button type="button" onClick={stopLedgerScan} className="rounded border border-slate-200 px-2 py-1 font-medium text-slate-700 hover:bg-slate-50">
                Stop
              </button>
            </>
          )}
        </div>
      )}
      {(status === 'none' || status === 'error') && (
        <div className="space-y-2 px-4 py-4 text-xs leading-relaxed text-slate-600">
          <p className="flex items-start gap-1.5 text-amber-800">
            <TriangleAlert size={14} className="mt-0.5 shrink-0" /> {message}
          </p>
          <p>
            Any column names work (Withdrawal / Deposit, Paid / Received, जमा / नामे…), on PDFs, scans and photos. A column of running balances, or a total
            at the end, is what the tool needs to find the table.
          </p>
          {hadScans && <ScanLanguage lang={lang} />}
        </div>
      )}

      {status === 'ready' && ledger && result && (
        <>
          <div className="space-y-3 border-b border-slate-200 px-4 py-3 text-xs text-slate-600">
            <p>
              <b className="text-slate-900">{ledger.rows.filter((r) => r.kind === 'entry').length} entries</b> on {pageList(ledger.pages)}
              {ledger.split && ', with the balances on their own pages'}.
            </p>
            {ledger.hasBalance && <p className="rounded-md bg-slate-50 px-2 py-1.5 font-medium text-slate-700">{ruleText(ledger)}</p>}
            {ledger.scanned && (
              <div className="space-y-1.5 rounded-md bg-sky-50 p-2 text-sky-900 ring-1 ring-sky-200">
                <p>
                  Read from a scan. Check the numbers below against the page: if one was misread, click it and type the right value. Changed numbers are
                  covered with the paper colour and written in the closest font.
                </p>
                <ScanLanguage lang={lang} />
              </div>
            )}
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1 tabular-nums">
              {ledger.opening !== 0 && (
                <>
                  <dt>Opening balance</dt>
                  <dd className="text-right font-medium text-slate-900">{money(ledger.opening, 'balance')}</dd>
                </>
              )}
              {has('debit') && (
                <>
                  <dt>Total {columnName(ledger, 'debit').toLowerCase()}</dt>
                  <dd className="text-right font-medium text-slate-900">{money(result.totals.debit, 'debit')}</dd>
                </>
              )}
              {has('credit') && (
                <>
                  <dt>Total {columnName(ledger, 'credit').toLowerCase()}</dt>
                  <dd className="text-right font-medium text-slate-900">{money(result.totals.credit, 'credit')}</dd>
                </>
              )}
              {result.totals.closing !== null && (
                <>
                  <dt>Closing {columnName(ledger, 'balance').toLowerCase()}</dt>
                  <dd className="text-right font-semibold text-brand-700">{money(result.totals.closing, 'balance')}</dd>
                </>
              )}
            </dl>
            {ledger.hasBalance &&
              (ledger.mismatches.length && corrected ? (
                <p className="flex items-start gap-1.5 text-emerald-700">
                  <CircleCheck size={14} className="mt-0.5 shrink-0" />
                  Every balance adds up now (the PDF had {ledger.mismatches.length} that did not).
                </p>
              ) : ledger.mismatches.length ? (
                <div className="space-y-1.5 rounded-md bg-amber-50 p-2 text-amber-900 ring-1 ring-amber-200">
                  <p className="flex items-start gap-1.5">
                    <TriangleAlert size={14} className="mt-0.5 shrink-0" />
                    {ledger.mismatches.length} balance{ledger.mismatches.length > 1 ? 's' : ''} in the PDF {ledger.mismatches.length > 1 ? 'do' : 'does'} not add up
                    (first on line {ledger.mismatches[0] + 1}).
                  </p>
                  <button type="button" onClick={correctBalances} className="flex items-center gap-1 rounded border border-amber-300 bg-white px-2 py-1 font-medium hover:bg-amber-100">
                    <Wrench size={12} /> Correct the balances
                  </button>
                </div>
              ) : (
                <p className="flex items-center gap-1.5 text-emerald-700">
                  <CircleCheck size={14} /> Every balance in the PDF adds up.
                </p>
              ))}
            <p className="leading-relaxed">
              Click a date, debit or credit on the page (or below) and type the new value. Balances and totals change by
              themselves, in the PDF&apos;s own font. <b>Download PDF</b> saves them.
            </p>
            {(typedCount > 0 || workedOut > 0) && (
              <div className="flex items-center justify-between gap-2">
                <span>
                  <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-amber-400" />
                  {typedCount} changed · <span className="mx-1 inline-block h-2 w-2 rounded-sm bg-emerald-400" />
                  {workedOut} worked out
                </span>
                <button type="button" onClick={resetLedger} className="flex items-center gap-1 rounded border border-slate-200 px-2 py-1 font-medium text-slate-700 hover:bg-slate-50">
                  <RotateCcw size={12} /> Undo all
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={downloadExcel}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-600 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              <FileSpreadsheet size={15} /> Download Excel (with formulas)
            </button>
          </div>

          <div className="grid grid-cols-[30px_76px_1fr_1fr_1fr] gap-x-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            <span>#</span>
            <span className="truncate">{columnName(ledger, 'date')}</span>
            <span className="truncate text-right">{has('debit') ? columnName(ledger, 'debit') : ''}</span>
            <span className="truncate text-right">{has('credit') ? columnName(ledger, 'credit') : ''}</span>
            <span className="truncate text-right">{ledger.hasBalance ? columnName(ledger, 'balance') : ''}</span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto" role="table" aria-label="Ledger lines">
            {ledger.rows.map((row, i) => {
              const v = result.values[i];
              const state = (col: LedgerCol) => {
                const id = row.ids[col];
                const e = id ? edits.get(id) : undefined;
                if (focus?.row === i && focus.col === col) return 'bg-brand-100 ring-1 ring-brand-500';
                return e?.input !== undefined ? 'bg-amber-100 text-amber-900' : e ? 'bg-emerald-50 text-emerald-800' : '';
              };
              const total = row.kind === 'total';
              const editable = (col: LedgerCol) => row.kind === 'entry' && !!row.ids[col] && col !== 'balance';
              const cellBtn = (col: LedgerCol, text: string, right = true) =>
                col !== 'date' && !has(col as AmountCol) && !(col === 'balance' && ledger.hasBalance) ? (
                  <span />
                ) : editable(col) ? (
                  <button
                    type="button"
                    onClick={() => openCell(i, col)}
                    className={`truncate rounded px-0.5 hover:bg-brand-50 hover:ring-1 hover:ring-brand-300 ${right ? 'text-right' : 'text-left'} ${state(col)}`}
                  >
                    {text || ' '}
                  </button>
                ) : (
                  <span className={`truncate px-0.5 ${right ? 'text-right' : ''} ${state(col)}`}>{text}</span>
                );
              return (
                <div
                  key={i}
                  role="row"
                  className={`grid grid-cols-[30px_76px_1fr_1fr_1fr] items-center gap-x-1 border-b border-slate-100 px-2 py-0.5 text-[11px] tabular-nums ${
                    total ? 'bg-slate-50 font-semibold text-slate-900' : 'text-slate-700'
                  } ${ledger.mismatches.includes(i) ? 'bg-amber-50' : ''}`}
                >
                  <span className="text-[10px] text-slate-400">{total ? 'Σ' : i + 1}</span>
                  {cellBtn('date', total ? 'Total' : v.date, false)}
                  {cellBtn('debit', money(v.debit, 'debit', false))}
                  {cellBtn('credit', money(v.credit, 'credit', false))}
                  {cellBtn('balance', v.balance === null ? '' : money(v.balance, 'balance', false))}
                </div>
              );
            })}
          </div>
        </>
      )}
    </aside>
  );
}

/** Language the scanned pages are read in, with a button to read them again. */
function ScanLanguage({ lang }: { lang: OcrLanguage }) {
  return (
    <label className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
      Scan language
      <select
        value={lang}
        onChange={(e) => rereadScans(e.target.value as OcrLanguage)}
        className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs text-slate-800"
        aria-label="Language to read scanned pages in"
      >
        {OCR_LANGUAGES.map((l) => (
          <option key={l.id} value={l.id}>
            {l.label}
          </option>
        ))}
      </select>
      <button type="button" onClick={() => rereadScans(lang)} className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-medium hover:bg-slate-50">
        Read again
      </button>
    </label>
  );
}
