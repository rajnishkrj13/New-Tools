import { useEffect, useMemo, useRef, useState } from 'react';
import type { PageInfo } from '../types/pdf';
import type { CellEditObject } from '../types/objects';
import { cellArea, parseAmount, type LedgerCol, type LedgerRow } from '../engines/Ledger';
import { getState, useEditorStore } from '../store/documentStore';
import { setLedgerCell, useLedgerStore } from '../store/ledgerActions';

/** Columns the user can type into, in Tab order. */
const EDITABLE: LedgerCol[] = ['date', 'debit', 'credit'];

interface Box {
  row: number;
  col: LedgerCol;
  x: number;
  y: number;
  width: number;
  height: number;
  editable: boolean;
}


/** What a cell shows now: the user's value, a worked-out value or the PDF's own text. */
function shownText(row: LedgerRow, col: LedgerCol, edits: Map<string, CellEditObject>): string {
  const id = row.ids[col];
  const e = id ? edits.get(id) : undefined;
  if (e) return e.input ?? e.text;
  return row.cells[col]?.text ?? '';
}

/**
 * The Ledger tool over one page: every date, debit and credit cell can be clicked and
 * typed into; cells the user changed and cells worked out again are marked.
 */
export function LedgerLayer({ page }: { page: PageInfo }) {
  const ledger = useLedgerStore((s) => s.ledger);
  const focus = useLedgerStore((s) => s.focus);
  const zoom = useEditorStore((s) => s.zoom);
  const objects = useEditorStore((s) => s.objects);
  const edits = useMemo(() => {
    const m = new Map<string, CellEditObject>();
    for (const o of objects) if (o.type === 'celledit') m.set(o.cell, o);
    return m;
  }, [objects]);

  const boxes = useMemo(() => {
    const out: Box[] = [];
    if (!ledger) return out;
    for (const row of ledger.rows) {
      for (const col of ['date', 'debit', 'credit', 'balance'] as LedgerCol[]) {
        if (!row.ids[col]) continue;
        const onPage = (col === 'balance' ? row.balancePage ?? row.mainPage : row.mainPage) === page.index;
        if (!onPage) continue;
        const b = cellArea(ledger, row, col);
        if (!b) continue;
        const editable = row.kind === 'entry' ? EDITABLE.includes(col) : row.kind === 'opening' && col === 'balance';
        out.push({ ...b, row: row.index, col, editable });
      }
    }
    return out;
  }, [ledger, page.index]);

  if (!ledger) return null;
  const px = (v: number) => v * zoom;
  return (
    <div className="absolute inset-0 z-10" aria-label={`Ledger cells of page ${page.index + 1}`}>
      {boxes.map((b) => {
        const id = ledger.rows[b.row].ids[b.col]!;
        const e = edits.get(id);
        const typed = e?.input !== undefined;
        const isFocus = focus?.row === b.row && focus.col === b.col;
        if (isFocus) return <CellInput key={id} box={b} row={ledger.rows[b.row]} edits={edits} zoom={zoom} />;
        const mark = typed ? 'bg-amber-200/40 ring-1 ring-amber-500' : e ? 'bg-emerald-200/35' : '';
        if (!b.editable) {
          return mark ? (
            <div
              key={id}
              className={`pointer-events-none absolute rounded-sm ${mark}`}
              style={{ left: px(b.x), top: px(b.y), width: px(b.width), height: px(b.height) }}
            />
          ) : null;
        }
        return (
          <button
            key={id}
            type="button"
            title={`Change this ${b.col === 'date' ? 'date' : b.col === 'balance' ? 'opening balance' : `${b.col} amount`}`}
            onClick={() => useLedgerStore.setState({ focus: { row: b.row, col: b.col } })}
            className={`absolute rounded-sm outline-none hover:bg-brand-500/10 hover:ring-1 hover:ring-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500 ${mark}`}
            style={{ left: px(b.x), top: px(b.y), width: px(b.width), height: px(b.height) }}
          />
        );
      })}
    </div>
  );
}

