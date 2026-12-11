/**
 * Bank statements to Tally vouchers. The statement is a table (read from a PDF, or a sheet of an
 * Excel or CSV download) whose columns are found from their headings. Every transaction becomes
 * a Payment (money out), Receipt (money in) or Contra (to or from cash or another bank) voucher
 * against the bank ledger; the other ledger comes from rules on the narration, from a choice made
 * for that one transaction, or else from a fallback such as Suspense A/c.
 */
import { parseAmount, parseDate, round2, type Entry, type Voucher } from './model';

// ---- Columns --------------------------------------------------------------------------------------

export const BANK_FIELDS = [
  { key: 'date', label: 'Date' },
  { key: 'narration', label: 'Narration' },
  { key: 'reference', label: 'Cheque / ref. no.' },
  { key: 'withdrawal', label: 'Withdrawal (Dr)' },
  { key: 'deposit', label: 'Deposit (Cr)' },
  { key: 'amount', label: 'Amount' },
  { key: 'side', label: 'Dr / Cr' },
  { key: 'balance', label: 'Balance' },
] as const;
export type BankField = (typeof BANK_FIELDS)[number]['key'];
export type BankColumns = Record<BankField, number>;

export interface Layout {
  /** Row of the headings (0-based). */
  headerRow: number;
  columns: BankColumns;
}

export const noColumns = (): BankColumns => ({ date: -1, narration: -1, reference: -1, withdrawal: -1, deposit: -1, amount: -1, side: -1, balance: -1 });

/** Headings as Indian banks write them, checked in this order (a "Dr/Cr" column is not a debit column). */
const HEADINGS: [BankField, RegExp][] = [
  ['side', /^(dr|cr|debit|credit)\s*\/\s*(dr|cr|debit|credit)$|^(txn\.?|transaction)?\s*type$/],
  ['balance', /balance/],
  ['date', /\b(date|dt)\b/],
  ['narration', /narration|description|particulars|details|remarks/],
  ['reference', /ch(e)?q(ue)?|\bref(erence)?\b|instrument|\butr\b|(txn|tran|transaction)\.?\s*id/],
  ['withdrawal', /withdrawal|debit|\bdr\b|paid out|money out/],
  ['deposit', /deposit|credit|\bcr\b|paid in|money in/],
  ['amount', /^(txn\.?|tran|transaction)?\s*amount|^amt\.?$/],
];

const text = (v: unknown) => (v instanceof Date ? v.toLocaleDateString('en-GB') : String(v ?? '')).replace(/\s+/g, ' ').trim();
const heading = (v: unknown) => text(v).toLowerCase().replace(/[()[\]:]/g, ' ').replace(/\s+/g, ' ').trim();

/** Which statement columns a row of headings names. */
function readHeadings(row: unknown[]): BankColumns {
  const cols = noColumns();
  let valueDate = -1;
  row.forEach((cell, i) => {
    const h = heading(cell);
    if (!h || h.length > 40) return;
    for (const [key, re] of HEADINGS) {
      if (!re.test(h)) continue;
      if (key === 'date') {
        // "Value Date" only when there is no transaction date; a cheque's own date is not the entry date.
        if (/value/.test(h)) {
          if (valueDate < 0) valueDate = i;
          return;
        }
        if (/ch(e)?q|instrument/.test(h)) return;
      }
      if (cols[key] < 0) cols[key] = i;
      return;
    }
  });
  // The transaction date is wanted; the value date only when there is no other date.
  if (cols.date < 0) cols.date = valueDate;
  return cols;
}

const usable = (c: BankColumns) => c.date >= 0 && (c.withdrawal >= 0 || c.deposit >= 0 || c.amount >= 0) && Object.values(c).filter((v) => v >= 0).length >= 3;

/** The row of headings and the columns it names, or null when this does not look like a statement. */
export function detectLayout(rows: unknown[][]): Layout | null {
  for (let r = 0; r < Math.min(rows.length, 60); r++) {
    const columns = readHeadings(rows[r] ?? []);
    if (usable(columns)) return { headerRow: r, columns };
  }
  return null;
}

// ---- Values ---------------------------------------------------------------------------------------

