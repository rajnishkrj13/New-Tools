'use client';

import Link from 'next/link';
import { Fragment, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BANK_FIELDS,
  LINE_SPAN,
  STARTER_RULES,
  detectLayout,
  findStatement,
  guessBankLedger,
  joinStatements,
  keywordOf,
  missingLine,
  noColumns,
  postingFor,
  readStatement,
  ruleMatcher,
  statementTotals,
  toVouchers,
  withEdits,
  type AddedLine,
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
  size: number;
  pdf: boolean;
  /** Tables of a PDF, or sheets of an Excel or CSV file. */
  parts: { name: string; rows: unknown[][] }[];
  /** Words at the top of the file, where the bank's name usually is. */
  heading: string;
}

/** A statement: its file, and which of its tables or sheets hold the transactions, laid out how. */
interface Loaded {
  /** Numbers the statement's lines, from key × LINE_SPAN. */
  key: number;
  src: Source;
  picks: { index: number; layout: Layout }[];
}

const ACCEPT = '.pdf,.xlsx,.xls,.csv,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv';

/** Each statement read with its own columns; `ok` when they are enough to read it. */
function readEach(list: Loaded[]) {
  return list.map((s) => {
    const parts = s.picks.filter((p) => s.src.parts[p.index]).map((p) => ({ rows: s.src.parts[p.index].rows, layout: p.layout }));
    const ok = parts.length > 0 && parts.every(({ layout: { columns: c } }) => c.date >= 0 && (c.withdrawal >= 0 || c.deposit >= 0 || c.amount >= 0));
    return { key: s.key, ok, st: ok ? readStatement(parts) : null };
  });
}
const joinEach = (reads: ReturnType<typeof readEach>) => (reads.length && reads.every((r) => r.ok) ? joinStatements(reads.map((r) => ({ key: r.key, st: r.st! }))) : null);

const KINDS: Kind[] = ['Payment', 'Receipt', 'Contra'];
const COMMON_LEDGERS = ['Suspense A/c', 'Cash', 'Bank Charges', 'Interest Received', 'Salary', 'Rent', 'Staff Welfare', 'Office Expenses', 'Electricity Charges', 'Telephone Charges', 'Conveyance', 'Drawings'];
const cellText = (v: unknown) => (v instanceof Date ? v.toLocaleDateString('en-GB') : String(v ?? '').replace(/\s+/g, ' ').trim());
const colName = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : `${String.fromCharCode(64 + Math.floor(i / 26))}${String.fromCharCode(65 + (i % 26))}`);
const isPdf = (b: Uint8Array) => new TextDecoder('latin1').decode(b.subarray(0, 1024)).includes('%PDF');

type Show = 'all' | 'fallback' | 'breaks' | 'edited' | Kind;
const NO_LINES = new Set<number>();
const NO_IDS: number[] = [];
const NO_PROBLEMS: Corrected['unfinished'] = new Map();
/** An added line with nothing typed but its date is dropped when its editor closes. */
const isBlank = (e: LineEdit | undefined) => !e || ![e.narration, e.out, e.in, e.balance].some((v) => v?.trim());
/** An amount as it is shown for correcting: plain figures, blank for none. */
const figures = (n: number) => (n ? n.toFixed(2) : '');
const Was = ({ children }: { children: ReactNode }) => <span className="block text-[0.75rem] font-normal text-ink-3">was {children}</span>;

/**
 * Correcting one line that was misread: its date, narration, amounts and balance, with the balance
 * check for the line worked out again as you type; or typing in a line the reading missed. Only the
 * vouchers change, never the statement.
 */
