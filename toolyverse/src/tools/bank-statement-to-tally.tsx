'use client';

import Link from 'next/link';
import { Fragment, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BANK_FIELDS,
  STARTER_RULES,
  detectLayout,
  findStatement,
  guessBankLedger,
  keywordOf,
  noColumns,
  postingFor,
  readStatement,
  ruleMatcher,
  statementTotals,
  toVouchers,
  withEdits,
  type BankField,
  type BankTxn,
  type Corrected,
  type Kind,
  type Layout,
  type LineEdit,
  type LineField,
  type Posting,
  type Rule,
  type Statement,
} from '@/lib/tally/bank';
import { vouchersXml } from '@/lib/tally/build';
import { round2, showDate } from '@/lib/tally/model';
import { validate } from '@/lib/tally/validate';
import { XLSX_TYPE } from '@/lib/gst/excel';
import { Bench, FileDrop, Notice, Spinner, baseName, download, type ToolProps } from './kit';
import { ImportSteps, IssueList, LedgerMasters, ProfileOptions, ReferencePanel, SectionTitle, SummaryGrid, XML_TYPE, XmlPreview, money, readUpload, useProfile, type Reference } from './tally/shared';
import { useSaved } from './useSaved';

interface Source {
  name: string;
  pdf: boolean;
  /** Tables of a PDF, or sheets of an Excel or CSV file. */
  parts: { name: string; rows: unknown[][] }[];
  /** Words at the top of the file, where the bank's name usually is. */
  heading: string;
}

const KINDS: Kind[] = ['Payment', 'Receipt', 'Contra'];
const COMMON_LEDGERS = ['Suspense A/c', 'Cash', 'Bank Charges', 'Interest Received', 'Salary', 'Rent', 'Staff Welfare', 'Office Expenses', 'Electricity Charges', 'Telephone Charges', 'Conveyance', 'Drawings'];
const cellText = (v: unknown) => (v instanceof Date ? v.toLocaleDateString('en-GB') : String(v ?? '').replace(/\s+/g, ' ').trim());
const colName = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : `${String.fromCharCode(64 + Math.floor(i / 26))}${String.fromCharCode(65 + (i % 26))}`);
const isPdf = (b: Uint8Array) => new TextDecoder('latin1').decode(b.subarray(0, 1024)).includes('%PDF');

type Show = 'all' | 'fallback' | 'breaks' | 'edited' | Kind;
const NO_LINES = new Set<number>();
const NO_PROBLEMS: Corrected['unfinished'] = new Map();
/** An amount as it is shown for correcting: plain figures, blank for none. */
const figures = (n: number) => (n ? n.toFixed(2) : '');
const Was = ({ children }: { children: ReactNode }) => <span className="block text-[0.75rem] font-normal text-ink-3">was {children}</span>;

/**
 * Correcting one line that was misread: its date, narration, amounts and balance, with the balance
 * check for the line worked out again as you type. Only the vouchers change, never the statement.
 */