/** A date in any common form, as YYYY-MM-DD; times after it are ignored ("01/11/2026 10:24"). */
export function readDate(v: unknown): string | null {
  if (v == null || v === '') return null;
  let d: string | null = null;
  if (v instanceof Date || typeof v === 'number') d = parseDate(v);
  else {
    const s = String(v).replace(/\s+/g, ' ').trim().replace(/[ T]\d{1,2}:\d{2}(:\d{2})?(\s*[ap]\.?m\.?)?$/i, '');
    if (!s || !/\d/.test(s)) return null;
    d = parseDate(s) ?? parseDate(s.replace(/\s+/g, ''));
  }
  if (!d) return null;
  const y = Number(d.slice(0, 4));
  return y >= 1990 && y <= 2100 ? d : null;
}

/** "1,250.00", "1,250.00 Dr", "(1,250.00)", "-1,250", "₹ 1,250" → the number and the side when written. */
export function readMoney(v: unknown): { value: number; side: 'dr' | 'cr' | null } | null {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? { value: v, side: null } : null;
  let s = String(v).replace(/\s+/g, ' ').trim();
  if (!s || /^[-–—.]+$/.test(s)) return null;
  let side: 'dr' | 'cr' | null = null;
  // "25,000.00 Cr", "25,000.00Cr", "150.00 (Dr)"
  const m = /\s*\(?(dr|cr)\.?\)?$/i.exec(s);
  if (m) {
    side = m[1].toLowerCase() as 'dr' | 'cr';
    s = s.slice(0, m.index).trim();
  }
  const n = parseAmount(s);
  return Number.isNaN(n) || !s ? null : { value: n, side };
}

/** A balance as the account holder sees it: money in the account is positive, overdrawn (Dr) negative. */
const balanceOf = (v: unknown) => {
  const m = readMoney(v);
  return m ? (m.side === 'dr' ? -Math.abs(m.value) : m.value) : null;
};

// ---- Reading a statement --------------------------------------------------------------------------

export interface BankTxn {
  /** Which table or sheet (0-based) and which row in it (1-based), to point back to the source. */
  source: number;
  row: number;
  date: string;
  narration: string;
  reference: string;
  /** Money out of the account (a withdrawal). */
  out: number;
  /** Money into the account (a deposit). */
  in: number;
  balance: number | null;
}

export interface Statement {
  txns: BankTxn[];
  opening: number | null;
  closing: number | null;
  /** Transactions whose balance does not follow from the one before: a misread amount, or a gap. */
  breaks: { txn: number; expected: number; found: number }[];
  /** Rows that could not be used; `key` says which statement, when several are joined. */
  problems: { source: number; row: number; message: string; key?: number }[];
  /** The statement listed the newest transaction first; it is turned round. */
  reversed: boolean;
  /** Opening and closing balances printed on the statement; without them they are worked out from the first and last lines. */
  printed: { opening: number | null; closing: number | null };
  /** The closing balance printed on the statement is not the last line's balance: lines at the end may be missing. */
  closingGap: { last: number; closing: number } | null;
}

const OPENING = /opening\s*bal|balance\s*(b\/?f|brought)|brought\s*forward|^b\/?f\b/i;
const CLOSING = /closing\s*bal|balance\s*(c\/?f|carried)|carried\s*forward|^c\/?f\b/i;
/** "Total", "Page Total", "Grand Total:" in a cell of its own (a payee called "Total Gas" is not one). */
const TOTAL = /^(page\s*|grand\s*|sub\s*)?totals?\s*:?$/i;
/** Page furniture that table reading can leave under the last transaction of a page. */
const NOISE = /^page\s*\d+(\s*(of|\/)\s*\d+)?$|computer[\s-]generated|does not require (any |a )?signature|end of (the )?statement|statement of account|^\*{3,}|^-{3,}|generated on|for any (query|queries)|customer care|toll[\s-]free/i;

function sideOf(v: unknown): 'out' | 'in' | null {
  const s = text(v).toLowerCase();
  if (/^(d|dr|debit|withdrawal|w|wdl)\b/.test(s)) return 'out';
  if (/^(c|cr|credit|deposit|dep)\b/.test(s)) return 'in';
  return null;
}