function LineEditor({
  i,
  st,
  read,
  edit,
  added,
  hasBalance,
  problem,
  onChange,
  onDone,
  onUndo,
  onAdd,
}: {
  i: number;
  /** The statement with the corrections in. */
  st: Statement;
  /** The line as it was read; for an added line, what it holds before anything is typed. */
  read: BankTxn;
  edit: LineEdit | undefined;
  /** The line was added by hand: nothing was read for it. */
  added: boolean;
  hasBalance: boolean;
  problem: { fields: LineField[]; message: string } | undefined;
  onChange: (patch: LineEdit) => void;
  onDone: () => void;
  onUndo: () => void;
  onAdd: (where: 'before' | 'after') => void;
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
      className="sticky left-0 max-w-[calc(100cqw-1.25rem)] p-3"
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
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-[10rem_minmax(12rem,1fr)_8rem_8rem_9rem]">
        <label className="block">
          <span className="label mb-1 block">Date</span>
          <input type="date" className={field('date')} aria-invalid={bad('date')} value={e.date ?? read.date} onChange={(ev) => onChange({ date: ev.target.value })} />
        </label>
        <label className="block">
          <span className="label mb-1 block">Narration</span>
          <input className={field('narration')} autoFocus={added} value={e.narration ?? read.narration} onChange={(ev) => onChange({ narration: ev.target.value })} />
        </label>
        <label className="block">
          <span className="label mb-1 block">Money out</span>
          <input className={field('out')} inputMode="decimal" autoFocus={!added && !!read.out} aria-invalid={bad('out')} value={e.out ?? figures(read.out)} onChange={(ev) => amount('out', ev.target.value)} />
        </label>
        <label className="block">
          <span className="label mb-1 block">Money in</span>
          <input className={field('in')} inputMode="decimal" autoFocus={!added && !read.out} aria-invalid={bad('in')} value={e.in ?? figures(read.in)} onChange={(ev) => amount('in', ev.target.value)} />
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
        {added ? (
          <button type="button" className="btn btn-ghost !min-h-9 text-sm" onClick={onUndo}>
            Remove this line
          </button>
        ) : (
          edit && (
            <button type="button" className="btn btn-ghost !min-h-9 text-sm" onClick={onUndo}>
              Back to what was read
            </button>
          )
        )}
        <span className="text-[0.86rem]">
          Is a line missing? Add it{' '}
          <button type="button" className="underline" aria-label="Add a missing line before this line" onClick={() => onAdd('before')}>
            before this line
          </button>{' '}
          or{' '}
          <button type="button" className="underline" aria-label="Add a missing line after this line" onClick={() => onAdd('after')}>
            after it
          </button>
          .
        </span>
      </div>
      <p className="mt-2 text-[0.8rem] text-ink-3">
        {added
          ? 'Type the line as it is on the bank’s statement. Where the balances on either side leave a gap, its amount and balance are filled in from the gap: check them against the statement. The vouchers and the Excel include this line; the statement itself is not changed.'
          : 'The vouchers and the Excel made here use the correction; the bank’s statement is not changed.'}
      </p>
    </form>
  );
}