/** Next cell for Enter (down the column) or Tab (across, then the next line). */
function nextCell(row: number, col: LedgerCol, how: 'down' | 'up' | 'next' | 'prev'): { row: number; col: LedgerCol } | null {
  const l = useLedgerStore.getState().ledger;
  if (!l) return null;
  const editable = (r: number, c: LedgerCol) => {
    const x = l.rows[r];
    return !!x && !!x.ids[c] && (x.kind === 'entry' ? EDITABLE.includes(c) : x.kind === 'opening' && c === 'balance');
  };
  if (how === 'down' || how === 'up') {
    for (let r = row + (how === 'down' ? 1 : -1); r >= 0 && r < l.rows.length; r += how === 'down' ? 1 : -1) if (editable(r, col)) return { row: r, col };
    return null;
  }
  const cols = EDITABLE;
  let r = row;
  let k = cols.indexOf(col);
  for (let n = 0; n < cols.length * 3; n++) {
    k += how === 'next' ? 1 : -1;
    if (k >= cols.length) [k, r] = [0, r + 1];
    if (k < 0) [k, r] = [cols.length - 1, r - 1];
    if (r < 0 || r >= l.rows.length) return null;
    if (editable(r, cols[k])) return { row: r, col: cols[k] };
  }
  return null;
}

function CellInput({ box, row, edits, zoom }: { box: Box; row: LedgerRow; edits: Map<string, CellEditObject>; zoom: number }) {
  const start = shownText(row, box.col, edits);
  const [value, setValue] = useState(box.col === 'date' ? start : parseAmount(start) === 'dash' ? '' : start);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  const finish = (move: 'down' | 'up' | 'next' | 'prev' | null) => {
    if (done.current) return;
    const problem = value === start ? null : setLedgerCell(row.index, box.col, value);
    if (problem) {
      setError(problem);
      return;
    }
    done.current = true;
    const next = move ? nextCell(row.index, box.col, move) : null;
    useLedgerStore.setState({ focus: next });
    if (next) {
      const l = useLedgerStore.getState().ledger!;
      const target = l.rows[next.row];
      const page = next.col === 'balance' ? target.balancePage ?? target.mainPage : target.mainPage;
      if (page !== getState().currentPage) getState().goToPage(page);
    }
  };

  const align = box.col === 'date' ? 'left' : 'right';
  const width = Math.max(box.width * zoom + 8, 96);
  const left = align === 'right' ? (box.x + box.width) * zoom + 4 - width : box.x * zoom - 4;
  return (
    <>
    <input
      ref={ref}
      value={value}
      aria-label={`${box.col} of line ${row.index + 1}`}
      title={error ?? 'Enter: save and go down · Tab: next cell · Esc: cancel'}
      onChange={(e) => {
        setValue(e.target.value);
        setError(null);
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') {
          e.preventDefault();
          finish(e.shiftKey ? 'up' : 'down');
        } else if (e.key === 'Tab') {
          e.preventDefault();
          finish(e.shiftKey ? 'prev' : 'next');
        } else if (e.key === 'Escape') {
          e.preventDefault();
          done.current = true;
          useLedgerStore.setState({ focus: null });
        }
      }}
      onBlur={() => finish(null)}
      className={`absolute z-20 rounded-sm border bg-white px-1 font-sans tabular-nums text-slate-900 shadow-float outline-none ${
        error ? 'border-red-500 ring-2 ring-red-300' : 'border-brand-500 ring-2 ring-brand-500/30'
      }`}
      style={{
        left,
        top: box.y * zoom - 3,
        width,
        height: box.height * zoom + 6,
        fontSize: Math.max(12, box.height * zoom * 0.6),
        textAlign: align,
      }}
    />
    {error && (
      <div
        role="alert"
        className="absolute z-20 whitespace-nowrap rounded bg-red-600 px-2 py-1 text-xs text-white shadow-float"
        style={{ left, top: (box.y + box.height) * zoom + 6 }}
      >
        {error}. Type a number such as 1500 or 1,500.50.
      </div>
    )}
    </>
  );
}