/** One table or sheet laid out as `layout`, read into transactions in the order they appear. */
function readRows(rows: unknown[][], layout: Layout, source: number, st: Statement) {
  const c = layout.columns;
  const at = (row: unknown[], k: BankField) => (c[k] >= 0 ? row[c[k]] : undefined);
  let last: BankTxn | null = null;
  for (let r = layout.headerRow + 1; r < rows.length; r++) {
    const row = rows[r] ?? [];
    if (!row.some((v) => text(v))) continue;
    // Headings repeated on every page.
    if (usable(readHeadings(row))) {
      last = null;
      continue;
    }
    const date = readDate(at(row, 'date'));
    const narration = text(at(row, 'narration'));
    const reference = text(at(row, 'reference'));
    const words = row.map(text).filter(Boolean).join(' ');
    let out = 0;
    let inn = 0;
    if (c.withdrawal >= 0 || c.deposit >= 0) {
      out = Math.abs(readMoney(at(row, 'withdrawal'))?.value ?? 0);
      inn = Math.abs(readMoney(at(row, 'deposit'))?.value ?? 0);
    }
    if (!out && !inn && c.amount >= 0) {
      const m = readMoney(at(row, 'amount'));
      if (m && m.value) {
        const side = sideOf(at(row, 'side')) ?? (m.side === 'dr' ? 'out' : m.side === 'cr' ? 'in' : m.value < 0 ? 'out' : 'in');
        if (side === 'out') out = Math.abs(m.value);
        else inn = Math.abs(m.value);
      }
    }
    out = round2(out);
    inn = round2(inn);
    const balance = balanceOf(at(row, 'balance'));

    if (!out && !inn && (OPENING.test(narration) || (!date && OPENING.test(words)))) {
      if (st.opening === null && balance !== null) st.opening = balance;
      last = null;
      continue;
    }
    if (!out && !inn && (CLOSING.test(narration) || (!date && CLOSING.test(words)))) {
      if (balance !== null) st.closing = balance;
      last = null;
      continue;
    }
    if (row.some((v) => TOTAL.test(text(v)))) {
      last = null;
      continue;
    }
    if (!date) {
      // A narration that wrapped onto the next line, without a date or amount of its own.
      if (!out && !inn && last && (narration || reference) && !NOISE.test(words)) {
        if (narration) last.narration = `${last.narration} ${narration}`.trim();
        if (reference && !last.reference) last.reference = reference;
        continue;
      }
      if (out || inn) st.problems.push({ source, row: r + 1, message: `An amount of ${(out || inn).toFixed(2)} has no date that could be read, so it was left out.` });
      continue;
    }
    if (!out && !inn) {
      // A dated line with no money: often the narration of the next line, or a note from the bank.
      last = null;
      continue;
    }
    const base = { source, row: r + 1, date, narration, reference, balance };
    if (out && inn) {
      st.problems.push({ source, row: r + 1, message: 'This line has both a withdrawal and a deposit; it was made into two transactions.' });
      st.txns.push({ ...base, out, in: 0, balance: null }, { ...base, out: 0, in: inn });
    } else st.txns.push({ ...base, out, in: inn });
    last = st.txns[st.txns.length - 1];
  }
}

/** Reads the statement from one or more tables laid out the same way (pages read separately). */
export function readStatement(parts: { rows: unknown[][]; layout: Layout }[]): Statement {
  const st: Statement = { txns: [], opening: null, closing: null, breaks: [], problems: [], reversed: false, printed: { opening: null, closing: null }, closingGap: null };
  parts.forEach((p, i) => readRows(p.rows, p.layout, i, st));
  const t = st.txns;
  // Newest first: turn round, so balances run forward and vouchers go in date order.
  if (t.length > 1 && t[0].date > t[t.length - 1].date) {
    t.reverse();
    st.reversed = true;
  }
  st.printed = { opening: st.opening, closing: st.closing };
  return { ...st, ...checkBalances(t, st.printed) };
}