export default function BankStatementToTally(props: ToolProps) {
  const ocrAllowed = props.features.ocr !== false;
  const prof = useProfile();
  // The statements, read as one; a PDF waiting for its password, with the files chosen after it.
  const [statements, setStatements] = useState<Loaded[]>([]);
  const [locked, setLocked] = useState<{ file: File; wrong: boolean; rest: File[] } | null>(null);
  const [password, setPassword] = useState('');
  // Statements of one bank usually share a password: it is tried on the next locked PDF (and kept nowhere else).
  const lastPassword = useRef('');
  const nextKey = useRef(0);
  const moreFiles = useRef<HTMLInputElement>(null);
  // The statement whose columns are shown.
  const [columnsOf, setColumnsOf] = useState<number | null>(null);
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
  // Ledgers chosen for single lines, by line number (see joinStatements; negative when added by hand).
  const [chosen, setChosen] = useState<Record<number, string>>({});
  const [types, setTypes] = useState<Record<Kind, string>>({ Payment: 'Payment', Receipt: 'Receipt', Contra: 'Contra' });
  const [numbered, setNumbered] = useState(false);
  const [prefix, setPrefix] = useState('');
  const [start, setStart] = useState('1');
  const [ref, setRef] = useState<Reference | null>(null);
  const [show, setShow] = useState<Show>('all');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(150);
  // Corrections of misread lines and lines added by hand, by line number, as typed; where each added
  // line goes, newest first; and the line being corrected.
  const [edits, setEdits] = useState<Record<number, LineEdit>>({});
  const [added, setAdded] = useState<AddedLine[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const filterBar = useRef<HTMLDivElement>(null);
  /** Choices made for single lines. */
  const forgetLines = () => {
    setChosen({});
    setEdits({});
    setAdded([]);
    setEditing(null);
  };
  /**
   * Moves what was typed or chosen for lines to other lines: when statements overlap, a line is kept
   * from one of them only, and which one changes as statements come and go.
   */
  const carry = (moves: [number, number][]) => {
    if (!moves.length) return;
    const move = <T,>(rec: Record<number, T>) => {
      const out = { ...rec };
      for (const [from, to] of moves)
        if (from in out) {
          if (!(to in out)) out[to] = out[from];
          delete out[from];
        }
      return out;
    };
    const to = new Map(moves);
    setChosen(move);
    setEdits(move);
    setAdded((list) => list.map((a) => (a.after !== null && to.has(a.after) ? { ...a, after: to.get(a.after)! } : a)));
  };
  /** Choices made for the lines of one statement, which no longer fit once its lines are read again. */
  const forgetStatement = (key: number) => {
    const mine = ([k]: [string, unknown]) => Number(k) >= 0 && Math.floor(Number(k) / LINE_SPAN) === key;
    setChosen((c) => Object.fromEntries(Object.entries(c).filter((e) => !mine(e))));
    setEdits((c) => Object.fromEntries(Object.entries(c).filter((e) => !mine(e))));
    setEditing(null);
  };

  /** One file, read into tables; 'locked' when it is a PDF that the password (if any) does not open. */
  const readFile = async (f: File, pw?: string): Promise<Source | 'locked'> => {
    const bytes = new Uint8Array(await f.arrayBuffer());
    if (!isPdf(bytes)) {
      const up = await readUpload(f, ['sheet']);
      if (up.kind !== 'sheet') throw new Error('Choose a PDF, Excel or CSV bank statement.');
      return { name: f.name, size: f.size, pdf: false, heading: up.sheets.flatMap((sh) => sh.rows.slice(0, 15).flat().map(cellText)).join(' ').slice(0, 4000), parts: up.sheets.map((sh) => ({ name: sh.name, rows: sh.rows })) };
    }
    const { openPdf, isPasswordError } = await import('@/lib/pdf/render');
    let doc;
    try {
      doc = await openPdf(bytes, pw);
    } catch (e) {
      if (await isPasswordError(e)) return 'locked';
      throw new Error('This PDF is damaged and cannot be read.');
    }
    try {
      const { extractTables } = await import('@/lib/tables/extract');
      const ex = await extractTables(doc, { ocr: ocrAllowed ? 'auto' : 'never', languages: ['en'], mode: 'auto', join: true }, (stage) => setBusy(stage));
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const heading = content.items
        .map((i) => ('str' in i ? i.str : ''))
        .join(' ')
        .slice(0, 4000);
      const parts = ex.tables.map((t) => ({ name: t.name, rows: t.rows.map((r) => r.map((c) => (c.hidden ? '' : c.text))) }));
      if (!parts.length) throw new Error('No table was found in this PDF. If it is a scanned statement, check that the scan is sharp and upright; a statement downloaded from net banking works best.');
      return { name: f.name, size: f.size, pdf: true, heading, parts };
    } finally {
      void doc.destroy();
    }
  };

  /**
   * Reads the files one after another and adds them to the statements. A PDF that needs a password
   * stops the reading until it is typed (`pw` is then for the first file) or the file is skipped.
   */
  const addFiles = async (files: File[], pw?: string) => {
    setError(null);
    setLocked(null);
    const errors: string[] = [];
    const loaded: Loaded[] = [];
    const known = (f: File) => [...statements, ...loaded].some((s) => s.src.name === f.name && s.src.size === f.size);
    for (let k = 0; k < files.length; k++) {
      const f = files[k];
      if (known(f)) {
        errors.push(`${f.name} is already open.`);
        continue;
      }
      setBusy(files.length > 1 ? `Reading ${f.name} (${k + 1} of ${files.length})…` : 'Reading the statement…');
      try {
        const typed = k === 0 && pw !== undefined;
        const tried = typed ? pw : lastPassword.current || undefined;
        const src = await readFile(f, tried);
        if (src === 'locked') {
          setPassword('');
          setLocked({ file: f, wrong: typed, rest: files.slice(k + 1) });
          break;
        }
        if (tried) lastPassword.current = tried;
        const found = findStatement(src.parts.map((p) => p.rows));
        const key = nextKey.current++;
        loaded.push({ key, src, picks: found.length ? found : [{ index: 0, layout: detectLayout(src.parts[0].rows) ?? { headerRow: 0, columns: noColumns() } }] });
        if (!found.length) setColumnsOf(key);
      } catch (e) {
        errors.push(files.length > 1 ? `${f.name}: ${(e as Error).message}` : (e as Error).message);
      }
    }
    setBusy('');
    if (errors.length) setError(errors.join(' '));
    if (!loaded.length) return;
    if (!statements.length) {
      setBankLedger(guessBankLedger(loaded[0].src.name, loaded[0].src.heading));
      forgetLines();
      setShow('all');
      setQ('');
      setLimit(150);
    }
    setStatements((list) => [...list, ...loaded]);
    // A line now left out as a repeat of a line in a statement just added takes its choices there.
    carry(joinEach(readEach([...statements, ...loaded]))?.repeatOf ?? []);
  };
  const removeStatement = (key: number) => {
    if (statements.length === 1) return startAgain();
    setStatements((list) => list.filter((s) => s.key !== key));
    // Lines kept from this statement come back from the statement that repeats them, with their choices.
    carry((joinEach(readEach(statements))?.repeatOf ?? []).filter(([, kept]) => Math.floor(kept / LINE_SPAN) === key).map(([gone, kept]) => [kept, gone]));
    forgetStatement(key);
    if (columnsOf === key) setColumnsOf(null);
  };
  const startAgain = () => {
    setStatements([]);
    setLocked(null);
    setColumnsOf(null);
    setError(null);
    forgetLines();
  };

  // Each statement read with its own columns, then all of them as one.
  const reads = useMemo(() => readEach(statements), [statements]);
  const columnsOk = reads.length > 0 && reads.every((r) => r.ok);
  const joined = useMemo(() => joinEach(reads), [reads]);
  const read = joined?.st ?? null;
  // Where each line is in what was read, by line number.
  const readAt = useMemo(() => new Map((joined?.ids ?? []).map((id, i) => [id, i])), [joined]);
  // What was read, with the corrections typed over it: everything below works from this.
  const fixed = useMemo(() => (read && joined ? withEdits(read, edits, added, joined.ids) : null), [read, joined, edits, added]);
  const st = fixed?.st ?? null;
  const ids = fixed?.ids ?? NO_IDS;
  const changed = fixed?.changed ?? NO_LINES;
  const addedLines = fixed?.added ?? NO_LINES;
  const unfinished = fixed?.unfinished ?? NO_PROBLEMS;
  const txns = useMemo(() => st?.txns ?? [], [st]);
  const placeOf = useMemo(() => new Map(ids.map((id, i) => [id, i])), [ids]);
  // The vouchers take the ledgers chosen for single lines by place.
  const chosenAt = useMemo(() => {
    const o: Record<number, string> = {};
    ids.forEach((id, i) => {
      if (chosen[id] !== undefined) o[i] = chosen[id];
    });
    return o;
  }, [ids, chosen]);
  const matchers = useMemo(() => rules.map(ruleMatcher), [rules]);
  const postings = useMemo(() => {
    const o = { bankLedger, fallback, rules, chosen: chosenAt, types, numbering: null };
    return txns.map((t, i) => postingFor(t, i, o, matchers));
  }, [txns, bankLedger, fallback, rules, chosenAt, types, matchers]);
  const vouchers = useMemo(
    () => (bankLedger.trim() ? toVouchers(txns, { bankLedger, fallback, rules, chosen: chosenAt, types, numbering: numbered ? { prefix, start: Math.max(0, Math.floor(Number(start) || 1)) } : null }) : []),
    [txns, bankLedger, fallback, rules, chosenAt, types, numbered, prefix, start],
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
    const wanted = (i: number, p: Posting) => show === 'all' || (show === 'fallback' ? p.by === 'fallback' : show === 'breaks' ? near.has(i) : show === 'edited' ? ids[i] in edits : p.kind === show);
    // The line being corrected stays in view even when the correction takes it out of the filter.
    return txns
      .map((t, i) => ({ t, i, p: postings[i] }))
      .filter(({ t, i, p }) => ids[i] === editing || (wanted(i, p) && (!s || `${t.narration} ${t.reference} ${p.ledger} ${showDate(t.date)}`.toLowerCase().includes(s))));
  }, [txns, ids, postings, show, q, near, edits, editing]);

  const passwordForm = locked && (
    <form
      className="mt-3 border border-rule bg-card p-3"
      onSubmit={(e) => {
        e.preventDefault();
        void addFiles([locked.file, ...locked.rest], password);
      }}
    >
      <p className="text-[0.92rem]">
        {locked.wrong
          ? `That password does not open ${locked.file.name}. Try again.`
          : `${locked.file.name} is protected with a password. Banks usually build it from your customer ID, date of birth or mobile number; the email or page the statement came from says how.`}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input type="password" className="field max-w-xs" autoComplete="off" aria-label={`Password of ${locked.file.name}`} value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" className="btn" disabled={!password || !!busy}>
          Open
        </button>
        {(statements.length > 0 || locked.rest.length > 0) && (
          <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={() => void addFiles(locked.rest)}>
            Skip this file
          </button>
        )}
      </div>
      <p className="mt-1 text-[0.8rem] text-ink-3">The password only opens the file in your browser; it is not sent anywhere.</p>
    </form>
  );

  if (!statements.length)
    return (
      <>
        <FileDrop accept={ACCEPT} multiple onFiles={(f) => void addFiles(f)} props={props} label="Choose bank statements" hint="PDF, Excel or CSV from net banking; choose several months to join them" />
        {passwordForm}
        {busy && <Spinner text={busy} />}
        {error && <Notice tone="bad">{error}</Notice>}
      </>
    );

  // The statement whose columns are shown.
  const panel = statements.find((s) => s.key === columnsOf) ?? null;
  const first = panel?.picks[0];
  const firstRows = (panel && panel.src.parts[first?.index ?? 0]?.rows) || [];
  const layout = first?.layout ?? { headerRow: 0, columns: noColumns() };
  const header = (firstRows[layout.headerRow] ?? []) as unknown[];
  const width = Math.max(header.length, ...firstRows.slice(layout.headerRow, layout.headerRow + 20).map((r) => r.length));
  const setPicksOf = (key: number, picks: Loaded['picks']) => {
    setStatements((list) => list.map((s) => (s.key === key ? { ...s, picks } : s)));
    forgetStatement(key);
  };
  const setLayout = (next: Layout) => panel && setPicksOf(panel.key, panel.picks.map((p) => ({ ...p, layout: next })));
  const nameOf = (key: number | undefined) => statements.find((s) => s.key === key)?.src.name ?? '';
  const several = statements.length > 1;
  // Statements in date order, once they can be read.
  const inOrder = joined ? joined.parts.map((p) => ({ ...p, s: statements.find((s) => s.key === p.key)! })) : statements.map((s) => ({ key: s.key, s, from: '', to: '', lines: 0, firstId: null }));
  // Where each statement after the first begins, to explain a balance that does not follow across a join.
  const joinAt = new Map(inOrder.slice(1).flatMap((p, k) => (p.firstId === null || placeOf.get(p.firstId) === undefined ? [] : [[placeOf.get(p.firstId)!, { name: p.s.src.name, before: inOrder[k].s.src.name }]])));
  const sums = statementTotals(txns);
  // A corrected date can fall outside the first and last lines; an added line may have none yet.
  let from = '';
  let to = '';
  for (const t of txns) {
    if (!t.date) continue;
    if (!from || t.date < from) from = t.date;
    if (t.date > to) to = t.date;
  }
  const balanceIn = statements.map((s) => s.picks.every((p) => p.layout.columns.balance >= 0));
  const hasBalance = balanceIn.some(Boolean);
  const counts = { fallback: postings.filter((p) => p.by === 'fallback').length, Payment: 0, Receipt: 0, Contra: 0 };
  for (const p of postings) counts[p.kind]++;
  const breaks = st?.breaks ?? [];
  const breakAt = new Map(breaks.map((b) => [b.txn, b]));
  const editCount = ids.filter((id) => id in edits).length;
  const name = several && from ? `bank-statements-${from}-to-${to}` : baseName(statements[0].src.name);

  const showLines = (k: Show) => {
    setShow(k);
    setLimit(150);
    filterBar.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  // Corrections, choices and the line being corrected go by line (see `ids`), so adding a line moves none of them.
  const setEdit = (id: number, patch: LineEdit) => setEdits((e) => ({ ...e, [id]: { ...e[id], ...patch } }));
  const dropEdit = (id: number) =>
    setEdits((e) => {
      const n = { ...e };
      delete n[id];
      return n;
    });
  const dropChoice = (id: number) =>
    setChosen((c) => {
      if (!(id in c)) return c;
      const n = { ...c };
      delete n[id];
      return n;
    });
  const removeLine = (id: number) => {
    const i = placeOf.get(id);
    const neighbour = i === undefined ? undefined : (ids[i - 1] ?? ids[i + 1]);
    // Lines added after this one stay where they are.
    setAdded((list) => {
      const gone = list.find((a) => a.id === id);
      return list.filter((a) => a.id !== id).map((a) => (a.after === id ? { ...a, after: gone?.after ?? null } : a));
    });
    dropEdit(id);
    dropChoice(id);
    setEditing(null);
    if (neighbour !== undefined) document.getElementById(`bank-line-${neighbour}`)?.focus();
  };
  /** Closes the correction; a line typed back to what was read is no correction, and an added line left blank goes. */
  const close = (refocus = false) => {
    if (editing === null) return;
    if (editing < 0) {
      if (isBlank(edits[editing])) return removeLine(editing);
    } else {
      const i = placeOf.get(editing);
      if (i === undefined || (!changed.has(i) && !unfinished.has(i))) dropEdit(editing);
    }
    if (refocus) document.getElementById(`bank-line-${editing}`)?.focus();
    setEditing(null);
  };
  const undo = (id: number) => {
    if (id < 0) return removeLine(id);
    dropEdit(id);
    document.getElementById(`bank-line-${id}`)?.focus();
    setEditing(null);
  };
  /** A line the reading missed, to go in before place `at` (at the end when `at` is the number of lines). */
  const addLine = (at: number) => {
    if (!st) return;
    const id = added.reduce((m, a) => Math.min(m, a.id), 0) - 1;
    // After the line now before that place; the newest first, so that it goes straight after it.
    setAdded((list) => [{ id, after: at > 0 ? ids[at - 1] : null }, ...list]);
    setEdits((e) => ({ ...e, [id]: missingLine(st, at) }));
    dropChoice(id);
    close();
    setEditing(id);
    // Added after the last line in view, it would fall just outside it.
    setLimit((n) => n + 1);
  };

  const makeRule = (i: number) => {
    const t = txns[i];
    const ledger = chosen[ids[i]]?.trim();
    const word = keywordOf(t.narration).toUpperCase();
    if (!ledger || !word) return;
    const rule: Rule = { words: word, ledger, side: t.out ? 'out' : 'in' };
    setRules([rule, ...rules]);
    // Lines the new rule covers with the same ledger no longer need their own choice.
    const re = ruleMatcher(rule)!;
    const lineOf = (id: string) => txns[placeOf.get(Number(id)) ?? -1];
    setChosen((c) => Object.fromEntries(Object.entries(c).filter(([k, v]) => !(v.trim() === ledger && re.test(lineOf(k)?.narration ?? '') && (lineOf(k)?.out ? 'out' : 'in') === rule.side))));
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
          {several ? `${statements.length} statements` : statements[0].src.name} · {txns.length} transaction{txns.length === 1 ? '' : 's'}
          {addedLines.size > 0 && ` (${addedLines.size} added by you)`}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-ghost !min-h-9 text-sm" disabled={!!busy} onClick={() => moreFiles.current?.click()}>
            Add a statement
          </button>
          <button type="button" className="btn btn-ghost !min-h-9 text-sm" disabled={!!busy} onClick={startAgain}>
            Start again
          </button>
        </div>
        <input
          ref={moreFiles}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          aria-hidden
          tabIndex={-1}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = '';
            if (files.length) void addFiles(files);
          }}
        />
      </div>
      {several && (
        <ol className="mt-3 divide-y divide-rule border border-rule text-[0.9rem]" aria-label="Statements, in date order">
          {inOrder.map(({ key, s, from: a, to: b, lines }) => (
            <li key={key} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5">
              <span className="min-w-0 break-all font-medium">{s.src.name}</span>
              <span className="text-ink-2">{a ? `${showDate(a)} to ${showDate(b)} · ${lines} line${lines === 1 ? '' : 's'}` : 'columns to check'}</span>
              <span className="ml-auto flex gap-3">
                <button type="button" className="text-sm underline" aria-expanded={columnsOf === key} onClick={() => setColumnsOf(columnsOf === key ? null : key)}>
                  Columns
                </button>
                <button type="button" className="text-sm underline" disabled={!!busy} aria-label={`Remove ${s.src.name}`} onClick={() => removeStatement(key)}>
                  Remove
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}
      {passwordForm}
      {busy && <Spinner text={busy} />}
      {error && <Notice tone="bad">{error}</Notice>}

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
      {joined && joined.repeated > 0 && (
        <Notice tone="info">
          The statements overlap: {joined.repeated} line{joined.repeated === 1 ? ' is' : 's are'} in two of them, with the same date, amount and balance, and {joined.repeated === 1 ? 'is' : 'are'} kept once.
        </Notice>
      )}
      {joined?.overlaps.map((o) => (
        <Notice key={o.key} tone="warn">
          {nameOf(o.key)} starts on {showDate(o.from)}, before {nameOf(o.before)} ends on {showDate(o.to)}, and {o.lines} of its lines from those days {o.lines === 1 ? 'is' : 'are'} not in {nameOf(o.before)}. Check that both are statements of this account: a transaction in both would be entered twice.
        </Notice>
      ))}
      {st && txns.length > 0 && balanceIn.every(Boolean) && !breaks.length && !st.closingGap && (
        <Notice tone="ok">
          {changed.size || addedLines.size
            ? `With ${
                !addedLines.size
                  ? `your correction${changed.size === 1 ? '' : 's'} to ${changed.size} line${changed.size === 1 ? '' : 's'}`
                  : !changed.size
                    ? `the ${addedLines.size === 1 ? 'line' : `${addedLines.size} lines`} you added`
                    : 'your corrections and the lines you added'
              }, every balance follows from the line before it.`
            : 'Every balance follows from the line before it, so the amounts were read correctly.'}
        </Notice>
      )}
      {breaks.length > 0 && (
        <Notice tone="warn">
          {breaks.length} balance{breaks.length === 1 ? ' does' : 's do'} not follow from the line before. Compare these lines with the statement: an amount or a balance may have been misread, or lines may be missing.{' '}
          {breaks
            .slice(0, 4)
            .map((b) => {
              const join = joinAt.get(b.txn);
              const line = `${showDate(txns[b.txn].date)} (${txns[b.txn].narration.slice(0, 30)}…): expected ${money(b.expected)}, the balance is ${money(b.found)}`;
              return join ? `${line}. This is the first line of ${join.name}, which does not follow on from ${join.before}: a statement for the days between may be missing, or the two are statements of different accounts` : line;
            })
            .join('; ')}
          {breaks.length > 4 ? '; …' : '.'} Open Edit on the line to correct a misread figure, or to add a line that was missed: the check runs again as you type.{' '}
          <button type="button" className="font-medium underline" onClick={() => showLines('breaks')}>
            Show these lines
          </button>
        </Notice>
      )}
      {st?.closingGap && (
        <Notice tone="warn">
          The closing balance printed on the statement is {money(st.closingGap.closing)}, but the last line’s balance is {money(st.closingGap.last)}: {money(round2(Math.abs(st.closingGap.closing - st.closingGap.last)))} apart. A line at the end may be missing.{' '}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => {
              addLine(txns.length);
              showLines('edited');
            }}
          >
            Add the missing line
          </button>
        </Notice>
      )}
      {st && txns.length > 0 && !hasBalance && (
        <Notice tone="info">
          {several ? 'These statements have' : 'This statement has'} no balance column, so the amounts cannot be cross-checked. Compare the money in and out above with the statement’s totals.
        </Notice>
      )}
      {st && hasBalance && !balanceIn.every(Boolean) && (
        <Notice tone="info">
          {statements
            .filter((_, k) => !balanceIn[k])
            .map((s) => s.src.name)
            .join(', ')}{' '}
          {balanceIn.filter((b) => !b).length === 1 ? 'has' : 'have'} no balance column, so {balanceIn.filter((b) => !b).length === 1 ? 'its' : 'their'} amounts cannot be cross-checked.
        </Notice>
      )}
      {st?.reversed && <Notice tone="info">{several ? 'A statement lists' : 'The statement lists'} the newest transaction first; the vouchers are made oldest first.</Notice>}
      {st?.problems.slice(0, 5).map((p, k) => {
        const pdf = statements.find((s) => s.key === p.key)?.src.pdf ?? statements[0].src.pdf;
        return (
          <Notice key={k} tone="warn">
            {several ? `${nameOf(p.key)}${pdf ? '' : `, row ${p.row}`}: ` : pdf ? '' : `Row ${p.row}: `}
            {p.message}
          </Notice>
        );
      })}
      {columnsOk && st && !txns.length && <Notice tone="warn">No transactions were found under these headings. Check which column is which below.</Notice>}
      {!columnsOk && (
        <Notice tone="warn">
          {several
            ? `Check the columns of ${reads
                .filter((r) => !r.ok)
                .map((r) => nameOf(r.key))
                .join(', ')}: choose`
            : 'Choose'}{' '}
          at least the Date column and the Withdrawal and Deposit columns (or one Amount column).
        </Notice>
      )}
      {!several && (
        <button type="button" className="mt-3 text-sm underline" aria-expanded={columnsOf !== null} onClick={() => setColumnsOf(columnsOf === null ? statements[0].key : null)}>
          {columnsOf !== null ? 'Hide the columns' : 'Check or change which column is which'}
        </button>
      )}
      {panel && (
        <div className="mt-3 border border-rule p-3">
          {several && <p className="mb-2 font-medium">Columns of {panel.src.name}</p>}
          <div className="grid gap-3 sm:grid-cols-3">
            {panel.src.parts.length > 1 && (
              <label className="block sm:col-span-2">
                <span className="label mb-1 block">{panel.src.pdf ? 'Table' : 'Worksheet'}</span>
                <select
                  className="field"
                  value={first?.index ?? 0}
                  onChange={(e) => {
                    const index = Number(e.target.value);
                    setPicksOf(panel.key, [{ index, layout: detectLayout(panel.src.parts[index].rows) ?? { headerRow: 0, columns: noColumns() } }]);
                  }}
                >
                  {panel.src.parts.map((p, i) => (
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
              <label key={f.key} className="grid grid-cols-[8.5rem_minmax(0,1fr)] items-center gap-2 text-sm">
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
                  <button type="button" className="h-9 text-lg leading-none text-ink-3 hover:text-ink max-lg:h-11 max-lg:min-w-11" aria-label={`Remove rule ${k + 1}`} onClick={() => setRules(rules.filter((_, j) => j !== k))}>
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
                ...(editCount || show === 'edited' ? [['edited', `${addedLines.size ? 'Corrected or added' : 'Corrected'} (${editCount})`]] : []),
              ] as [Show, string][]
            ).map(([k, label]) => (
              <button key={k} type="button" className={`border px-2.5 py-1 max-lg:min-h-11 ${show === k ? 'border-ink bg-ink text-paper' : 'border-rule'}`} onClick={() => (setShow(k), setLimit(150))}>
                {label}
              </button>
            ))}
            <input className="field !min-h-9 max-w-[14rem] py-1 text-sm" placeholder="Search narration or ledger…" aria-label="Search transactions" value={q} onChange={(e) => (setQ(e.target.value), setLimit(150))} />
          </div>
          {/* A container, so that a line's editor can be as wide as the part of the table in view (less a scroll bar). */}
          <div className="@container mt-2 max-h-[34rem] overflow-auto border border-rule">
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
                  const id = ids[i];
                  // What was read for the line; nothing for a line added by hand.
                  const at = readAt.get(id);
                  const r = read && at !== undefined ? read.txns[at] : null;
                  const off = breakAt.get(i);
                  return (
                    <Fragment key={id}>
                      <tr className={`border-t border-rule align-top ${off ? 'bg-[color-mix(in_srgb,var(--warn)_12%,transparent)]' : ''}`}>
                        <td className="whitespace-nowrap px-2 py-1.5 font-mono">
                          {t.date ? showDate(t.date) : '—'}
                          {r && t.date !== r.date && <Was>{showDate(r.date)}</Was>}
                        </td>
                        <td className="max-w-[22rem] px-2 py-1.5">
                          <span className="line-clamp-2 break-words" title={!r || t.narration === r.narration ? t.narration : `Read as: ${r.narration}`}>
                            {t.narration || '—'}
                          </span>
                          {t.reference && <span className="block text-[0.78rem] text-ink-3">Ref {t.reference}</span>}
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                          {t.out ? money(t.out) : ''}
                          {r && t.out !== r.out && r.out > 0 && <Was>{money(r.out)}</Was>}
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                          {t.in ? money(t.in) : ''}
                          {r && t.in !== r.in && r.in > 0 && <Was>{money(r.in)}</Was>}
                        </td>
                        {hasBalance && (
                          <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                            {t.balance === null ? '' : money(t.balance)}
                            {r && t.balance !== r.balance && <Was>{r.balance === null ? 'blank' : money(r.balance)}</Was>}
                            {off && <span className="block text-[0.75rem] font-normal text-ink-2">expected {money(off.expected)}</span>}
                          </td>
                        )}
                        <td className="px-2 py-1">
                          <div className="flex items-center gap-1.5">
                            <input
                              className="field !min-h-8 w-48 py-0.5 text-sm"
                              list="bank-ledgers"
                              value={chosen[id] ?? ''}
                              placeholder={p.ledger}
                              aria-label={`Ledger for ${showDate(t.date)} ${t.narration}`}
                              onChange={(e) =>
                                setChosen((c) => {
                                  const n = { ...c };
                                  if (e.target.value) n[id] = e.target.value;
                                  else delete n[id];
                                  return n;
                                })
                              }
                            />
                            {chosen[id]?.trim() && keywordOf(t.narration) && (
                              <button type="button" className="whitespace-nowrap text-[0.78rem] underline" title={`Use ${chosen[id].trim()} for every line with "${keywordOf(t.narration).toUpperCase()}"`} onClick={() => makeRule(i)}>
                                Make a rule
                              </button>
                            )}
                          </div>
                          <span className="text-[0.75rem] text-ink-3">{p.by === 'rule' ? `rule ${p.rule! + 1}` : p.by === 'fallback' ? 'no rule matched' : 'chosen for this line'}</span>
                        </td>
                        <td className="px-2 py-1.5">{types[p.kind].trim() || p.kind}</td>
                        <td className="whitespace-nowrap px-2 py-1.5 text-right">
                          <button
                            id={`bank-line-${id}`}
                            type="button"
                            className={`text-[0.8rem] underline ${editing === id ? 'font-semibold' : ''}`}
                            aria-expanded={editing === id}
                            aria-label={`${editing === id ? 'Close' : 'Edit'} the line of ${t.date ? showDate(t.date) : 'no date'}, ${t.narration || (r ? 'no narration' : 'added by you')}`}
                            onClick={() => {
                              if (editing === id) return close();
                              close();
                              setEditing(id);
                            }}
                          >
                            {editing === id ? 'Close' : 'Edit'}
                          </button>
                          {unfinished.has(i) ? (
                            <span className="block text-[0.75rem] text-bad">unfinished</span>
                          ) : addedLines.has(i) ? (
                            <span className="block text-[0.75rem] text-ink-3">added</span>
                          ) : (
                            changed.has(i) && <span className="block text-[0.75rem] text-ink-3">corrected</span>
                          )}
                        </td>
                      </tr>
                      {editing === id && (
                        <tr className="bg-paper-2">
                          <td colSpan={hasBalance ? 8 : 7} className="p-0">
                            <LineEditor
                              i={i}
                              st={st!}
                              read={r ?? t}
                              edit={edits[id]}
                              added={!r}
                              hasBalance={hasBalance}
                              problem={unfinished.get(i)}
                              onChange={(patch) => setEdit(id, patch)}
                              onDone={() => close(true)}
                              onUndo={() => undo(id)}
                              onAdd={(where) => addLine(where === 'before' ? i : i + 1)}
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
            Type a ledger to change one line; “Make a rule” uses it for every line with the same word. Money to or from Cash or another bank ledger becomes a Contra voucher. Edit corrects a date, narration, amount or balance that was misread, or adds a line the reading missed: the vouchers use them, and the bank’s statement is not changed.
          </p>

          <SectionTitle n={3}>Tally XML</SectionTitle>
          <details className="mt-3 border border-rule px-3 py-2 text-[0.92rem]">
            <summary className="cursor-pointer font-medium max-lg:py-2.5">Voucher types and numbers</summary>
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
          <IssueList issues={issues} vouchers={vouchers} atLabel={statements[0].src.pdf ? 'Line' : 'Row'} />
          {!numbered && vouchers.length > 0 && <Notice tone="info">The vouchers have no numbers, so Tally gives each the next number of its voucher type, as it does when you enter them by hand.</Notice>}
          <div className="mt-4">
            <ProfileOptions p={prof} />
          </div>
          {unfinished.size > 0 && (
            <Notice tone="warn">
              {unfinished.size === 1 ? 'A corrected or added line has' : `${unfinished.size} corrected or added lines have`} a figure that cannot be used yet (
              {[...unfinished.keys()]
                .slice(0, 4)
                .map((i) => (txns[i].date ? showDate(txns[i].date) : 'a line with no date'))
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