function LineEditor({
  i,
  st,
  read,
  edit,
  hasBalance,
  problem,
  onChange,
  onDone,
  onUndo,
}: {
  i: number;
  /** The statement with the corrections in. */
  st: Statement;
  /** The line as it was read. */
  read: BankTxn;
  edit: LineEdit | undefined;
  hasBalance: boolean;
  problem: { fields: LineField[]; message: string } | undefined;
  onChange: (patch: LineEdit) => void;
  onDone: () => void;
  onUndo: () => void;
}) {
  const t = st.txns[i];
  const e = edit ?? {};
  const bad = (f: LineField) => !!problem?.fields.includes(f);
  const field = (f: LineField) => `field !min-h-9 py-1 text-sm ${bad(f) ? '!border-bad' : ''}`;
  // A line is money out or money in: an amount typed on one side clears the other.
  const amount = (side: 'out' | 'in', v: string) => {
    const s = v.replace(/[^\d.,]/g, '');
    onChange({ [side]: s, ...(Number(s.replace(/,/g, '')) > 0 ? { [side === 'out' ? 'in' : 'out']: '' } : {}) });
  };
  const before = i ? st.txns[i - 1].balance : st.printed.opening;
  const off = st.breaks.find((b) => b.txn === i);
  const next = st.breaks.find((b) => b.txn === i + 1);
  const prevDate = st.txns[i - 1]?.date;
  const nextDate = st.txns[i + 1]?.date;
  const outOfOrder = e.date !== undefined && !bad('date') && ((prevDate && t.date < prevDate) || (nextDate && t.date > nextDate));
  let check = '';
  if (hasBalance) {
    if (t.balance === null) check = 'This line has no balance, so it cannot be checked.';
    else if (before === null) check = i ? 'The line before has no balance, so this one cannot be checked.' : 'The opening balance is worked out from this first line.';
    else {
      const worked = round2(before - t.out + t.in);
      check = `Balance before ${money(before)} − ${money(t.out)} out + ${money(t.in)} in = ${money(worked)}${off ? `, but the balance is ${money(t.balance)}: ${money(round2(Math.abs(t.balance - worked)))} apart.` : ', the same as the balance.'}`;
    }
  }

  return (
    <form
      className="sticky left-0 max-w-[calc(100vw-4.5rem)] p-3"
      onSubmit={(ev) => {
        ev.preventDefault();
        onDone();
      }}
      onKeyDown={(ev) => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          onDone();
        }
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[10rem_minmax(12rem,1fr)_8rem_8rem_9rem]">
        <label className="block">
          <span className="label mb-1 block">Date</span>
          <input type="date" className={field('date')} aria-invalid={bad('date')} value={e.date ?? read.date} onChange={(ev) => onChange({ date: ev.target.value })} />
        </label>
        <label className="block">
          <span className="label mb-1 block">Narration</span>
          <input className={field('narration')} value={e.narration ?? read.narration} onChange={(ev) => onChange({ narration: ev.target.value })} />
        </label>
        <label className="block">
          <span className="label mb-1 block">Money out</span>
          <input className={field('out')} inputMode="decimal" autoFocus={!!read.out} aria-invalid={bad('out')} value={e.out ?? figures(read.out)} onChange={(ev) => amount('out', ev.target.value)} />
        </label>
        <label className="block">
          <span className="label mb-1 block">Money in</span>
          <input className={field('in')} inputMode="decimal" autoFocus={!read.out} aria-invalid={bad('in')} value={e.in ?? figures(read.in)} onChange={(ev) => amount('in', ev.target.value)} />
        </label>
        {hasBalance && (
          <label className="block">
            <span className="label mb-1 block">Balance</span>
            <input
              className={field('balance')}
              aria-invalid={bad('balance')}
              value={e.balance ?? (read.balance === null ? '' : read.balance.toFixed(2))}
              onChange={(ev) => onChange({ balance: ev.target.value.replace(/[^\d.,-]/g, '') })}
            />
          </label>
        )}
      </div>
      <div className="mt-2 space-y-1 text-[0.86rem]" aria-live="polite">
        {problem ? <p className="text-bad">{problem.message}</p> : check && <p className={off ? 'text-warn' : 'text-ink-2'}>{check}</p>}
        {!problem && next && (
          <p className="text-warn">
            The next line does not follow on from this balance: expected {money(next.expected)}, the balance is {money(next.found)}.
          </p>
        )}
        {outOfOrder && <p className="text-warn">This date is out of order with the lines around it. Check the day, month and year.</p>}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="submit" className="btn !min-h-9 text-sm">
          Done
        </button>
        {edit && (
          <button type="button" className="btn btn-ghost !min-h-9 text-sm" onClick={onUndo}>
            Back to what was read
          </button>
        )}
        <span className="text-[0.8rem] text-ink-3">The vouchers and the Excel made here use the correction; the bank’s statement is not changed.</span>
      </div>
    </form>
  );
}