/** Each balance should be the one before, less the withdrawal, plus the deposit. */
function checkBalances(t: BankTxn[], printed: Statement['printed']): Pick<Statement, 'opening' | 'closing' | 'breaks' | 'closingGap'> {
  const breaks: Statement['breaks'] = [];
  let prev = printed.opening;
  t.forEach((x, i) => {
    if (x.balance === null) {
      prev = null;
      return;
    }
    if (prev !== null) {
      const expected = round2(prev - x.out + x.in);
      if (Math.abs(expected - x.balance) > 0.009) breaks.push({ txn: i, expected, found: x.balance });
    }
    prev = x.balance;
  });
  const first = t[0];
  const last = t[t.length - 1]?.balance ?? null;
  return {
    opening: printed.opening ?? (first && first.balance !== null ? round2(first.balance + first.out - first.in) : null),
    closing: printed.closing ?? last,
    breaks,
    closingGap: printed.closing !== null && last !== null && Math.abs(printed.closing - last) > 0.009 ? { last, closing: printed.closing } : null,
  };
}

// ---- Corrections ----------------------------------------------------------------------------------

/**
 * A correction typed over a misread line, each field as typed; fields left out keep what was read.
 * It changes the vouchers made from the statement, never the statement itself.
 */
export interface LineEdit {
  date?: string;
  narration?: string;
  out?: string;
  in?: string;
  balance?: string;
}
export type LineField = keyof LineEdit;

/** A typed amount: null when blank, NaN when it is not plain figures with at most two decimals. */
function typedAmount(s: string, signed = false): number | null {
  const v = s.replace(/[\s,₹]/g, '');
  if (!v) return null;
  return (signed ? /^-?(\d+(\.\d{0,2})?|\.\d{1,2})$/ : /^(\d+(\.\d{0,2})?|\.\d{1,2})$/).test(v) ? round2(Number(v)) : NaN;
}

export interface Corrected {
  /** The statement with the corrections in: every balance checked again, and the opening and closing worked out again unless printed. */
  st: Statement;
  /** Which line each line of `st.txns` is: its place in what was read, or a negative number for a line added by hand. */
  ids: number[];
  /** Lines, by place in `st.txns`, whose date, narration, amount or balance now differ from what was read. */
  changed: Set<number>;
  /** Lines added by hand, by place. */
  added: Set<number>;
  /** Corrections that cannot be used yet, by place: the fields at fault, which keep what was read meanwhile, and what to do. */
  unfinished: Map<number, { fields: LineField[]; message: string }>;
}

/** What a line added by hand starts from: nothing was read for it. */
const NEW_LINE: BankTxn = { source: -1, row: 0, date: '', narration: '', reference: '', out: 0, in: 0, balance: null };

/** A line added by hand: its number, below zero, and the line it comes after (null: before the first line). */
export interface AddedLine {
  id: number;
  after: number | null;
}

/**
 * Every line in its place: the lines read, each followed by the lines added after it, in the order of
 * `added` (put the newest first, so that it goes straight after its line). A line added after a line
 * that is no longer there is left out.
 */
export function arrange(readIds: number[], added: AddedLine[]): number[] {
  const after = new Map<number | null, number[]>();
  for (const a of added) {
    const list = after.get(a.after);
    if (list) list.push(a.id);
    else after.set(a.after, [a.id]);
  }
  const out: number[] = [];
  const placed = new Set<number>();
  const put = (id: number) => {
    if (placed.has(id)) return;
    placed.add(id);
    out.push(id);
    for (const next of after.get(id) ?? []) put(next);
  };
  for (const id of after.get(null) ?? []) put(id);
  for (const id of readIds) put(id);
  return out;
}

/**
 * The statement with corrections typed over misread lines, and lines the reading missed added in.
 * Lines go by number: `readIds` numbers the lines read (by default their places, 0, 1, 2…), and
 * lines added by hand have numbers below zero. `edits` are by the same numbers; an added line is
 * typed in whole.
 */
export function withEdits(read: Statement, edits: Record<number, LineEdit>, added: AddedLine[] = [], readIds?: number[]): Corrected {
  const own = readIds ?? read.txns.map((_, i) => i);
  const placeRead = readIds ? new Map(readIds.map((id, i) => [id, i])) : null;
  const ids = added.length ? arrange(own, added) : own;
  const changed = new Set<number>();
  const addedAt = new Set<number>();
  const unfinished: Corrected['unfinished'] = new Map();
  if (!added.length && !Object.keys(edits).length) return { st: read, ids, changed, added: addedAt, unfinished };
  const txns = ids.map((id, i) => {
    const isNew = id < 0;
    const t = isNew ? NEW_LINE : read.txns[placeRead ? placeRead.get(id)! : id];
    if (isNew) addedAt.add(i);
    const e = edits[id];
    if (!e && !isNew) return t;
    const x = { ...t };
    const fields: LineField[] = [];
    let message = '';
    const fail = (f: LineField[], m: string) => {
      fields.push(...f);
      message ||= m;
    };
    if (!e) {
      unfinished.set(i, { fields: ['date', 'out', 'in'], message: 'Type the line as it is on the statement.' });
      return x;
    }
    if (e.date !== undefined) {
      const d = readDate(e.date);
      if (d) x.date = d;
      else fail(['date'], 'Choose the date.');
    }
    if (e.narration !== undefined) x.narration = e.narration.replace(/\s+/g, ' ').trim();
    if (e.out !== undefined || e.in !== undefined) {
      const out = e.out === undefined ? t.out : typedAmount(e.out);
      const inn = e.in === undefined ? t.in : typedAmount(e.in);
      const notFigures = [...(Number.isNaN(out) ? ['out' as const] : []), ...(Number.isNaN(inn) ? ['in' as const] : [])];
      if (notFigures.length) fail(notFigures, 'Type the amount in figures, like 1250.50.');
      else if (!out && !inn) fail(['out', 'in'], 'Type the amount under Money out or Money in.');
      else if (out && inn) fail(['out', 'in'], 'A line is money out or money in, not both.');
      else {
        x.out = out ?? 0;
        x.in = inn ?? 0;
      }
    }
    if (e.balance !== undefined) {
      const b = typedAmount(e.balance, true);
      if (Number.isNaN(b)) fail(['balance'], 'Type the balance in figures, with a minus sign if the account is overdrawn.');
      else x.balance = b;
    }
    // A line added by hand needs at least its date and its amount.
    if (isNew && !x.date && !fields.includes('date')) fail(['date'], 'Choose the date.');
    if (isNew && !x.out && !x.in && !fields.includes('out') && !fields.includes('in')) fail(['out', 'in'], 'Type the amount under Money out or Money in.');
    if (fields.length) unfinished.set(i, { fields, message });
    if (!isNew && (x.date !== t.date || x.narration !== t.narration || x.out !== t.out || x.in !== t.in || x.balance !== t.balance)) changed.add(i);
    return x;
  });
  return { st: { ...read, txns, ...checkBalances(txns, read.printed) }, ids, changed, added: addedAt, unfinished };
}

// ---- Several statements ---------------------------------------------------------------------------

/** Line numbers by statement: the lines of the statement with key k are numbered from k × LINE_SPAN. */
export const LINE_SPAN = 1_000_000;

export interface Joined {
  /** The statements as one, in date order, every balance checked across the joins. */
  st: Statement;
  /** The number of each line of `st.txns`: its statement's key × LINE_SPAN + its place in that statement. */
  ids: number[];
  /** The statements in date order: their first and last dates, how many of their lines are in, and the first of them. */
  parts: { key: number; from: string; to: string; lines: number; firstId: number | null }[];
  /** Lines left out because an earlier statement has the same line (the same date, amounts and balance): how many, and the line kept for each. */
  repeated: number;
  repeatOf: [gone: number, kept: number][];
  /** A statement that starts before the one before it ends, with lines on those days that are not in that one. */
  overlaps: { key: number; before: number; from: string; to: string; lines: number }[];
}

/**
 * Statements of one account read as one: in date order, with each statement's first balance checked
 * against the last balance of the one before. Statements that overlap have the days they share
 * twice; a line of the later one with the same date, amounts and balance as a line of an earlier one
 * is the same transaction and is left out. Without a balance, two lines cannot be told apart from
 * two equal payments on one day, so they are kept and the overlap is reported.
 */