export default function BankStatementToTally(props: ToolProps) {
  const ocrAllowed = props.features.ocr !== false;
  const prof = useProfile();
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [locked, setLocked] = useState<'ask' | 'wrong' | null>(null);
  const [src, setSrc] = useState<Source | null>(null);
  const [picks, setPicks] = useState<{ index: number; layout: Layout }[]>([]);
  const [editColumns, setEditColumns] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [bankLedger, setBankLedger] = useState('');
  const [fallback, setFallback] = useState('Suspense A/c');
  const saved = useSaved<Rule[]>('bank-tally-rules', STARTER_RULES, { signedIn: props.signedIn });
  const rules = saved.value;
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const setRules = (next: Rule[]) => {
    saved.setValue(next);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void saved.save(next), 700);
  };
  const [chosen, setChosen] = useState<Record<number, string>>({});
  const [types, setTypes] = useState<Record<Kind, string>>({ Payment: 'Payment', Receipt: 'Receipt', Contra: 'Contra' });
  const [numbered, setNumbered] = useState(false);
  const [prefix, setPrefix] = useState('');
  const [start, setStart] = useState('1');
  const [ref, setRef] = useState<Reference | null>(null);
  const [show, setShow] = useState<Show>('all');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(150);
  // Corrections of misread lines, by line, as typed; and the line being corrected.
  const [edits, setEdits] = useState<Record<number, LineEdit>>({});
  const [editing, setEditing] = useState<number | null>(null);
  const filterBar = useRef<HTMLDivElement>(null);
  /** Choices made for single lines, which no longer fit once the lines are read again. */
  const forgetLines = () => {
    setChosen({});
    setEdits({});
    setEditing(null);
  };

  const open = async (f: File, pw?: string) => {
    setError(null);
    setBusy('Reading the statement…');
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      let s: Source;
      if (isPdf(bytes)) {
        const { openPdf, isPasswordError } = await import('@/lib/pdf/render');
        let doc;
        try {
          doc = await openPdf(bytes, pw);
        } catch (e) {
          if (await isPasswordError(e)) {
            setFile(f);
            setLocked(pw ? 'wrong' : 'ask');
            return;
          }
          throw new Error('This PDF is damaged and cannot be read.');
        }
        setLocked(null);
        try {
          const { extractTables } = await import('@/lib/tables/extract');
          const ex = await extractTables(doc, { ocr: ocrAllowed ? 'auto' : 'never', languages: ['en'], mode: 'auto', join: true }, (stage) => setBusy(stage));
          const page = await doc.getPage(1);
          const content = await page.getTextContent();
          const heading = content.items
            .map((i) => ('str' in i ? i.str : ''))
            .join(' ')
            .slice(0, 4000);
          s = { name: f.name, pdf: true, heading, parts: ex.tables.map((t) => ({ name: t.name, rows: t.rows.map((r) => r.map((c) => (c.hidden ? '' : c.text))) })) };
        } finally {
          void doc.destroy();
        }
        if (!s.parts.length) throw new Error('No table was found in this PDF. If it is a scanned statement, check that the scan is sharp and upright; a statement downloaded from net banking works best.');
      } else {
        const up = await readUpload(f, ['sheet']);
        if (up.kind !== 'sheet') throw new Error('Choose a PDF, Excel or CSV bank statement.');
        s = { name: f.name, pdf: false, heading: up.sheets.flatMap((sh) => sh.rows.slice(0, 15).flat().map(cellText)).join(' ').slice(0, 4000), parts: up.sheets.map((sh) => ({ name: sh.name, rows: sh.rows })) };
      }
      const found = findStatement(s.parts.map((p) => p.rows));
      setSrc(s);
      setFile(f);
      setPicks(found.length ? found : [{ index: 0, layout: detectLayout(s.parts[0].rows) ?? { headerRow: 0, columns: noColumns() } }]);
      setEditColumns(!found.length);
      setBankLedger(guessBankLedger(f.name, s.heading));
      forgetLines();
      setShow('all');
      setQ('');
      setLimit(150);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const parts = useMemo(() => (src ? picks.filter((p) => src.parts[p.index]).map((p) => ({ rows: src.parts[p.index].rows, layout: p.layout })) : []), [src, picks]);
  const columnsOk = parts.length > 0 && parts.every(({ layout: { columns: c } }) => c.date >= 0 && (c.withdrawal >= 0 || c.deposit >= 0 || c.amount >= 0));
  const read = useMemo(() => (columnsOk ? readStatement(parts) : null), [parts, columnsOk]);
  // What was read, with the corrections typed over it: everything below works from this.
  const fixed = useMemo(() => (read ? withEdits(read, edits) : null), [read, edits]);
  const st = fixed?.st ?? null;
  const changed = fixed?.changed ?? NO_LINES;
  const unfinished = fixed?.unfinished ?? NO_PROBLEMS;
  const txns = useMemo(() => st?.txns ?? [], [st]);
  const matchers = useMemo(() => rules.map(ruleMatcher), [rules]);
  const postings = useMemo(() => {
    const o = { bankLedger, fallback, rules, chosen, types, numbering: null };
    return txns.map((t, i) => postingFor(t, i, o, matchers));
  }, [txns, bankLedger, fallback, rules, chosen, types, matchers]);
  const vouchers = useMemo(
    () => (bankLedger.trim() ? toVouchers(txns, { bankLedger, fallback, rules, chosen, types, numbering: numbered ? { prefix, start: Math.max(0, Math.floor(Number(start) || 1)) } : null }) : []),
    [txns, bankLedger, fallback, rules, chosen, types, numbered, prefix, start],
  );
  const check = useMemo(() => validate(vouchers, { ...ref?.opts, company: prof.profile.company }), [vouchers, ref, prof.profile.company]);
  // Without numbers Tally numbers Payment, Receipt and Contra itself: one note instead of a warning per voucher.
  const issues = useMemo(() => (numbered ? check.issues : check.issues.filter((i) => !/no voucher number/.test(i.message))), [check, numbered]);
  const valid = vouchers.filter((_, i) => !check.bad.has(i));
  const ledgerList = useMemo(
    () => [...new Set([...(ref?.ledgerNames ?? []), ...rules.map((r) => r.ledger.trim()), fallback.trim(), ...Object.values(chosen).map((v) => v.trim()), ...COMMON_LEDGERS].filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [ref, rules, fallback, chosen],
  );
  // A balance that does not follow is read wrongly on its own line or on the line before.
  const near = useMemo(() => new Set(st?.breaks.flatMap((b) => [b.txn - 1, b.txn]) ?? []), [st]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const wanted = (i: number, p: Posting) => show === 'all' || (show === 'fallback' ? p.by === 'fallback' : show === 'breaks' ? near.has(i) : show === 'edited' ? i in edits : p.kind === show);
    // The line being corrected stays in view even when the correction takes it out of the filter.
    return txns
      .map((t, i) => ({ t, i, p: postings[i] }))
      .filter(({ t, i, p }) => i === editing || (wanted(i, p) && (!s || `${t.narration} ${t.reference} ${p.ledger} ${showDate(t.date)}`.toLowerCase().includes(s))));
  }, [txns, postings, show, q, near, edits, editing]);

  if (!src)
    return (
      <>
        <FileDrop
          accept=".pdf,.xlsx,.xls,.csv,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
          onFiles={(f) => (setPassword(''), void open(f[0]))}
          props={props}
          label="Choose a bank statement"
          hint="PDF, Excel or CSV from net banking"
        />
        {locked && file && (
          <form
            className="mt-3 border border-rule bg-card p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void open(file, password);
            }}
          >
            <p className="text-[0.92rem]">
              {locked === 'wrong'
                ? 'That password does not open the PDF. Try again.'
                : `${file.name} is protected with a password. Banks usually build it from your customer ID, date of birth or mobile number; the email or page the statement came from says how.`}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input type="password" className="field max-w-xs" autoComplete="off" aria-label="PDF password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="submit" className="btn" disabled={!password || !!busy}>
                Open
              </button>
            </div>
            <p className="mt-1 text-[0.8rem] text-ink-3">The password only opens the file in your browser; it is not sent anywhere.</p>
          </form>
        )}
        {busy && <Spinner text={busy} />}
        {error && <Notice tone="bad">{error}</Notice>}
      </>
    );

  const first = picks[0];
  const firstRows = src.parts[first?.index ?? 0]?.rows ?? [];
  const layout = first?.layout ?? { headerRow: 0, columns: noColumns() };
  const header = (firstRows[layout.headerRow] ?? []) as unknown[];
  const width = Math.max(header.length, ...firstRows.slice(layout.headerRow, layout.headerRow + 20).map((r) => r.length));
  const setLayout = (next: Layout) => {
    setPicks(picks.map((p) => ({ ...p, layout: next })));
    forgetLines();
  };
  const sums = statementTotals(txns);
  // A corrected date can fall outside the first and last lines.
  let from = txns[0]?.date ?? '';
  let to = from;
  for (const t of txns) {
    if (t.date < from) from = t.date;
    if (t.date > to) to = t.date;
  }
  const hasBalance = layout.columns.balance >= 0;
  const counts = { fallback: postings.filter((p) => p.by === 'fallback').length, Payment: 0, Receipt: 0, Contra: 0 };
  for (const p of postings) counts[p.kind]++;
  const breaks = st?.breaks ?? [];
  const breakAt = new Map(breaks.map((b) => [b.txn, b]));
  const editCount = Object.keys(edits).length;
  const name = baseName(src.name);

  const showLines = (k: Show) => {
    setShow(k);
    setLimit(150);
    filterBar.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const setEdit = (i: number, patch: LineEdit) => setEdits((e) => ({ ...e, [i]: { ...e[i], ...patch } }));
  const dropEdit = (i: number) =>
    setEdits((e) => {
      const n = { ...e };
      delete n[i];
      return n;
    });
  /** Closes the correction; a line typed back to what was read is no correction. */
  const close = (refocus = false) => {
    if (editing === null) return;
    if (!changed.has(editing) && !unfinished.has(editing)) dropEdit(editing);
    if (refocus) document.getElementById(`bank-line-${editing}`)?.focus();
    setEditing(null);
  };
  const undo = (i: number) => {
    dropEdit(i);
    document.getElementById(`bank-line-${i}`)?.focus();
    setEditing(null);
  };

  const makeRule = (i: number) => {
    const t = txns[i];
    const ledger = chosen[i]?.trim();
    const word = keywordOf(t.narration).toUpperCase();
    if (!ledger || !word) return;
    const rule: Rule = { words: word, ledger, side: t.out ? 'out' : 'in' };
    setRules([rule, ...rules]);
    // Lines the new rule covers with the same ledger no longer need their own choice.
    const re = ruleMatcher(rule)!;
    setChosen((c) => Object.fromEntries(Object.entries(c).filter(([k, v]) => !(v.trim() === ledger && re.test(txns[Number(k)]?.narration ?? '') && (txns[Number(k)]?.out ? 'out' : 'in') === rule.side))));
  };
  const setRule = (k: number, patch: Partial<Rule>) => setRules(rules.map((r, j) => (j === k ? { ...r, ...patch } : r)));

  return (
    <Bench>
      <datalist id="bank-ledgers">
        {ledgerList.map((l) => (
          <option key={l} value={l} />
        ))}
      </datalist>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="label">
          {src.name} · {txns.length} transaction{txns.length === 1 ? '' : 's'}
        </p>
        <button type="button" className="btn btn-ghost !min-h-9 text-sm" onClick={() => (setSrc(null), setFile(null), setLocked(null))}>
          Another statement
        </button>
      </div>

      <SectionTitle n={1}>Statement</SectionTitle>
      {st && txns.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 border-l border-t border-rule sm:grid-cols-3 lg:grid-cols-6">
          {(
            [
              ['From', showDate(from)],
              ['To', showDate(to)],
              ['Money out', money(sums.out)],
              ['Money in', money(sums.in)],
              ['Opening balance', st.opening === null ? '—' : money(st.opening)],
              ['Closing balance', st.closing === null ? '—' : money(st.closing)],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="border-b border-r border-rule px-3 py-2">
              <dt className="label">{k}</dt>
              <dd className="font-mono text-[1.02rem] tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {st && txns.length > 0 && hasBalance && !breaks.length && (
        <Notice tone="ok">
          {changed.size
            ? `With your correction${changed.size === 1 ? '' : 's'} to ${changed.size} line${changed.size === 1 ? '' : 's'}, every balance follows from the line before it.`
            : 'Every balance follows from the line before it, so the amounts were read correctly.'}
        </Notice>
      )}
      {breaks.length > 0 && (
        <Notice tone="warn">
          {breaks.length} balance{breaks.length === 1 ? ' does' : 's do'} not follow from the line before. Compare these lines with the statement: an amount or a balance may have been misread, or lines may be missing.{' '}
          {breaks
            .slice(0, 4)
            .map((b) => `${showDate(txns[b.txn].date)} (${txns[b.txn].narration.slice(0, 30)}…): expected ${money(b.expected)}, the balance is ${money(b.found)}`)
            .join('; ')}
          {breaks.length > 4 ? '; …' : '.'} Correct a misread figure with Edit on its line; the check runs again as you type.{' '}
          <button type="button" className="font-medium underline" onClick={() => showLines('breaks')}>
            Show these lines
          </button>
        </Notice>
      )}
      {st && txns.length > 0 && !hasBalance && <Notice tone="info">This statement has no balance column, so the amounts cannot be cross-checked. Compare the money in and out above with the statement’s totals.</Notice>}
      {st?.reversed && <Notice tone="info">The statement lists the newest transaction first; the vouchers are made oldest first.</Notice>}
      {st?.problems.slice(0, 5).map((p, k) => (
        <Notice key={k} tone="warn">
          {src.pdf ? '' : `Row ${p.row}: `}
          {p.message}
        </Notice>
      ))}
      {columnsOk && st && !txns.length && <Notice tone="warn">No transactions were found under these headings. Check which column is which below.</Notice>}
      {!columnsOk && <Notice tone="warn">Choose at least the Date column and the Withdrawal and Deposit columns (or one Amount column).</Notice>}
      <button type="button" className="mt-3 text-sm underline" onClick={() => setEditColumns(!editColumns)}>
        {editColumns ? 'Hide the columns' : 'Check or change which column is which'}
      </button>
      {editColumns && (
        <div className="mt-3 border border-rule p-3">
          <div className="grid gap-3 sm:grid-cols-3">
            {src.parts.length > 1 && (
              <label className="block sm:col-span-2">
                <span className="label mb-1 block">{src.pdf ? 'Table' : 'Worksheet'}</span>
                <select
                  className="field"
                  value={first?.index ?? 0}
                  onChange={(e) => {
                    const index = Number(e.target.value);
                    setPicks([{ index, layout: detectLayout(src.parts[index].rows) ?? { headerRow: 0, columns: noColumns() } }]);
                    forgetLines();
                  }}
                >
                  {src.parts.map((p, i) => (
                    <option key={i} value={i}>
                      {p.name} ({p.rows.length} rows)
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block">
              <span className="label mb-1 block">Headings are on row</span>
              <input type="number" min={1} max={Math.max(1, firstRows.length)} className="field" value={layout.headerRow + 1} onChange={(e) => setLayout({ ...layout, headerRow: Math.max(0, Number(e.target.value) - 1) })} />
            </label>
          </div>
          <div className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
            {BANK_FIELDS.map((f) => (
              <label key={f.key} className="grid grid-cols-[8.5rem_1fr] items-center gap-2 text-sm">
                <span>{f.label}</span>
                <select className="field !min-h-9 py-1 text-sm" value={layout.columns[f.key]} onChange={(e) => setLayout({ ...layout, columns: { ...layout.columns, [f.key as BankField]: Number(e.target.value) } })}>
                  <option value={-1}>— not in this file —</option>
                  {Array.from({ length: width }, (_, i) => (
                    <option key={i} value={i}>
                      {colName(i)}: {cellText(header[i]).slice(0, 30) || '(blank)'}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <p className="mt-2 text-[0.8rem] text-ink-3">Withdrawal and Deposit columns, or one Amount column with a Dr/Cr column (without it, minus amounts are withdrawals). The balance is used to check every amount.</p>
          <div className="mt-3 overflow-x-auto border border-rule">
            <table className="w-full border-collapse text-[0.8rem]">
              <tbody>
                {firstRows.slice(layout.headerRow, layout.headerRow + 5).map((r, k) => (
                  <tr key={k} className={k ? 'border-t border-rule' : 'bg-paper-2 font-semibold'}>
                    {Array.from({ length: width }, (_, i) => (
                      <td key={i} className="max-w-[14rem] truncate whitespace-nowrap px-2 py-1">
                        {cellText(r[i])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {txns.length > 0 && (
        <>
          <SectionTitle n={2}>Ledgers</SectionTitle>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label mb-1 block">Bank ledger in Tally</span>
              <input className="field" list="bank-ledgers" value={bankLedger} onChange={(e) => setBankLedger(e.target.value)} />
            </label>
            <label className="block">
              <span className="label mb-1 block">When no rule matches</span>
              <input className="field" list="bank-ledgers" value={fallback} onChange={(e) => setFallback(e.target.value)} />
            </label>
          </div>
          {!bankLedger.trim() && <Notice tone="warn">Type the bank ledger’s name exactly as it is in Tally.</Notice>}
          <ReferencePanel value={ref} onChange={setRef} />

          <p className="mt-4 font-semibold">Rules</p>
          <p className="text-sm text-ink-2">The first rule whose words appear in the narration picks the ledger; the rest go to “{fallback.trim() || 'the ledger above'}”. Rules are kept in this browser{props.signedIn ? ' and on your account' : ''} for next month’s statement.</p>
          <div className="mt-2 overflow-x-auto">
            <div className="min-w-[580px] border border-rule">
              <div className="grid grid-cols-[1fr_8.5rem_13rem_2.25rem] gap-2 bg-paper-2 px-2 py-1.5 text-[0.8rem] font-semibold">
                <span>Narration has any of these words</span>
                <span>For</span>
                <span>Ledger</span>
                <span />
              </div>
              {rules.map((r, k) => (
                <div key={k} className="grid grid-cols-[1fr_8.5rem_13rem_2.25rem] items-center gap-2 border-t border-rule px-2 py-1">
                  <input className="field !min-h-9 py-1 text-sm" value={r.words} placeholder="SWIGGY, ZOMATO" aria-label={`Rule ${k + 1}: words`} onChange={(e) => setRule(k, { words: e.target.value })} />
                  <select className="field !min-h-9 py-1 text-sm" value={r.side} aria-label={`Rule ${k + 1}: which transactions`} onChange={(e) => setRule(k, { side: e.target.value as Rule['side'] })}>
                    <option value="any">In and out</option>
                    <option value="out">Money out</option>
                    <option value="in">Money in</option>
                  </select>
                  <input className="field !min-h-9 py-1 text-sm" list="bank-ledgers" value={r.ledger} placeholder="Ledger" aria-label={`Rule ${k + 1}: ledger`} onChange={(e) => setRule(k, { ledger: e.target.value })} />
                  <button type="button" className="h-9 text-lg leading-none text-ink-3 hover:text-ink" aria-label={`Remove rule ${k + 1}`} onClick={() => setRules(rules.filter((_, j) => j !== k))}>
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <button type="button" className="underline" onClick={() => setRules([...rules, { words: '', ledger: '', side: 'any' }])}>
              Add a rule
            </button>
            <button type="button" className="underline" onClick={() => setRules(STARTER_RULES)}>
              Back to the starter rules
            </button>
          </div>

          <div ref={filterBar} className="mt-5 flex scroll-mt-20 flex-wrap items-center gap-2 text-sm">
            {(
              [
                ['all', `All (${txns.length})`],
                ['fallback', `No rule matched (${counts.fallback})`],
                ...KINDS.map((k) => [k, `${k} (${counts[k]})`]),
                ...(breaks.length || show === 'breaks' ? [['breaks', `Balance does not follow (${breaks.length})`]] : []),
                ...(editCount || show === 'edited' ? [['edited', `Corrected (${editCount})`]] : []),
              ] as [Show, string][]
            ).map(([k, label]) => (
              <button key={k} type="button" className={`border px-2.5 py-1 ${show === k ? 'border-ink bg-ink text-paper' : 'border-rule'}`} onClick={() => (setShow(k), setLimit(150))}>
                {label}
              </button>
            ))}
            <input className="field !min-h-9 max-w-[14rem] py-1 text-sm" placeholder="Search narration or ledger…" aria-label="Search transactions" value={q} onChange={(e) => (setQ(e.target.value), setLimit(150))} />
          </div>
          <div className="mt-2 max-h-[34rem] overflow-auto border border-rule">
            <table className={`w-full border-collapse text-[0.86rem] ${hasBalance ? 'min-w-[920px]' : 'min-w-[820px]'}`}>
              <thead className="sticky top-0 z-[1] bg-paper-2 text-left">
                <tr>
                  <th className="px-2 py-1.5">Date</th>
                  <th className="px-2">Narration</th>
                  <th className="px-2 text-right">Out</th>
                  <th className="px-2 text-right">In</th>
                  {hasBalance && <th className="px-2 text-right">Balance</th>}
                  <th className="px-2">Ledger</th>
                  <th className="px-2">Voucher</th>
                  <th className="px-2">
                    <span className="sr-only">Correct the line</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.slice(0, limit).map(({ t, i, p }) => {
                  const r = read!.txns[i];
                  const off = breakAt.get(i);
                  return (
                    <Fragment key={i}>
                      <tr className={`border-t border-rule align-top ${off ? 'bg-[color-mix(in_srgb,var(--warn)_12%,transparent)]' : ''}`}>
                        <td className="whitespace-nowrap px-2 py-1.5 font-mono">
                          {showDate(t.date)}
                          {t.date !== r.date && <Was>{showDate(r.date)}</Was>}
                        </td>
                        <td className="max-w-[22rem] px-2 py-1.5">
                          <span className="line-clamp-2 break-words" title={t.narration === r.narration ? t.narration : `Read as: ${r.narration}`}>
                            {t.narration || '—'}
                          </span>
                          {t.reference && <span className="block text-[0.78rem] text-ink-3">Ref {t.reference}</span>}
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                          {t.out ? money(t.out) : ''}
                          {t.out !== r.out && r.out > 0 && <Was>{money(r.out)}</Was>}
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                          {t.in ? money(t.in) : ''}
                          {t.in !== r.in && r.in > 0 && <Was>{money(r.in)}</Was>}
                        </td>
                        {hasBalance && (
                          <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                            {t.balance === null ? '' : money(t.balance)}
                            {t.balance !== r.balance && <Was>{r.balance === null ? 'blank' : money(r.balance)}</Was>}
                            {off && <span className="block text-[0.75rem] font-normal text-ink-2">expected {money(off.expected)}</span>}
                          </td>
                        )}
                        <td className="px-2 py-1">
                          <div className="flex items-center gap-1.5">
                            <input
                              className="field !min-h-8 w-48 py-0.5 text-sm"
                              list="bank-ledgers"
                              value={chosen[i] ?? ''}
                              placeholder={p.ledger}
                              aria-label={`Ledger for ${showDate(t.date)} ${t.narration}`}
                              onChange={(e) =>
                                setChosen((c) => {
                                  const n = { ...c };
                                  if (e.target.value) n[i] = e.target.value;
                                  else delete n[i];
                                  return n;
                                })
                              }
                            />
                            {chosen[i]?.trim() && keywordOf(t.narration) && (
                              <button type="button" className="whitespace-nowrap text-[0.78rem] underline" title={`Use ${chosen[i].trim()} for every line with "${keywordOf(t.narration).toUpperCase()}"`} onClick={() => makeRule(i)}>
                                Make a rule
                              </button>
                            )}
                          </div>
                          <span className="text-[0.75rem] text-ink-3">{p.by === 'rule' ? `rule ${p.rule! + 1}` : p.by === 'fallback' ? 'no rule matched' : 'chosen for this line'}</span>
                        </td>
                        <td className="px-2 py-1.5">{types[p.kind].trim() || p.kind}</td>
                        <td className="whitespace-nowrap px-2 py-1.5 text-right">
                          <button
                            id={`bank-line-${i}`}
                            type="button"
                            className={`text-[0.8rem] underline ${editing === i ? 'font-semibold' : ''}`}
                            aria-expanded={editing === i}
                            aria-label={`${editing === i ? 'Close' : 'Edit'} the line of ${showDate(t.date)}, ${t.narration}`}
                            onClick={() => {
                              if (editing === i) return close();
                              close();
                              setEditing(i);
                            }}
                          >
                            {editing === i ? 'Close' : 'Edit'}
                          </button>
                          {unfinished.has(i) ? <span className="block text-[0.75rem] text-bad">unfinished</span> : changed.has(i) && <span className="block text-[0.75rem] text-ink-3">corrected</span>}
                        </td>
                      </tr>
                      {editing === i && (
                        <tr className="bg-paper-2">
                          <td colSpan={hasBalance ? 8 : 7} className="p-0">
                            <LineEditor
                              i={i}
                              st={st!}
                              read={r}
                              edit={edits[i]}
                              hasBalance={hasBalance}
                              problem={unfinished.get(i)}
                              onChange={(patch) => setEdit(i, patch)}
                              onDone={() => close(true)}
                              onUndo={() => undo(i)}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          {shown.length > limit && (
            <button type="button" className="mt-2 text-sm underline" onClick={() => setLimit((n) => n + 300)}>
              Show more ({shown.length - limit} left)
            </button>
          )}
          <p className="mt-2 text-[0.8rem] text-ink-3">
            Type a ledger to change one line; “Make a rule” uses it for every line with the same word. Money to or from Cash or another bank ledger becomes a Contra voucher. Edit corrects a date, narration, amount or balance that was misread: the vouchers use the correction, and the bank’s statement is not changed.
          </p>

          <SectionTitle n={3}>Tally XML</SectionTitle>
          <details className="mt-3 border border-rule px-3 py-2 text-[0.92rem]">
            <summary className="cursor-pointer font-medium">Voucher types and numbers</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {KINDS.map((k) => (
                <label key={k} className="block">
                  <span className="label mb-1 block">{k} vouchers as</span>
                  <input className="field" value={types[k]} onChange={(e) => setTypes({ ...types, [k]: e.target.value })} />
                </label>
              ))}
            </div>
            <label className="mt-3 flex items-center gap-2">
              <input type="checkbox" checked={numbered} onChange={(e) => setNumbered(e.target.checked)} /> Give the vouchers numbers (otherwise Tally numbers them)
            </label>
            {numbered && (
              <div className="mt-2 grid max-w-md grid-cols-2 gap-3">
                <label className="block">
                  <span className="label mb-1 block">Prefix</span>
                  <input className="field" placeholder="HDFC/" value={prefix} onChange={(e) => setPrefix(e.target.value)} />
                </label>
                <label className="block">
                  <span className="label mb-1 block">First number</span>
                  <input className="field" inputMode="numeric" value={start} onChange={(e) => setStart(e.target.value.replace(/[^\d]/g, ''))} />
                </label>
              </div>
            )}
          </details>
          <div className="mt-3">
            <SummaryGrid s={check.summary} />
          </div>
          <IssueList issues={issues} vouchers={vouchers} atLabel={src.pdf ? 'Line' : 'Row'} />
          {!numbered && vouchers.length > 0 && <Notice tone="info">The vouchers have no numbers, so Tally gives each the next number of its voucher type, as it does when you enter them by hand.</Notice>}
          <div className="mt-4">
            <ProfileOptions p={prof} />
          </div>
          {unfinished.size > 0 && (
            <Notice tone="warn">
              {unfinished.size === 1 ? 'A corrected line has' : `${unfinished.size} corrected lines have`} a figure that cannot be used yet (
              {[...unfinished.keys()]
                .slice(0, 4)
                .map((i) => showDate(txns[i].date))
                .join(', ')}
              {unfinished.size > 4 ? ', …' : ''}). Finish or undo the correction before downloading.{' '}
              <button type="button" className="font-medium underline" onClick={() => showLines('edited')}>
                Show the corrected lines
              </button>
            </Notice>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn" disabled={!valid.length || unfinished.size > 0} onClick={() => download(new TextEncoder().encode(vouchersXml(valid, prof.profile)), `${name}-tally.xml`, XML_TYPE)}>
              Download Tally XML ({valid.length} voucher{valid.length === 1 ? '' : 's'})
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={!vouchers.length || unfinished.size > 0}
              onClick={async () => {
                const { vouchersWorkbook } = await import('@/lib/tally/sheet');
                download(await vouchersWorkbook(vouchers, { issues, bad: check.bad }), `${name}-vouchers.xlsx`, XLSX_TYPE);
              }}
            >
              Excel of the vouchers
            </button>
          </div>
          {check.bad.size > 0 && (
            <Notice tone="warn">
              {check.bad.size} voucher{check.bad.size === 1 ? '' : 's'} with errors {check.bad.size === 1 ? 'is' : 'are'} left out of the XML. Fix the ledger names above, or download the Excel, correct it and convert it with the{' '}
              <Link className="underline" href="/excel-to-tally-xml-converter">
                Excel to Tally XML Converter
              </Link>
              .
            </Notice>
          )}
          {valid.length > 0 && <XmlPreview xml={vouchersXml(valid.slice(0, 10), prof.profile)} />}
          <LedgerMasters vouchers={valid} known={ref?.opts.ledgers} company={prof.profile.company} />
          <ImportSteps />
        </>
      )}
    </Bench>
  );
}