export function joinStatements(list: { key: number; st: Statement }[]): Joined {
  const firstDate = (s: Statement) => s.txns[0]?.date || '9999';
  const lastDate = (s: Statement) => s.txns[s.txns.length - 1]?.date || '9999';
  const sorted = [...list].sort((a, b) => firstDate(a.st).localeCompare(firstDate(b.st)) || lastDate(a.st).localeCompare(lastDate(b.st)));
  const txns: BankTxn[] = [];
  const ids: number[] = [];
  const problems: Statement['problems'] = [];
  const parts: Joined['parts'] = [];
  const overlaps: Joined['overlaps'] = [];
  // Lines of the statements joined so far, by date, amounts and balance: those not yet matched by a later line.
  const kept = new Map<string, number[]>();
  const repeatOf: Joined['repeatOf'] = [];
  let end = '';
  let endKey = -1;
  for (const { key, st } of sorted) {
    const mine: [string, number][] = [];
    let lines = 0;
    let firstId: number | null = null;
    let early = 0;
    st.txns.forEach((t, i) => {
      const id = key * LINE_SPAN + i;
      const print = t.balance === null ? null : `${t.date}|${t.out}|${t.in}|${t.balance}`;
      const same = end && t.date <= end && print ? kept.get(print) : undefined;
      if (same?.length) {
        repeatOf.push([id, same.shift()!]);
        return;
      }
      if (end && t.date < end) early++;
      if (print) mine.push([print, id]);
      txns.push(t);
      ids.push(id);
      firstId ??= id;
      lines++;
    });
    if (early) overlaps.push({ key, before: endKey, from: st.txns[0].date, to: end, lines: early });
    for (const [print, id] of mine) {
      const list = kept.get(print);
      if (list) list.push(id);
      else kept.set(print, [id]);
    }
    problems.push(...st.problems.map((p) => ({ ...p, key })));
    parts.push({ key, from: st.txns[0]?.date ?? '', to: st.txns[st.txns.length - 1]?.date ?? '', lines, firstId });
    const last = st.txns[st.txns.length - 1]?.date;
    if (last && last > end) {
      end = last;
      endKey = key;
    }
  }
  const printed = { opening: sorted[0]?.st.printed.opening ?? null, closing: sorted[sorted.length - 1]?.st.printed.closing ?? null };
  const st: Statement = { txns, opening: null, closing: null, breaks: [], problems, reversed: sorted.some((x) => x.st.reversed), printed, closingGap: null };
  return { st: { ...st, ...checkBalances(txns, printed) }, ids, parts, repeated: repeatOf.length, repeatOf, overlaps };
}

/**
 * A start for a line the reading missed, to go in before place `at` of the statement (at the end when
 * `at` is the number of lines): the date of the line before it and, where the balances on either side
 * leave a gap, the amount and balance that close it. They are to be checked against the statement.
 */
export function missingLine(st: Statement, at: number): LineEdit {
  const t = st.txns;
  const date = (t[at - 1] ?? t[at])?.date ?? '';
  const before = at > 0 ? t[at - 1].balance : st.printed.opening;
  const next = t[at];
  // The balance the missing line left: the next line's balance before its own amount, or the closing balance.
  const after = next ? (next.balance === null ? null : round2(next.balance + next.out - next.in)) : st.printed.closing;
  if (before === null || after === null) return { date };
  const gap = round2(after - before);
  if (Math.abs(gap) < 0.005) return { date };
  return { date, out: gap < 0 ? (-gap).toFixed(2) : '', in: gap > 0 ? gap.toFixed(2) : '', balance: after.toFixed(2) };
}

export const statementTotals = (t: BankTxn[]) => ({
  out: round2(t.reduce((n, x) => n + x.out, 0)),
  in: round2(t.reduce((n, x) => n + x.in, 0)),
});

/** Of several tables or sheets, the ones that hold the statement: the best match and any laid out the same way. */
export function findStatement(sources: unknown[][][]): { index: number; layout: Layout }[] {
  const found = sources
    .map((rows, index) => ({ index, layout: detectLayout(rows), rows }))
    .filter((x): x is { index: number; layout: Layout; rows: unknown[][] } => !!x.layout)
    .map((x) => ({ ...x, dated: x.rows.slice(x.layout.headerRow + 1).filter((r) => readDate(r[x.layout.columns.date])).length }))
    .filter((x) => x.dated > 0);
  if (!found.length) return [];
  const best = found.reduce((a, b) => (b.dated > a.dated ? b : a));
  const same = (a: BankColumns, b: BankColumns) => (Object.keys(a) as BankField[]).every((k) => (a[k] >= 0) === (b[k] >= 0));
  return found.filter((x) => x === best || same(x.layout.columns, best.layout.columns)).map(({ index, layout }) => ({ index, layout }));
}

// ---- Ledgers and vouchers -------------------------------------------------------------------------

export interface Rule {
  /** Words to look for in the narration, separated by commas; any one of them is a match. */
  words: string;
  ledger: string;
  /** Which transactions the rule is for: all, money out only, or money in only. */
  side: 'any' | 'out' | 'in';
}

/** A start that suits most statements; every rule can be changed or removed. */
export const STARTER_RULES: Rule[] = [
  { words: 'CHARGES, CHRG, CHGS, SMS ALERT, ANNUAL FEE, AMC, MIN BAL', ledger: 'Bank Charges', side: 'out' },
  { words: 'ATM, ATW, NWD, CASH WDL, CASH WITHDRAWAL, CASH DEP, CASH DEPOSIT, BY CASH, CDM', ledger: 'Cash', side: 'any' },
  { words: 'INT.PD, INT PD, INTEREST CREDIT, CREDIT INTEREST, SB INT, INT CR', ledger: 'Interest Received', side: 'in' },
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The rule's words as one pattern; each word must start a word of the narration ("ATM" finds "ATM-WDL", not "BATMAN"). */
export function ruleMatcher(r: Rule): RegExp | null {
  const words = r.words
    .split(',')
    .map((w) => w.trim())
    .filter(Boolean);
  if (!words.length) return null;
  return new RegExp(`(?<![a-z0-9])(${words.map(escape).join('|')})`, 'i');
}

/** Payment-channel words and codes that say nothing about who was paid. */
const CHANNEL = /^(upi|neft|imps|rtgs|nach|ach|ecs|pos|atm|atw|nwd|mmt|ib|fund|trf|transfer|to|by|from|for|dr|cr|ref|inw|otw|chq|clg|clearing|p2a|p2m|payment|paytm|gpay|phonepe|ybl|okaxis|oksbi|okhdfcbank|okicici|ibl|axl|hdfc|icici|sbi|axis|kotak|pvt|ltd|limited|private|the|and|of|mr|mrs|ms|bank|india)$/i;

/**
 * A word from a narration to make a rule from: the first that names someone, skipping channel
 * codes, numbers and IDs ("UPI/DR/412/SWIGGY LTD/BLR" → "SWIGGY", "NEFT CR-ACME PVT LTD" → "ACME").
 */
export function keywordOf(narration: string): string {
  const words = narration.split(/[\s/:\-_|,.@*#()]+/).filter(Boolean);
  return words.find((w) => /^[a-z&]{3,}$/i.test(w) && !CHANNEL.test(w)) ?? words.find((w) => /[a-z]{3,}/i.test(w)) ?? '';
}

/** Cash and bank ledgers: money moved to or from them is a Contra voucher. */
export function isCashOrBank(ledger: string): boolean {
  const s = ledger.toLowerCase();
  if (/charge|chgs|\bfees?\b|interest|commission|\bloan|\bemi\b|insurance|premium|discount|sales?\b|purchase|expense|income|received|paid/.test(s)) return false;
  return /^(petty\s+)?cash\b|\bcash[\s-]+in[\s-]+hand\b|\bbank\b|\b(hdfc|icici|sbi|axis|kotak|pnb|idfc|indusind|canara|federal|rbl|bandhan)\b|\b(current|savings?|od|cc)\s+(a\/c|account)\b/.test(s);
}

export type Kind = 'Payment' | 'Receipt' | 'Contra';

export interface BankOptions {
  bankLedger: string;
  /** Ledger for transactions no rule matches, such as Suspense A/c. */
  fallback: string;
  rules: Rule[];
  /** Ledgers chosen for single transactions, by their index in the statement. */
  chosen: Record<number, string>;
  /** Voucher type names, when the company uses its own (for example "Bank Payment"). */
  types: Record<Kind, string>;
  /** Number the vouchers PREFIX + n; without it Tally numbers them. */
  numbering?: { prefix: string; start: number } | null;
}

export interface Posting {
  ledger: string;
  kind: Kind;
  /** Why this ledger: chosen for the line, a rule (its index), or the fallback. */
  by: 'chosen' | 'rule' | 'fallback';
  rule?: number;
}

export function postingFor(t: BankTxn, i: number, o: BankOptions, matchers = o.rules.map(ruleMatcher)): Posting {
  let ledger = o.chosen[i]?.trim();
  let by: Posting['by'] = 'chosen';
  let rule: number | undefined;
  if (!ledger) {
    const side = t.out ? 'out' : 'in';
    rule = o.rules.findIndex((r, k) => r.ledger.trim() && (r.side === 'any' || r.side === side) && !!matchers[k]?.test(t.narration));
    if (rule >= 0) {
      ledger = o.rules[rule].ledger.trim();
      by = 'rule';
    } else {
      rule = undefined;
      ledger = o.fallback.trim();
      by = 'fallback';
    }
  }
  const kind: Kind = isCashOrBank(ledger) ? 'Contra' : t.out ? 'Payment' : 'Receipt';
  return { ledger, kind, by, rule };
}

const line = (ledger: string, dr: number, cr: number, row: number): Entry => ({ ledger, dr, cr, costCategory: '', costCentres: [], bills: [], row });

export function toVouchers(txns: BankTxn[], o: BankOptions): Voucher[] {
  const matchers = o.rules.map(ruleMatcher);
  return txns.map((t, i) => {
    const p = postingFor(t, i, o, matchers);
    const amount = round2(t.out || t.in);
    const bank = o.bankLedger.trim();
    const entries = t.out ? [line(p.ledger, amount, 0, t.row), line(bank, 0, amount, t.row)] : [line(bank, amount, 0, t.row), line(p.ledger, 0, amount, t.row)];
    return {
      date: t.date,
      type: o.types[p.kind].trim() || p.kind,
      number: o.numbering ? `${o.numbering.prefix}${o.numbering.start + i}` : '',
      reference: t.reference,
      referenceDate: '',
      narration: t.narration,
      entries,
      line: t.row,
    };
  });
}

/** A bank ledger name from the file name or the statement's words ("HDFC Bank"), as a starting point. */
export function guessBankLedger(...texts: string[]): string {
  // File names join words with _ and -: "Acct_Statement_HDFC.pdf".
  const s = texts.join(' ').toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  const banks: [RegExp, string][] = [
    [/\bhdfc\b/, 'HDFC Bank'],
    [/\bicici\b/, 'ICICI Bank'],
    [/\bsbi\b|state bank of india/, 'State Bank of India'],
    [/\baxis\b/, 'Axis Bank'],
    [/\bkotak\b/, 'Kotak Mahindra Bank'],
    [/\bpnb\b|punjab national/, 'Punjab National Bank'],
    [/bank of baroda|\bbob\b/, 'Bank of Baroda'],
    [/\bcanara\b/, 'Canara Bank'],
    [/union bank/, 'Union Bank of India'],
    [/\bidfc\b/, 'IDFC First Bank'],
    [/\bindusind\b/, 'IndusInd Bank'],
    [/\byes bank\b|\byesbank\b/, 'Yes Bank'],
    [/central bank of india/, 'Central Bank of India'],
    [/bank of india|\bboi\b/, 'Bank of India'],
    [/\bfederal bank\b/, 'Federal Bank'],
    [/indian overseas|\biob\b/, 'Indian Overseas Bank'],
    [/\bindian bank\b/, 'Indian Bank'],
  ];
  // The name that comes first: the file name, then the statement's heading, before any narration
  // that mentions another bank ("UPI/.../HDFC" in an SBI statement).
  let best: { at: number; name: string } | null = null;
  for (const [re, name] of banks) {
    const m = re.exec(s);
    if (m && (!best || m.index < best.at)) best = { at: m.index, name };
  }
  return best?.name ?? 'Bank Account';
}
