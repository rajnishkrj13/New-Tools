import type { CellEditObject } from '../types/objects';
import type { RawTextItem, TextLine } from '../types/text';

/**
 * Ledgers (cash books, petty cash, bank statements) inside a PDF: finds the Date, Debit,
 * Credit and Balance columns, follows them over every page and works out the running
 * balance again when an amount is changed.
 *
 * Spreadsheets printed to PDF are often split: the first pages hold the left columns of
 * every row and the following pages the right columns (Excel prints "down, then over").
 * Such halves are joined row by row, so a balance on page 12 belongs to the entry on page 1.
 *
 * Amounts are kept as whole numbers of the smallest unit (paise, cents), so sums are exact.
 *
 * Columns are found from their headings when the headings are known words (English or
 * Hindi); otherwise from the arithmetic itself: the balance column is the one that moves by
 * the amounts of the others on every line. Scanned pages work through their recognised
 * text (OCR), with misread characters cleaned and a tilted page straightened.
 */

export type LedgerCol = 'date' | 'text' | 'debit' | 'credit' | 'balance';
export type AmountCol = 'debit' | 'credit' | 'balance';
export type CellAlign = 'left' | 'right' | 'center';
export const AMOUNT_COLS: AmountCol[] = ['debit', 'credit', 'balance'];

/** One piece of text of a page that is a table cell. View space of its page. */
export interface LedgerCell {
  page: number;
  text: string;
  x: number;
  right: number;
  baseline: number;
  top: number;
  bottom: number;
  fontSize: number;
  fontName: string;
  realFontName?: string;
  generic: string;
  /** Read from a scan (recognised text, or a scanner's hidden text): the digits are in the picture. */
  scan?: boolean;
  /** Where the text really is on a tilted scan; the fields above are straightened. */
  ink?: { x: number; right: number; baseline: number; top: number; bottom: number };
}

export interface LedgerPageInput {
  index: number;
  /** Stable id of the page (cells are named after it). */
  id: string;
  lines: TextLine[];
  /** The page is a scan: its text was recognised or is a hidden layer over the picture. */
  scan?: boolean;
}

/** How the numbers of a column are written. */
export interface AmountFormat {
  prefix: string;
  suffix: string;
  decimals: number;
  group: 'intl' | 'indian' | 'none';
  /** What a zero looks like: a dash, nothing, or null for a written zero. */
  zero: string | null;
  negative: 'minus' | 'minus-after-prefix' | 'paren' | 'drcr';
  /** Dr / Cr words written after the number (Tally style), when negative is 'drcr'. */
  dr: string;
  cr: string;
}

/** Where a column's numbers sit on a page. */
export interface ColumnPlace {
  /** Right edge of the numbers (they are right-aligned), or left edge for left-aligned text. */
  right: number;
  left: number;
  align: CellAlign;
  /** Right edge of the dash that stands for zero, when it is not aligned with the numbers. */
  dashRight?: number;
}

export interface LedgerRow {
  index: number;
  kind: 'entry' | 'total' | 'opening';
  cells: Partial<Record<LedgerCol, LedgerCell>>;
  /** Page holding the row's date / debit / credit, and page holding its balance. */
  mainPage: number;
  balancePage: number | null;
  /** Baseline of the row on those pages. */
  baseline: number;
  balanceBaseline: number | null;
  /** Column places on the pages of this row (from the layout of those pages). */
  places: Partial<Record<LedgerCol, ColumnPlace>>;
  /** Stable name of every cell of the row, also of empty ones. */
  ids: Partial<Record<LedgerCol, string>>;
}

export interface Ledger {
  rows: LedgerRow[];
  /** balance = previous balance + sign × (credit − debit). */
  sign: 1 | -1;
  /** Balance before the first entry, in minor units. */
  opening: number;
  decimals: number;
  formats: Record<AmountCol, AmountFormat>;
  hasBalance: boolean;
  /** Rows whose balance does not follow from the one before (index into rows). */
  mismatches: number[];
  /** Pages that hold part of the ledger. */
  pages: number[];
  /** The two halves of a split sheet were joined (balance on other pages). */
  split: boolean;
  /** Original value of every amount cell, by cell id (minor units). */
  original: Record<string, number>;
  /** The document's own names of the columns (its headings), where it has them. */
  labels: Partial<Record<LedgerCol, string>>;
  /** The columns were found from the arithmetic, not from headings the tool knows. */
  inferred: boolean;
  /** Some cells were read from a scan. */
  scanned: boolean;
  /** Tilt of scanned pages (radians), by page index; missing for straight pages. */
  skews: Record<number, number>;
}

// ---- amounts ------------------------------------------------------------------------------------

const CURRENCY = /^(₹|rs\.?|inr|\$|us\$|usd|€|eur|£|gbp|¥|aed|sar|rm|s\$)$/i;
const DASH = /^[-–—−]+$/;

export interface ParsedAmount {
  /** Value in units (not minor units). Negative when written negative. */
  value: number;
  decimals: number;
  prefix: string;
  suffix: string;
  /** How it was written negative, if it was. */
  negative: AmountFormat['negative'] | null;
  /** Grouping seen in the digits; 'short' when it fits both styles. */
  group: 'intl' | 'indian' | 'none' | 'short';
  drcr: string;
}

/** Reads a written amount: "₹1,234.50", "(1,234.50)", "-$12", "1,23,456.00 Dr", "1234". Null when it is not one; 'dash' for a lone dash. */
export function parseAmount(raw: string): ParsedAmount | 'dash' | null {
  let s = raw.trim().replace(/ /g, ' ');
  if (!s) return null;
  if (DASH.test(s)) return 'dash';
  let negative: ParsedAmount['negative'] = null;
  if (/^\(.*\)$/.test(s)) {
    negative = 'paren';
    s = s.slice(1, -1).trim();
  }
  let drcr = '';
  const dc = s.match(/\s*\b(dr|cr)\.?$/i);
  if (dc) {
    drcr = dc[0];
    s = s.slice(0, -dc[0].length).trim();
  }
  if (/^[-–−]/.test(s)) {
    negative = 'minus';
    s = s.slice(1).trim();
  }
  const m = s.match(/^([^\d\s\-–−]*\.?)(\s*)([-–−]?)(\d[\d,]*)(?:\.(\d+))?(\s*[^\d\s]*)$/);
  if (!m) return null;
  const [, pre, gap, minusAfter, int, frac = '', post] = m;
  if (pre && !CURRENCY.test(pre.trim())) return null;
  if (post.trim() && !CURRENCY.test(post.trim()) && post.trim() !== '/-') return null;
  if (!/^\d{1,3}(,\d{2,3})+$|^\d+$/.test(int)) return null;
  if (minusAfter) negative = 'minus-after-prefix';
  const groups = int.split(',');
  let group: ParsedAmount['group'] = 'short';
  if (groups.length > 1) {
    const middle = groups.slice(0, -1);
    if (groups[groups.length - 1].length !== 3) return null;
    if (middle.slice(1).some((g) => g.length === 2)) group = 'indian';
    else if (middle.some((g) => g.length === 3)) group = 'intl';
    else if (middle.slice(1).some((g) => g.length === 3)) group = 'intl';
  } else if (int.length > 3) group = 'none';
  const value = parseFloat(`${groups.join('')}.${frac || '0'}`);
  const sign = negative || /^\s*cr/i.test(drcr) ? -1 : 1;
  return { value: sign * value, decimals: frac.length, prefix: pre + gap, suffix: post, negative, group, drcr };
}

const pow10 = (d: number) => 10 ** d;
export const toMinor = (value: number, decimals: number) => Math.round(value * pow10(decimals));

function groupDigits(int: string, group: AmountFormat['group']): string {
  if (group === 'none' || int.length <= 3) return int;
  if (group === 'intl') return int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const last = int.slice(-3);
  const rest = int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last}`;
}

/** Writes an amount (minor units) the way its column writes them. */
export function formatAmount(minor: number, decimals: number, f: AmountFormat): string {
  if (minor === 0 && f.zero !== null) return f.zero;
  const neg = minor < 0;
  const abs = Math.abs(minor);
  const scale = pow10(decimals);
  const int = Math.floor(abs / scale).toString();
  // The column may show fewer decimals than the ledger keeps.
  const shown = f.decimals;
  const fracMinor = abs % scale;
  let frac = '';
  if (shown > 0) {
    const asShown = Math.round((fracMinor / scale) * pow10(shown));
    frac = `.${asShown.toString().padStart(shown, '0')}`;
  }
  const body = `${groupDigits(int, f.group)}${frac}`;
  if (f.negative === 'drcr') return `${f.prefix}${body}${f.suffix}${neg ? f.cr : f.dr}`;
  if (!neg) return `${f.prefix}${body}${f.suffix}`;
  if (f.negative === 'paren') return `(${f.prefix}${body}${f.suffix})`;
  if (f.negative === 'minus-after-prefix') return `${f.prefix}-${body}${f.suffix}`;
  return `-${f.prefix}${body}${f.suffix}`;
}

/** Reads what the user typed into an amount cell. Empty, "-" or "0" is zero. Null when it is not a number. */
export function parseInput(raw: string, decimals: number): number | null {
  const s = raw.trim();
  if (!s || DASH.test(s)) return 0;
  const p = parseAmount(s.replace(/\s+/g, ''));
  if (p && p !== 'dash') return toMinor(p.value, decimals);
  // Plain numbers typed with spaces or without grouping rules ("1 500", "1500.5").
  const plain = s.replace(/[\s,₹$€£]|rs\.?/gi, '');
  if (/^-?\d+(\.\d+)?$/.test(plain)) return toMinor(parseFloat(plain), decimals);
  return null;
}

function inferFormat(texts: string[]): AmountFormat {
  const parsed = texts.map(parseAmount);
  const nums = parsed.filter((p): p is ParsedAmount => !!p && p !== 'dash');
  const count = <T,>(list: T[]) => {
    const m = new Map<T, number>();
    for (const v of list) m.set(v, (m.get(v) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const prefix = count(nums.map((n) => n.prefix)) ?? '';
  const suffix = count(nums.map((n) => n.suffix)) ?? '';
  const decimals = count(nums.map((n) => n.decimals)) ?? 2;
  let group: AmountFormat['group'] = 'intl';
  if (nums.some((n) => n.group === 'indian')) group = 'indian';
  else if (nums.some((n) => n.group === 'intl')) group = 'intl';
  else if (nums.some((n) => n.group === 'none')) group = 'none';
  const drcrs = nums.filter((n) => n.drcr);
  let negative: AmountFormat['negative'] = count(nums.map((n) => n.negative).filter((v): v is NonNullable<typeof v> => !!v)) ?? 'minus';
  let dr = ' Dr';
  let cr = ' Cr';
  if (drcrs.length > nums.length / 2) {
    negative = 'drcr';
    const sample = (re: RegExp) => drcrs.find((n) => re.test(n.drcr))?.drcr;
    dr = sample(/dr/i) ?? ' Dr';
    cr = sample(/cr/i) ?? ' Cr';
  }
  const dash = parsed.find((p) => p === 'dash') ? texts.find((t) => DASH.test(t.trim()))!.trim() : undefined;
  const writtenZero = nums.some((n) => n.value === 0);
  return { prefix, suffix, decimals, group, zero: dash ?? (writtenZero ? null : ''), negative, dr, cr };
}

// ---- reading the page ---------------------------------------------------------------------------

const DATE =
  /^(\d{1,2}[-/. ](\d{1,2}|[a-z]{3,9})[-/. ,]*\d{2,4}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|[a-z]{3,9}\.? \d{1,2},? \d{2,4})$/i;
export const isDateText = (s: string) => DATE.test(s.trim());

/** Heading words of each column, English and Hindi (whole words, so नाम is not नामे). */
const ROLE_WORDS: [LedgerCol, string[]][] = [
  ['balance', ['balance', 'bal', 'closing', 'running total', 'cumulative', 'शेष', 'बकाया', 'बैलेंस', 'बाकी']],
  [
    'debit',
    ['debit', 'debits', 'dr', 'withdrawal', 'withdrawals', 'payment', 'payments', 'paid', 'paid out', 'expense', 'expenses', 'expenditure', 'spent',
      'money out', 'amount out', 'cash out', 'outflow', 'issued', 'outgoing', 'नामे', 'डेबिट', 'खर्च', 'व्यय', 'भुगतान', 'निकासी'],
  ],
  [
    'credit',
    ['credit', 'credits', 'cr', 'deposit', 'deposits', 'receipt', 'receipts', 'received', 'income', 'money in', 'amount in', 'cash in', 'inflow',
      'incoming', 'जमा', 'क्रेडिट', 'प्राप्ति', 'आय', 'आमद'],
  ],
  ['date', ['date', 'dt', 'dated', 'txn date', 'value date', 'दिनांक', 'तारीख', 'तिथि']],
  ['text', ['particulars', 'description', 'narration', 'details', 'remarks', 'purpose', 'head', 'account', 'voucher', 'vch', 'reference', 'ref', 'item',
    'name', 'mode', 'विवरण', 'नाम', 'खाता', 'मद']],
];
const ROLE_RES: [LedgerCol, RegExp][] = ROLE_WORDS.map(([role, words]) => [role, new RegExp(`(^| )(${words.join('|')})( |$)`)]);
/** Headings that are a column on their own: "In" and "Out". */
const ALONE: Record<string, LedgerCol> = { in: 'credit', out: 'debit' };

function headerRole(text: string): LedgerCol | null {
  const t = text
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z\u0900-\u097f ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!t || t.length > 40) return null;
  if (ALONE[t]) return ALONE[t];
  for (const [role, re] of ROLE_RES) if (re.test(t)) return role;
  return null;
}

/** A column heading as shown in the panel: without "(₹)" and the like. */
export const shortLabel = (label: string | undefined) => (label ?? '').replace(/\s*\((₹|rs\.?|inr|\$|€|£|amount|amt\.?|in ₹)\)\s*/gi, ' ').trim();

const JUNK = /[|[\]_‘’'"`!:;{}]/;

/**
 * Text read from a scan, cleaned: table rules read as "|" at the ends, and letters read in
 * place of digits ("1,5O0.0O", "%1,500.00" for ₹). `cutLeft` and `cutRight` are the
 * characters dropped at each end.
 */
export function cleanScanText(raw: string): { text: string; cutLeft: number; cutRight: number } {
  let a = 0;
  let b = raw.length;
  while (a < b && (JUNK.test(raw[a]) || raw[a] === ' ')) a++;
  while (b > a && (JUNK.test(raw[b - 1]) || raw[b - 1] === ' ')) b--;
  let text = raw.slice(a, b);
  if (/\d/.test(text) && parseAmount(text) === null && !isDateText(text) && /^[%=₹$€£]?\s*[\dOolI|,. ]+$/.test(text)) {
    const base = text
      .replace(/^[%=]\s*/, '₹')
      .replace(/[Oo]/g, '0')
      .replace(/[lI|]/g, '1')
      .replace(/(?<=[\d,.])\s+(?=[\d,.])/g, '');
    // Separators misread: "1.500.00" and "1,500,00".
    for (const v of [base, base.replace(/\.(?=.*\.)/g, ','), base.replace(/,(\d{2})$/, '.$1')]) {
      if (parseAmount(v)) {
        text = v;
        break;
      }
    }
  }
  if (/\d/.test(text) && !isDateText(text) && parseAmount(text) === null) {
    const v = text.replace(/(?<=\d)[Oo]|[Oo](?=\d)/g, '0').replace(/(?<=\d)[lI|]|[lI|](?=\d)/g, '1');
    if (isDateText(v)) text = v;
  }
  return { text, cutLeft: a, cutRight: raw.length - b };
}

/**
 * The ways a number read from a scan may really be written. Recognition often reads the ₹
 * sign as a leading 2, 3 or 7 ("345.00" for ₹45.00) or as "1 "; which reading is right is
 * settled by the arithmetic of the ledger. The reading as recognised comes first.
 */
export function scanReadings(text: string): string[] {
  const out = parseAmount(text) ? [text] : [];
  const m = text.match(/^(?:[2-37]|[?zZF]|1\s)\s*(\d[\d,]*(?:\.\d+)?)$/);
  if (m && parseAmount(m[1])) out.push(`₹${m[1]}`);
  // Two readings run together ("1 1500.00"): the last one.
  const parts = text.split(/\s+/);
  if (parts.length === 2 && parseAmount(parts[1]) && !out.includes(parts[1])) out.push(parts[1]);
  return out.length ? out : [text];
}

/** Splits rebuilt lines into cells at gaps wider than about half a letter. */
export function cellsOf(lines: TextLine[], page: number, scanPage = false): LedgerCell[] {
  const cells: LedgerCell[] = [];
  for (const line of lines) {
    const scan = scanPage || line.fontName === 'ocr';
    let group: typeof line.segments = [];
    const flush = () => {
      if (!group.length) return;
      const first = group[0];
      const last = group[group.length - 1];
      const raw = line.text.slice(first.start, last.start + last.str.length);
      let text = raw.trim();
      if (text) {
        // Trailing spaces inside an item would make the cell look wider than its ink.
        const trail = last.str.length - last.str.trimEnd().length;
        let right = last.x + last.width - (trail ? (last.width * trail) / last.str.length : 0);
        const lead = first.str.length - first.str.trimStart().length;
        let x = first.x + (lead ? (first.width * lead) / first.str.length : 0);
        if (scan) {
          const clean = cleanScanText(text);
          const per = (right - x) / text.length;
          x += clean.cutLeft * per;
          right -= clean.cutRight * per;
          text = clean.text;
        }
        if (text) {
          cells.push({
            page, text, x, right, baseline: line.baseline, top: line.top, bottom: line.bottom,
            fontSize: line.fontSize, fontName: line.fontName, realFontName: line.realFontName, generic: line.generic,
            ...(scan ? { scan: true } : {}),
          });
        }
      }
      group = [];
    };
    for (const seg of line.segments) {
      const prev = group[group.length - 1];
      if (prev && seg.x - (prev.x + prev.width) > line.fontSize * 0.6) flush();
      group.push(seg);
    }
    flush();
  }
  return cells;
}

/**
 * Tilt of a scanned page (radians): the slope at which the cells' baselines line up best,
 * as rows of a table do. Straight pages give 0.
 */
export function skewOf(cells: LedgerCell[]): number {
  if (cells.length < 6) return 0;
  const tol = median(cells.map((c) => c.fontSize)) * 0.25;
  let best = 0;
  let bestScore = -1;
  for (let k = -30; k <= 30; k++) {
    const s = k * 0.002;
    const ys = cells.map((c) => c.baseline - s * center(c)).sort((a, b) => a - b);
    // Pairs of cells on the same line at this slope, closer pairs counting more: the true
    // slope lines the rows up tightest (a mere count ties over a range of slopes).
    let score = 0;
    for (let i = 0, j = 0; i < ys.length; i++) {
      while (ys[i] - ys[j] > tol) j++;
      for (let k = j; k < i; k++) score += 1 - (ys[i] - ys[k]) / tol;
    }
    // A straight page wins near-ties.
    score -= Math.abs(k) * 1e-6;
    if (score > bestScore) [best, bestScore] = [s, score];
  }
  return best;
}

/** A cell of a page tilted by `skew`, turned straight (the real place is kept as its ink). */
function straighten(c: LedgerCell, skew: number): LedgerCell {
  const dx = skew * c.baseline;
  const dy = -skew * center(c);
  return {
    ...c,
    x: c.x + dx,
    right: c.right + dx,
    baseline: c.baseline + dy,
    top: c.top + dy,
    bottom: c.bottom + dy,
    ink: { x: c.x, right: c.right, baseline: c.baseline, top: c.top, bottom: c.bottom },
  };
}

/** A table cell of a scanned page to read again on its own, in page (view) coordinates. */
export interface ReadArea {
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  /** Look of the text around it (for the word that is read). */
  realFontName?: string;
  generic: string;
}

/**
 * Amount cells of a scanned table that are worth reading again one by one, digits only:
 * cells where the first reading found nothing, or something with more than one reading.
 * Reading a whole page often skips numbers next to a ₹ sign; a single cell is read far better.
 */
export function amountCellsToReread(page: LedgerPageInput): ReadArea[] {
  let cells = cellsOf(page.lines, page.index, true);
  if (cells.length < 6) return [];
  const skew = skewOf(cells);
  if (skew) cells = cells.map((c) => straighten(c, skew));
  const isNum = (c: LedgerCell) => !isDateText(c.text) && parseAmount(c.text) !== null;
  const sizes = cells.map((c) => c.fontSize).sort((a, b) => a - b);
  const fs = sizes[Math.floor(sizes.length * 0.75)];
  const tol = Math.max(1.5, fs * 0.3);
  // Columns: numbers (and dashes) lined up at their right edge, centre or left edge; a dash a
  // little off its numbers is the same column.
  const clusters = numberColumns(cells.filter(isNum), tol).filter((cl) => cl.cells.length >= 2);
  const cols: { left: number; right: number; count: number; align: ColumnAlign }[] = [];
  for (const cl of clusters) {
    const nums = cl.cells.filter((c) => parseAmount(c.text) !== 'dash');
    const left = nums.length ? Math.min(...nums.map((c) => c.x)) : cl.left - fs * 2;
    const right = nums.length ? (cl.align === 'right' ? median(nums.map((c) => c.right)) : Math.max(...nums.map((c) => c.right))) : cl.right + fs * 2;
    const near = cols.find((k) => left < k.right + fs && k.left < right + fs);
    if (near) {
      if (nums.length) [near.left, near.right] = [Math.min(near.left, left), Math.max(near.right, right)];
      near.count += cl.cells.length;
    } else cols.push({ left, right, count: cl.cells.length, align: cl.align });
  }
  const columns = cols
    .filter((k) => k.count >= 3)
    .map((k) => {
      // Room for numbers longer than any read: to the left, or both ways for centred ones.
      const grow = Math.max((k.right - k.left) * 0.35, fs * 1.5);
      return { left: k.left - grow, right: k.right + (k.align === 'right' ? tol : grow) };
    });
  if (!columns.length) return [];
  const colOf = (c: LedgerCell) => columns.findIndex((k) => center(c) >= k.left && center(c) <= k.right);
  const rows = rowsOf(cells).filter((row) => row.some((c) => isDateText(c.text)) || row.some((c) => isNum(c) && colOf(c) >= 0));
  if (rows.length < 3) return [];
  const areas: ReadArea[] = [];
  for (const row of rows) {
    const baseline = median(row.map((c) => c.baseline));
    columns.forEach((k, i) => {
      const here = row.filter((c) => colOf(c) === i);
      if (here.length === 1 && isNum(here[0]) && scanReadings(here[0].text).length === 1) return;
      const top = baseline - fs * 1.3;
      const height = fs * 1.65;
      const at = unskew({ skews: { [page.index]: skew } }, page.index, (k.left + k.right) / 2, top + height / 2);
      const like = here[0] ?? row[0];
      areas.push({
        x: at.x - (k.right - k.left) / 2, y: at.y - height / 2, width: k.right - k.left, height, fontSize: fs,
        realFontName: like.realFontName, generic: like.generic,
      });
    });
  }
  return areas;
}

/**
 * Recognised words of a page with the cells read again put in: a new reading that is a
 * number replaces the words in its cell; an empty or unusable one keeps what was there.
 */
export function mergeCellReadings(
  items: RawTextItem[],
  areas: ReadArea[],
  reads: ({ text: string; x: number; width: number; baseline: number } | null)[],
): RawTextItem[] {
  const decimalsSeen = items
    .map((it) => parseAmount(cleanScanText(it.str).text))
    .filter((a): a is ParsedAmount => !!a && a !== 'dash')
    .map((a) => a.decimals);
  const usual = decimalsSeen.length ? median(decimalsSeen) : 0;
  let out = [...items];
  areas.forEach((a, i) => {
    const r = reads[i];
    if (!r) return;
    const text = cleanScanText(r.text).text;
    const reading = scanReadings(text).map(parseAmount).find((p): p is ParsedAmount => !!p && p !== 'dash');
    // A stray mark read as "2" in a column of amounts with paise is not a number.
    if (!reading || (usual > 0 && reading.decimals !== usual)) return;
    out = out.filter((it) => {
      const cx = it.x + it.width / 2;
      const inside = cx >= a.x && cx <= a.x + a.width && it.baseline >= a.y && it.baseline <= a.y + a.height + 1;
      return !(inside && /[\d\-–%₹]/.test(it.str));
    });
    out.push({
      str: text, x: r.x, width: r.width, baseline: r.baseline, fontSize: a.fontSize, fontName: 'ocr',
      realFontName: a.realFontName, generic: a.generic, ascent: 0.95, descent: -0.3, angle: 0,
    });
  });
  return out;
}

/** A point of a straightened page back on the tilted page. */
export function unskew(l: Pick<Ledger, 'skews'>, page: number, x: number, y: number): { x: number; y: number } {
  const s = l.skews[page] ?? 0;
  return s ? { x: x - s * y, y: y + s * x } : { x, y };
}

function rowsOf(cells: LedgerCell[]): LedgerCell[][] {
  const sorted = [...cells].sort((a, b) => a.baseline - b.baseline || a.x - b.x);
  const rows: LedgerCell[][] = [];
  for (const c of sorted) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(c.baseline - row[0].baseline) <= Math.min(c.fontSize, row[0].fontSize) * 0.35) row.push(c);
    else rows.push([c]);
  }
  rows.forEach((r) => r.sort((a, b) => a.x - b.x));
  return rows;
}

const isNumeric = (c: LedgerCell) => {
  const p = parseAmount(c.text);
  return p !== null;
};

interface Layout {
  roles: Partial<Record<LedgerCol, LedgerCell>>;
  places: Partial<Record<LedgerCol, ColumnPlace>>;
  pages: number[];
  /** The headings as the document writes them. */
  labels: Partial<Record<LedgerCol, string>>;
}

const median = (v: number[]) => {
  if (!v.length) return NaN;
  const s = [...v].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

type ColumnAlign = 'right' | 'center' | 'left';

/** A column of numbers: where they line up, and the room they take. */
interface NumberColumn {
  align: ColumnAlign;
  /** The right edge, centre or left edge the numbers share. */
  at: number;
  left: number;
  right: number;
  cells: LedgerCell[];
}

const anchorAt = (c: { x: number; right: number }, align: ColumnAlign) => (align === 'right' ? c.right : align === 'left' ? c.x : (c.x + c.right) / 2);

function makeColumn(align: ColumnAlign, cells: LedgerCell[]): NumberColumn {
  const at = median(cells.map((c) => anchorAt(c, align)));
  if (align === 'center') {
    const half = Math.max(...cells.map((c) => (c.right - c.x) / 2));
    return { align, at, left: at - half, right: at + half, cells };
  }
  return {
    align,
    at,
    left: align === 'left' ? at : Math.min(...cells.map((c) => c.x)),
    right: align === 'right' ? at : Math.max(...cells.map((c) => c.right)),
    cells,
  };
}

/**
 * Groups numbers into columns: numbers that end, sit centred or start at the same place.
 * The groupings that hold the most numbers win; right-aligned on a tie (numbers that are all
 * as wide line up every way).
 */
function numberColumns(cells: LedgerCell[], tol = 1.5): NumberColumn[] {
  const candidates: NumberColumn[] = [];
  for (const align of ['right', 'center', 'left'] as const) {
    const sorted = [...cells].sort((a, b) => anchorAt(a, align) - anchorAt(b, align));
    let group: LedgerCell[] = [];
    for (const c of sorted) {
      if (group.length && anchorAt(c, align) - anchorAt(group[group.length - 1], align) > tol) {
        candidates.push(makeColumn(align, group));
        group = [];
      }
      group.push(c);
    }
    if (group.length) candidates.push(makeColumn(align, group));
  }
  const order: Record<ColumnAlign, number> = { right: 0, center: 1, left: 2 };
  candidates.sort((a, b) => b.cells.length - a.cells.length || order[a.align] - order[b.align]);
  const used = new Set<LedgerCell>();
  const out: NumberColumn[] = [];
  for (const cand of candidates) {
    const free = cand.cells.filter((c) => !used.has(c));
    if (!free.length || free.length < cand.cells.length / 2) continue;
    for (const c of free) used.add(c);
    out.push(makeColumn(cand.align, free));
  }
  return out;
}

const placeAnchor = (p: ColumnPlace) => (p.align === 'right' ? p.right : p.align === 'left' ? p.left : (p.left + p.right) / 2);

/** The place an amount column's new numbers go: right-aligned, centred or left-aligned like the old ones. */
const placeOf = (col: NumberColumn): ColumnPlace => ({ right: col.right, left: col.left, align: col.align });

/** Where each amount column of a layout ends, from the numbers below its header. */
function placeColumns(layout: Layout, numbers: LedgerCell[], dashes: LedgerCell[]) {
  const amountRoles = AMOUNT_COLS.filter((r) => layout.roles[r]).sort((a, b) => center(layout.roles[a]!) - center(layout.roles[b]!));
  const scan = numbers.some((c) => c.scan);
  const tol = scan ? Math.max(1.5, median(numbers.map((c) => c.fontSize)) * 0.3) : 1.5;
  const clusters = numberColumns(numbers, tol).filter((c) => c.cells.length >= Math.max(2, numbers.length * 0.04));
  amountRoles.forEach((role, k) => {
    const h = layout.roles[role]!;
    const next = amountRoles[k + 1] ? layout.roles[amountRoles[k + 1]]! : null;
    const prev = amountRoles[k - 1] ? layout.roles[amountRoles[k - 1]]! : null;
    const fits = clusters.filter((c) =>
      c.align === 'right'
        ? c.right > center(h) - 2 && (!next || c.right < next.x + 2) && (!prev || c.right > prev.right + 2)
        : // Centred or left-aligned numbers: under the heading, between its neighbours.
          c.right > h.x - 2 && c.left < h.right + 2 && (!next || (c.left + c.right) / 2 < next.x) && (!prev || (c.left + c.right) / 2 > prev.right),
    );
    const best = fits.sort((a, b) => b.cells.length - a.cells.length)[0];
    layout.places[role] = best ? placeOf(best) : { right: h.right, left: h.x, align: 'right' };
  });
  // Dashes for zero sit inside a right-aligned column but not always flush with the numbers.
  for (const role of amountRoles) {
    const place = layout.places[role]!;
    if (place.align !== 'right') continue;
    const prevRight = Math.max(-Infinity, ...amountRoles.filter((r) => layout.places[r]!.right < place.right).map((r) => layout.places[r]!.right));
    const own = dashes.filter((d) => d.right <= place.right + 2 && d.right > prevRight + 2);
    if (own.length) place.dashRight = median(own.map((d) => d.right));
  }
}

const center = (c: { x: number; right: number }) => (c.x + c.right) / 2;

/** The amount column a number belongs to in a layout, if any. */
function amountColumn(layout: Layout, c: LedgerCell, dash: boolean): AmountCol | null {
  const roles = AMOUNT_COLS.filter((r) => layout.places[r]).sort((a, b) => layout.places[a]!.right - layout.places[b]!.right);
  if (!roles.length) return null;
  if (dash) {
    // A dash stands under its column's numbers, not far left of them (in a column of its own).
    let prev = -Infinity;
    for (const r of roles) {
      const p = layout.places[r]!;
      if (c.right <= p.right + 2 && c.right > Math.max(prev + 2, p.left - c.fontSize * 3)) return r;
      prev = p.right;
    }
    return null;
  }
  let best: AmountCol | null = null;
  let dist = Infinity;
  for (const r of roles) {
    const p = layout.places[r]!;
    const d = Math.abs(placeAnchor(p) - anchorAt(c, p.align));
    if (d < dist) [best, dist] = [r, d];
  }
  return dist <= Math.max(3, c.fontSize * 0.5) ? best : null;
}

interface PageRows {
  page: number;
  pageId: string;
  layout: Layout;
  rows: { baseline: number; cells: Partial<Record<LedgerCol, LedgerCell>>; others: LedgerCell[] }[];
}

interface PageEntry {
  input: LedgerPageInput;
  rows: LedgerCell[][];
  /** Rows up to this index are above the table (its heading and what is over it). */
  header: number;
  /** Rows from this index on are below the table. */
  end: number;
  layout: Layout | null;
}

/** Finds a ledger in the pages' text, or null when there is none. */
export function detectLedger(pages: LedgerPageInput[]): Ledger | null {
  const skews: Record<number, number> = {};
  const perPage: PageEntry[] = pages.map((input) => {
    let cells = cellsOf(input.lines, input.index, input.scan);
    const skew = cells.some((c) => c.scan) ? skewOf(cells) : 0;
    if (skew) {
      skews[input.index] = skew;
      cells = cells.map((c) => straighten(c, skew));
    }
    const rows = rowsOf(cells);
    return { input, rows, header: -1, end: rows.length, layout: null };
  });
  const byHeadings = layoutsFromHeadings(perPage);
  let ledger = byHeadings.length ? buildLedger(perPage, false) : null;
  if (!ledger || !ledger.hasBalance) {
    // Headings the tool does not know (or none), or none for the balance: the columns follow
    // from the arithmetic. Numbers that add up as running balances beat headings without one.
    const byWords = ledger;
    for (const p of perPage) {
      p.header = -1;
      p.end = p.rows.length;
      p.layout = null;
    }
    const inferred = inferLayouts(perPage);
    const byNumbers = inferred.length ? buildLedger(perPage, true) : null;
    ledger = byWords && !byNumbers?.hasBalance ? byWords : byNumbers;
  }
  if (ledger) ledger.skews = skews;
  return ledger;
}

/** Layouts from heading rows with known words (Date, Debit, Credit, Balance, जमा, नामे…). */
function layoutsFromHeadings(perPage: PageEntry[]): Layout[] {
  const layouts: Layout[] = [];

  // 1. Header rows: words such as Date, Debit, Credit, Balance over the columns.
  for (const p of perPage) {
    const { input, rows } = p;
    let header = -1;
    let layout: Layout | null = null;
    for (let r = 0; r < rows.length && header < 0; r++) {
      const row = rows[r];
      if (row.some(isNumeric)) continue;
      const roles: Layout['roles'] = {};
      for (const c of row) {
        const role = headerRole(c.text);
        if (role && !roles[role]) roles[role] = c;
      }
      const amounts = AMOUNT_COLS.filter((a) => roles[a]).length;
      const words = Object.keys(roles).length;
      if (amounts >= 2 || (amounts === 1 && words >= 2) || (roles.balance && words === 1 && row.length <= 2)) {
        header = r;
        const labels: Layout['labels'] = {};
        for (const [k, c] of Object.entries(roles)) labels[k as LedgerCol] = c!.text;
        layout = { roles, places: {}, pages: [input.index], labels };
      }
    }
    if (layout) {
      // A header repeated on every page is the same layout.
      const same = layouts.find(
        (l) =>
          Object.keys(l.roles).join() === Object.keys(layout!.roles).join() &&
          (Object.keys(l.roles) as LedgerCol[]).every((k) => Math.abs(center(l.roles[k]!) - center(layout!.roles[k]!)) < 6),
      );
      if (same) {
        same.pages.push(input.index);
        layout = same;
      } else layouts.push(layout);
    }
    p.header = header;
    p.layout = layout;
  }
  if (!layouts.length) return [];

  // 2. Where each layout's columns are, from the numbers under its headers.
  for (const l of layouts) {
    const numbers: LedgerCell[] = [];
    const dashes: LedgerCell[] = [];
    for (const p of perPage) {
      if (p.layout !== l) continue;
      p.rows.slice(p.header + 1).forEach((row) =>
        row.forEach((c) => {
          const a = parseAmount(c.text);
          if (a === 'dash') dashes.push(c);
          else if (a && c.x > l.roles[AMOUNT_COLS.find((r) => l.roles[r])!]!.x - 200) numbers.push(c);
        }),
      );
    }
    placeColumns(l, numbers, dashes);
  }

  // 3. Pages without a header take the layout whose columns their numbers line up with.
  let prevLayout: Layout | null = null;
  for (const p of perPage) {
    if (p.layout) {
      prevLayout = p.layout;
      continue;
    }
    const numbers = p.rows.flat().filter((c) => {
      const a = parseAmount(c.text);
      return a && a !== 'dash';
    });
    if (!numbers.length) continue;
    let best: Layout | null = null;
    let bestScore = 0;
    for (const l of layouts) {
      const score = numbers.filter((c) => amountColumn(l, c, false)).length + (l === prevLayout ? 0.5 : 0);
      if (score > bestScore) [best, bestScore] = [l, score];
    }
    if (best && bestScore >= Math.max(1, numbers.length * 0.5)) {
      p.layout = best;
      best.pages.push(p.input.index);
      prevLayout = best;
    }
  }
  return layouts;
}

/**
 * Whether some reading of a line's numbers makes the balance move by credit minus debit
 * ('moved' when it really moved). Each argument lists the readings of one number.
 */
function fits(now: number[], before: number[], credit: number[], debit: number[], sign: number): false | 'same' | 'moved' {
  for (const n of now)
    for (const b of before)
      for (const c of credit)
        for (const d of debit)
          if (n - b === sign * (c - d)) return c - d !== 0 ? 'moved' : 'same';
  return false;
}

/**
 * Layouts found from the numbers alone, for headings the tool does not know: the numbers
 * are grouped into columns by where they end, and the balance column is the one that
 * changes by the amounts of the other columns on (nearly) every line. Without a balance,
 * columns whose last number is the sum of the ones above are taken as amounts with a total.
 */
function inferLayouts(perPage: PageEntry[]): Layout[] {
  const amountOf = (c: LedgerCell) => (isDateText(c.text) ? null : parseAmount(c.text));
  const numbers = perPage.flatMap((p) => p.rows.flat()).filter((c) => {
    const a = amountOf(c);
    return a !== null && a !== 'dash';
  });
  if (numbers.length < 4) return [];
  const fs = median(numbers.map((c) => c.fontSize));
  const tol = numbers.some((c) => c.scan) ? Math.max(1.5, fs * 0.3) : 1.5;
  // Dashes count towards a column: a credit column may have a single amount among its dashes.
  const dashCells = perPage.flatMap((p) => p.rows.flat()).filter((c) => amountOf(c) === 'dash');
  const isNumber = (c: LedgerCell) => amountOf(c) !== 'dash';
  const clusters = numberColumns([...numbers, ...dashCells], tol).filter((c) => c.cells.some(isNumber));
  const biggest = Math.max(...clusters.map((c) => c.cells.length));
  const cols = clusters
    .filter((c) => c.cells.length >= Math.max(3, biggest * 0.15))
    // The room the numbers take (a dash is narrower than any of them).
    .map((c) => (c.align === 'center' ? makeColumn('center', c.cells.filter(isNumber)) : c))
    .map((c) => ({ ...c, left: Math.min(c.left, ...c.cells.filter(isNumber).map((x) => x.x)) }))
    .sort((a, b) => a.right - b.right)
    .slice(-8);
  if (!cols.length) return [];
  const columnOf = (c: LedgerCell, dash: boolean) => {
    if (dash) {
      // A dash stands under its column's numbers (right-aligned or centred), not far left of them.
      let prev = -Infinity;
      for (let k = 0; k < cols.length; k++) {
        if (c.right <= cols[k].right + tol + 1 && c.right > Math.max(prev + 2, cols[k].left - fs * 3)) return k;
        prev = cols[k].right;
      }
      return -1;
    }
    let best = -1;
    let dist = Infinity;
    cols.forEach((k, i) => {
      const d = Math.abs(k.at - anchorAt(c, k.align));
      if (d < dist) [best, dist] = [i, d];
    });
    return dist <= tol * 2 ? best : -1;
  };

  // Every line with numbers in those columns, in reading order over the pages; a number
  // read from a scan may have more than one reading.
  type Line = { p: PageEntry; r: number; v: (ParsedAmount[] | null)[] };
  const lines: Line[] = [];
  const dashes: { k: number; c: LedgerCell }[] = [];
  const zero: ParsedAmount = { value: 0, decimals: 0, prefix: '', suffix: '', negative: null, group: 'short', drcr: '' };
  for (const p of perPage) {
    p.rows.forEach((row, r) => {
      const v: Line['v'] = cols.map(() => null);
      let n = 0;
      for (const c of row) {
        const a = amountOf(c);
        if (a === null) continue;
        const k = columnOf(c, a === 'dash');
        if (k < 0 || v[k] !== null) continue;
        const readings = c.scan ? scanReadings(c.text).map(parseAmount) : [a];
        v[k] = readings.map((x) => (x === 'dash' || !x ? zero : x));
        if (a === 'dash') dashes.push({ k, c });
        n++;
      }
      if (n) lines.push({ p, r, v });
    });
  }
  if (lines.length < 3) return [];
  const decimals = Math.max(0, ...lines.flatMap((l) => l.v.flatMap((x) => (x ? x.map((y) => y.decimals) : [0]))));
  const V = lines.map((l) => l.v.map((x) => (x === null ? null : x.map((y) => toMinor(y.value, decimals)))));
  const ZERO = [0];

  // The balance column b moves by credit c minus debit d (either may be missing).
  const K = cols.length;
  let best: { b: number; d: number; c: number; score: number } | null = null;
  for (let b = 0; b < K; b++) {
    for (let d = -1; d < K; d++) {
      for (let c = -1; c < K; c++) {
        if (d === c || b === d || b === c || (d >= 0 && c >= 0 && d > c)) continue;
        for (const s of [1, -1]) {
          let checkable = 0;
          let matches = 0;
          let moving = 0;
          for (let i = 1; i < V.length; i++) {
            const now = V[i][b];
            const before = V[i - 1][b];
            if (now === null || before === null) continue;
            checkable++;
            const fit = fits(now, before, c >= 0 ? V[i][c] ?? ZERO : ZERO, d >= 0 ? V[i][d] ?? ZERO : ZERO, s);
            if (fit) {
              matches++;
              if (fit === 'moved') moving++;
            }
          }
          if (moving < 2 || matches < checkable * 0.6) continue;
          const score = matches * 10 + (d >= 0 && c >= 0 ? 3 : 0) + b / K;
          if (!best || score > best.score) best = { b, d, c, score };
        }
      }
    }
  }
  const roles: Partial<Record<AmountCol, number>> = {};
  if (best) {
    roles.balance = best.b;
    if (best.d >= 0) roles.debit = best.d;
    if (best.c >= 0) roles.credit = best.c;
  } else {
    // No running balance: columns whose last number is the total of the ones above.
    const last = V.length - 1;
    const totals: number[] = [];
    for (let k = 0; k < K; k++) {
      const t = V[last][k];
      if (t === null) continue;
      const entries = V.slice(0, last).map((v) => v[k]?.[0] ?? 0);
      const sum = entries.reduce((a, b) => a + b, 0);
      if (entries.filter((x) => x !== 0).length >= 2 && t.includes(sum)) totals.push(k);
    }
    if (!totals.length || totals.length > 2) return [];
    roles.debit = totals[0];
    if (totals.length === 2) roles.credit = totals[1];
  }

  // Headings over the columns, in whatever words the document uses.
  const first = lines[0];
  const fp = first.p;
  const words = (c: LedgerCell) => amountOf(c) === null && !isDateText(c.text) && /\p{L}/u.test(c.text);
  const firstBaseline = median(fp.rows[first.r].map((c) => c.baseline));
  const labelAbove = (span: { left: number; right: number }): LedgerCell | null => {
    for (let r = first.r - 1; r >= Math.max(0, first.r - 4); r--) {
      // Less than a line above the first entry is a line of that entry (a description over two lines).
      if (firstBaseline - median(fp.rows[r].map((c) => c.baseline)) < fs * 1.05) continue;
      const hit = fp.rows[r].find((c) => words(c) && center(c) >= span.left - 8 && center(c) <= span.right + 8);
      if (hit) return hit;
    }
    return null;
  };
  const synth = (span: { left: number; right: number }, text: string): LedgerCell => ({
    page: fp.input.index, text, x: span.left, right: span.right, baseline: 0, top: 0, bottom: 0, fontSize: fs, fontName: '', generic: 'sans-serif',
  });
  const layout: Layout = { roles: {}, places: {}, pages: [], labels: {} };
  for (const role of AMOUNT_COLS) {
    const k = roles[role];
    if (k === undefined) continue;
    const label = labelAbove(cols[k]);
    layout.roles[role] = label ?? synth(cols[k], role);
    if (label) layout.labels[role] = label.text;
    const own = dashes.filter((x) => x.k === k).map((x) => x.c.right);
    // Dashes in a right-aligned column are not always flush with its numbers.
    layout.places[role] = { ...placeOf(cols[k]), ...(own.length && cols[k].align === 'right' ? { dashRight: median(own) } : {}) };
  }
  // Dates and descriptions: the cells left of the amounts on the table's lines.
  const firstAmountLeft = Math.min(...Object.values(layout.places).map((p) => p!.left));
  const tableRows = lines.map((l) => l.p.rows[l.r]);
  for (const [role, test] of [
    ['date', (c: LedgerCell) => isDateText(c.text)],
    ['text', words],
  ] as [LedgerCol, (c: LedgerCell) => boolean][]) {
    const found = tableRows.flatMap((row) => row.filter((c) => test(c) && c.right <= firstAmountLeft + 1));
    if (found.length < 2) continue;
    const span = { left: median(found.map((c) => c.x)), right: median(found.map((c) => c.right)) };
    const label = labelAbove(span);
    layout.roles[role] = label ?? synth(span, role);
    if (label) layout.labels[role] = label.text;
  }
  // The table's lines on each page.
  for (const p of perPage) {
    const own = lines.filter((l) => l.p === p).map((l) => l.r);
    if (!own.length) continue;
    p.layout = layout;
    p.header = Math.min(...own) - 1;
    p.end = Math.max(...own) + 1;
    layout.pages.push(p.input.index);
  }
  return [layout];
}

/**
 * For numbers read from a scan, picks the reading (see scanReadings) under which the running
 * balance adds up from line to line, and writes it into the cells. A path through the
 * readings of the balance column is chosen that fits the most lines (Viterbi), preferring
 * readings as recognised; then each line's amounts take the readings that fit it.
 */
function repairScanReadings(rows: LedgerRow[]) {
  type Opt = { text: string; v: number; alt: number };
  const readingsOf = (c: LedgerCell | undefined) => (c ? (c.scan ? scanReadings(c.text) : [c.text]) : []);
  const all = rows.flatMap((r) => AMOUNT_COLS.flatMap((k) => readingsOf(r.cells[k])));
  const decimals = Math.max(
    0,
    ...all.map((t) => {
      const a = parseAmount(t);
      return a && a !== 'dash' ? a.decimals : 0;
    }),
  );
  const opts = (c: LedgerCell | undefined): Opt[] => {
    if (!c) return [{ text: '', v: 0, alt: 0 }];
    const out: Opt[] = [];
    readingsOf(c).forEach((text, alt) => {
      const a = parseAmount(text);
      if (a) out.push({ text, v: a === 'dash' ? 0 : toMinor(a.value, decimals), alt });
    });
    return out;
  };
  const set = (r: LedgerRow, col: AmountCol, text: string) => {
    const c = r.cells[col];
    if (c && text && c.text !== text) c.text = text;
  };
  const chain = rows.filter((r) => r.cells.balance && opts(r.cells.balance).length);
  if (chain.length >= 2) {
    let best: { score: number; pick: number[]; sign: number } | null = null;
    for (const sign of [1, -1]) {
      const B = chain.map((r) => opts(r.cells.balance));
      let score = B[0].map((o) => -0.01 * o.alt);
      const back: number[][] = [];
      for (let i = 1; i < chain.length; i++) {
        const C = opts(chain[i].cells.credit);
        const D = opts(chain[i].cells.debit);
        const next = B[i].map(() => -Infinity);
        const from = B[i].map(() => 0);
        B[i].forEach((now, a) => {
          B[i - 1].forEach((prev, b) => {
            const ok = C.some((c) => D.some((d) => now.v - prev.v === sign * (c.v - d.v)));
            const s = score[b] + (ok ? 1 : 0) - 0.01 * now.alt;
            if (s > next[a]) [next[a], from[a]] = [s, b];
          });
        });
        back.push(from);
        score = next;
      }
      let end = score.indexOf(Math.max(...score));
      const total = score[end];
      const pick = [end];
      for (let i = back.length - 1; i >= 0; i--) {
        end = back[i][end];
        pick.unshift(end);
      }
      if (!best || total > best.score) best = { score: total, pick, sign };
    }
    const chosen = chain.map((r, i) => opts(r.cells.balance)[best!.pick[i]]);
    chain.forEach((r, i) => {
      set(r, 'balance', chosen[i].text);
      // The first line has no balance before it: a reading that starts the book from nothing
      // (an opening line) is the likely one; when none does, the readings stay as recognised.
      const before = i ? chosen[i - 1].v : 0;
      let pair: [Opt, Opt] | null = null;
      for (const c of opts(r.cells.credit))
        for (const d of opts(r.cells.debit))
          if (chosen[i].v - before === best!.sign * (c.v - d.v) && (!pair || c.alt + d.alt < pair[0].alt + pair[1].alt)) pair = [c, d];
      if (pair) {
        set(r, 'credit', pair[0].text);
        set(r, 'debit', pair[1].text);
      }
    });
  }
  // Totals at the end: the reading that is the sum of the lines above it.
  for (let i = rows.length - 1; i >= Math.max(1, rows.length - 2); i--) {
    for (const col of ['debit', 'credit'] as const) {
      const c = rows[i].cells[col];
      if (!c?.scan) continue;
      const sum = rows.slice(0, i).reduce((s, r) => s + (opts(r.cells[col])[0]?.v ?? 0), 0);
      const hit = opts(c).find((o) => o.v === sum);
      if (hit) set(rows[i], col, hit.text);
    }
  }
}

/** The ledger from the pages' layouts: rows, the halves of split sheets, totals, formats. */
function buildLedger(perPage: PageEntry[], inferred: boolean): Ledger | null {
  // 4. Rows: every line with at least one amount in a column.
  const pageRows: PageRows[] = [];
  for (const p of perPage) {
    if (!p.layout) continue;
    const l = p.layout;
    const firstAmountX = Math.min(...AMOUNT_COLS.filter((r) => l.places[r]).map((r) => l.places[r]!.left));
    const rows: PageRows['rows'] = [];
    for (const row of p.rows.slice(p.header + 1, p.end)) {
      const cells: Partial<Record<LedgerCol, LedgerCell>> = {};
      const others: LedgerCell[] = [];
      let amounts = 0;
      for (const c of row) {
        const a = parseAmount(c.text);
        const col = a ? amountColumn(l, c, a === 'dash') : null;
        if (col && !cells[col]) {
          cells[col] = c;
          amounts++;
        } else if (!cells.date && isDateText(c.text) && c.right <= firstAmountX + 1) cells.date = c;
        else others.push(c);
      }
      if (!amounts) continue;
      const text = others.filter((c) => c.right <= firstAmountX + 1);
      if (text.length) {
        cells.text = { ...text[0], text: text.map((c) => c.text).join(' '), right: text[text.length - 1].right };
      }
      rows.push({ baseline: row[0].baseline, cells, others });
    }
    if (rows.length) pageRows.push({ page: p.input.index, pageId: p.input.id, layout: l, rows });
  }

  // 5. Join the halves of a split sheet, or take the pages as they are.
  const hasAll = (l: Layout) => (l.roles.debit || l.roles.credit) && l.roles.balance;
  const main = pageRows.filter((p) => p.layout.roles.debit || p.layout.roles.credit);
  const balanceOnly = pageRows.filter((p) => !p.layout.roles.debit && !p.layout.roles.credit && p.layout.roles.balance);
  const mainRows = main.flatMap((p) => p.rows.map((r) => ({ p, r })));
  if (mainRows.length < 3) return null;
  const allInOne = main.every((p) => hasAll(p.layout));
  const balRows = balanceOnly.flatMap((p) => p.rows.map((r) => ({ p, r })));
  const split = !allInOne && balRows.length === mainRows.length && balRows.length > 0;

  const rows: LedgerRow[] = mainRows.map(({ p, r }, index) => {
    const cells = { ...r.cells };
    let balancePage: number | null = allInOne ? p.page : null;
    let balanceBaseline: number | null = allInOne ? r.baseline : null;
    const places: LedgerRow['places'] = { ...p.layout.places };
    const ids: LedgerRow['ids'] = {};
    const id = (page: PageRows, col: LedgerCol, baseline: number) => `${page.pageId}:${col}:${Math.round(baseline * 10)}`;
    for (const col of ['date', 'text', 'debit', 'credit'] as LedgerCol[]) if (p.layout.roles[col] || cells[col]) ids[col] = id(p, col, r.baseline);
    if (allInOne) ids.balance = id(p, 'balance', r.baseline);
    if (split) {
      const b = balRows[index];
      cells.balance = b.r.cells.balance;
      balancePage = b.p.page;
      balanceBaseline = b.r.baseline;
      places.balance = b.p.layout.places.balance;
      ids.balance = id(b.p, 'balance', b.r.baseline);
    }
    if (!cells.date && p.layout.roles.date) {
      // The date column's place, from the dates of the page.
      const dates = p.rows.map((x) => x.cells.date).filter((d): d is LedgerCell => !!d);
      if (dates.length) {
        const rights = dates.map((d) => d.right);
        const lefts = dates.map((d) => d.x);
        const spread = (v: number[]) => Math.max(...v) - Math.min(...v);
        places.date = spread(rights) < spread(lefts) ? { right: median(rights), left: median(lefts), align: 'right' } : { right: median(rights), left: median(lefts), align: 'left' };
      }
    }
    return { index, kind: 'entry', cells, mainPage: p.page, balancePage, baseline: r.baseline, balanceBaseline, places, ids };
  });
  // Date column alignment for rows that have a date.
  for (const row of rows) {
    if (row.places.date || !row.cells.date) continue;
    const same = rows.filter((r) => r.mainPage === row.mainPage && r.cells.date).map((r) => r.cells.date!);
    const spread = (v: number[]) => Math.max(...v) - Math.min(...v);
    const rights = same.map((d) => d.right);
    const lefts = same.map((d) => d.x);
    row.places.date = { right: median(rights), left: median(lefts), align: same.length > 1 && spread(rights) < spread(lefts) ? 'right' : 'left' };
  }

  // Numbers read from a scan: the readings under which the balances add up.
  if (rows.some((r) => Object.values(r.cells).some((c) => c?.scan))) repairScanReadings(rows);

  // 6. Number formats and the values written in the PDF.
  const textsOf = (col: AmountCol) => rows.map((r) => r.cells[col]?.text).filter((t): t is string => !!t);
  const formats = { debit: inferFormat(textsOf('debit')), credit: inferFormat(textsOf('credit')), balance: inferFormat(textsOf('balance')) };
  // On a scan a ₹ sign is often lost in reading (never added): a column where a good share of
  // the numbers has one writes it.
  if (rows.some((r) => Object.values(r.cells).some((c) => c?.scan))) {
    for (const col of AMOUNT_COLS) {
      if (formats[col].prefix) continue;
      const prefixes = textsOf(col)
        .map(parseAmount)
        .filter((p): p is ParsedAmount => !!p && p !== 'dash')
        .map((p) => p.prefix);
      const withSign = prefixes.filter(Boolean);
      if (withSign.length && withSign.length >= prefixes.length * 0.25) formats[col].prefix = inferFormat(withSign.map((p) => `${p}1`)).prefix;
    }
  }
  // A balance of zero is written out unless the column uses a dash for it.
  if (formats.balance.zero === '') formats.balance.zero = null;
  const decimals = Math.max(formats.debit.decimals, formats.credit.decimals, formats.balance.decimals, 0);
  const valueOf = (c: LedgerCell | undefined): number | null => {
    if (!c) return null;
    const p = parseAmount(c.text);
    if (p === 'dash') return 0;
    return p ? toMinor(p.value, decimals) : null;
  };
  const original: Record<string, number> = {};
  for (const r of rows) for (const col of AMOUNT_COLS) if (r.ids[col] && r.cells[col]) original[r.ids[col]!] = valueOf(r.cells[col]) ?? 0;

  // 7. Totals at the end, and an opening balance line at the start.
  const hasBalance = rows.some((r) => r.cells.balance);
  const sum = (col: 'debit' | 'credit', upTo: number) => rows.slice(0, upTo).filter((r) => r.kind === 'entry').reduce((s, r) => s + (valueOf(r.cells[col]) ?? 0), 0);
  for (let i = rows.length - 1; i >= Math.max(1, rows.length - 4); i--) {
    const r = rows[i];
    const label = [r.cells.text?.text, r.cells.date?.text].join(' ');
    const dr = valueOf(r.cells.debit);
    const cr = valueOf(r.cells.credit);
    const sumsMatch = (dr === null || dr === sum('debit', i)) && (cr === null || cr === sum('credit', i)) && (dr !== null || cr !== null);
    if ((sumsMatch && !r.cells.date) || /\b(total|grand total|closing)\b/i.test(label)) r.kind = 'total';
  }
  const first = rows[0];
  if (first && /\b(opening|b\/?f|brought forward|balance forward)\b/i.test(first.cells.text?.text ?? '') && first.cells.balance && !valueOf(first.cells.debit) && !valueOf(first.cells.credit)) {
    first.kind = 'opening';
  }

  // 8. Which way the balance moves, the balance before the first entry, and lines that do not add up.
  const entries = rows.filter((r) => r.kind === 'entry');
  let sign: 1 | -1 = 1;
  let opening = 0;
  const mismatches: number[] = [];
  if (hasBalance && entries.length) {
    let plus = 0;
    let minus = 0;
    let prev: number | null = first.kind === 'opening' ? valueOf(first.cells.balance) : null;
    for (const r of entries) {
      const bal = valueOf(r.cells.balance);
      const move = (valueOf(r.cells.credit) ?? 0) - (valueOf(r.cells.debit) ?? 0);
      if (bal !== null && prev !== null) {
        if (bal - prev === move) plus++;
        if (bal - prev === -move) minus++;
      }
      prev = bal;
    }
    sign = minus > plus ? -1 : 1;
    const e0 = entries[0];
    opening =
      first.kind === 'opening'
        ? valueOf(first.cells.balance) ?? 0
        : (valueOf(e0.cells.balance) ?? 0) - sign * ((valueOf(e0.cells.credit) ?? 0) - (valueOf(e0.cells.debit) ?? 0));
    let run = opening;
    for (const r of entries) {
      run += sign * ((valueOf(r.cells.credit) ?? 0) - (valueOf(r.cells.debit) ?? 0));
      const bal = valueOf(r.cells.balance);
      if (bal !== null && bal !== run) {
        mismatches.push(r.index);
        run = bal;
      }
    }
  }
  const pagesUsed = [...new Set(rows.flatMap((r) => [r.mainPage, ...(r.balancePage !== null ? [r.balancePage] : [])]))].sort((a, b) => a - b);
  const labels = { ...(split ? balanceOnly[0]?.layout.labels : {}), ...main[0].layout.labels };
  const scanned = rows.some((r) => Object.values(r.cells).some((c) => c?.scan));
  return { rows, sign, opening, decimals, formats, hasBalance, mismatches, pages: pagesUsed, split, original, labels, inferred, scanned, skews: {} };
}

// ---- working the ledger out again ---------------------------------------------------------------

/** Values typed by the user, by cell id. */
export type LedgerInputs = Record<string, string>;

export interface RowValues {
  date: string;
  text: string;
  debit: number;
  credit: number;
  balance: number | null;
}

/** A cell whose text changes, with everything needed to write it in place. */
export interface CellPlan {
  id: string;
  row: number;
  col: LedgerCol;
  text: string;
  /** What the user typed (for cells they changed themselves). */
  input?: string;
  page: number;
  baseline: number;
  /** Box the text is aligned in, and how. */
  left: number;
  right: number;
  align: CellAlign;
  /** The cell's text in the PDF; null when the cell was empty. */
  orig: LedgerCell | null;
  /** For an empty cell: text on the same line whose font is used. */
  anchor: LedgerCell | null;
}

export interface LedgerResult {
  values: RowValues[];
  plans: CellPlan[];
  /** Typed values that are not numbers, by cell id. */
  errors: Record<string, string>;
  totals: { debit: number; credit: number; closing: number | null };
}

/** Runs the ledger with the typed values and lists every cell whose text must change. */
export function computeLedger(ledger: Ledger, inputs: LedgerInputs): LedgerResult {
  const { rows, decimals, formats, sign } = ledger;
  const errors: Record<string, string> = {};
  const amount = (row: LedgerRow, col: AmountCol): number => {
    const id = row.ids[col];
    const typed = id !== undefined ? inputs[id] : undefined;
    if (typed !== undefined) {
      const v = parseInput(typed, decimals);
      if (v !== null) return v;
      errors[id!] = `"${typed}" is not an amount`;
    }
    const c = row.cells[col];
    if (!c) return 0;
    const p = parseAmount(c.text);
    return p && p !== 'dash' ? toMinor(p.value, decimals) : 0;
  };
  const values: RowValues[] = [];
  let run = ledger.opening;
  if (rows[0]?.kind === 'opening') run = amount(rows[0], 'balance');
  let totalDr = 0;
  let totalCr = 0;
  let last: number | null = ledger.hasBalance ? run : null;
  for (const row of rows) {
    const date = row.ids.date && inputs[row.ids.date] !== undefined ? inputs[row.ids.date].trim() : row.cells.date?.text ?? '';
    const text = row.cells.text?.text ?? '';
    if (row.kind === 'opening') {
      values.push({ date, text, debit: 0, credit: 0, balance: run });
      continue;
    }
    if (row.kind === 'total') {
      values.push({ date, text, debit: totalDr, credit: totalCr, balance: last });
      continue;
    }
    const debit = amount(row, 'debit');
    const credit = amount(row, 'credit');
    totalDr += debit;
    totalCr += credit;
    if (ledger.hasBalance) {
      run += sign * (credit - debit);
      last = run;
    }
    values.push({ date, text, debit, credit, balance: ledger.hasBalance ? run : null });
  }

  const plans: CellPlan[] = [];
  rows.forEach((row, i) => {
    const v = values[i];
    for (const col of ['date', 'debit', 'credit', 'balance'] as LedgerCol[]) {
      const id = row.ids[col];
      if (!id) continue;
      const orig = row.cells[col] ?? null;
      let text: string;
      if (col === 'date') {
        if (inputs[id] === undefined) continue;
        text = v.date;
        if (text === (orig?.text ?? '')) continue;
      } else {
        const value = col === 'balance' ? v.balance : v[col as 'debit' | 'credit'];
        if (value === null) continue;
        if (col === 'balance' && !orig && row.kind !== 'total') continue;
        if (row.kind === 'total' && !orig) continue;
        const before = orig ? ledger.original[id] ?? null : 0;
        // Unchanged values keep their original text, even if it is written differently.
        if (before === value) continue;
        text = formatAmount(value, decimals, formats[col as AmountCol]);
        if (text === (orig?.text ?? '')) continue;
      }
      const page = col === 'balance' ? row.balancePage ?? row.mainPage : row.mainPage;
      let baseline = orig ? orig.baseline : col === 'balance' ? row.balanceBaseline ?? row.baseline : row.baseline;
      const place = row.places[col];
      const isZero = col !== 'date' && formats[col as AmountCol].zero !== null && text === formats[col as AmountCol].zero;
      const align: CellAlign = place?.align ?? (orig ? 'left' : 'right');
      let right = place ? (isZero && place.dashRight !== undefined ? place.dashRight : place.right) : orig?.right ?? 0;
      // A number replacing a number ends exactly where the old one did.
      if (orig && align === 'right' && parseAmount(orig.text) !== 'dash' && Math.abs(orig.right - right) < 1.5) right = orig.right;
      let left = place?.left ?? orig?.x ?? right;
      if (align === 'left' && orig) left = orig.x;
      if (!place && orig) [left, right] = [orig.x, orig.right];
      let anchor: LedgerCell | null = null;
      if (!orig) {
        // An empty cell borrows the font of another cell on its line.
        const sameLine = (Object.keys(row.cells) as LedgerCol[])
          .filter((k) => (k === 'balance' ? row.balancePage ?? row.mainPage : row.mainPage) === page && k !== 'text')
          .map((k) => row.cells[k]!)
          .sort((a, b) => Math.abs(center(a) - right) - Math.abs(center(b) - right));
        anchor = sameLine[0] ?? row.cells.text ?? null;
        if (!anchor) continue;
        baseline = anchor.baseline;
      }
      // On a tilted scan the place is worked out straightened: put it back on the page.
      const skew = ledger.skews[page] ?? 0;
      if (skew) {
        const y = baseline;
        baseline = y + skew * ((left + right) / 2);
        left -= skew * y;
        right -= skew * y;
      }
      plans.push({ id, row: i, col, text, input: inputs[id], page, baseline, left, right, align, orig, anchor });
    }
  });
  return { values, plans, errors, totals: { debit: totalDr, credit: totalCr, closing: last } };
}

/** The edit object that writes a planned cell. `look` is what the old text looks like on screen. */
export function cellEditOf(
  plan: CellPlan,
  id: string,
  look: {
    bold: boolean;
    italic: boolean;
    color: string;
    maskColor: string;
    fontSize?: number;
    coverLeft?: number;
    /** Typeface of the new text when not the cell's own (one for a whole scanned page). */
    realFontName?: string;
    generic?: string;
  },
): CellEditObject {
  const src = (plan.orig ?? plan.anchor)!;
  const { fontSize, coverLeft = 0, ...rest } = look;
  // The real place of the text (on a tilted scan, not the straightened one), with room on the
  // left for a sign that is in the picture but was not read.
  const box = (c: LedgerCell | null) => {
    const g = c?.ink ?? c;
    return g ? { x: g.x - coverLeft, right: g.right, top: g.top, bottom: g.bottom } : null;
  };
  return {
    id,
    type: 'celledit',
    pageIndex: plan.page,
    cell: plan.id,
    ...(plan.input !== undefined ? { input: plan.input } : {}),
    text: plan.text,
    orig: plan.orig ? { text: plan.orig.text, ...box(plan.orig)! } : null,
    anchor: plan.orig ? null : box(plan.anchor),
    baseline: plan.baseline,
    left: plan.left,
    right: plan.right,
    align: plan.align,
    fontSize: fontSize ?? src.fontSize,
    fontName: src.fontName,
    realFontName: src.realFontName,
    generic: src.generic,
    ...(src.scan ? { scan: true } : {}),
    ...rest,
  };
}

/** A column's name: the document's own heading, else the usual word. */
export function columnName(l: Ledger, col: LedgerCol): string {
  const own = shortLabel(l.labels[col]);
  if (own) return own;
  const amounts = (['debit', 'credit'] as const).filter((c) => l.rows.some((r) => r.ids[c]));
  if (amounts.length === 1 && (col === 'debit' || col === 'credit')) return 'Amount';
  return { date: 'Date', text: 'Particulars', debit: 'Debit', credit: 'Credit', balance: 'Balance' }[col];
}

/** Area of a row's cell on its page (also of an empty cell), for clicking it and reading its colours. */
export function cellArea(l: Ledger, row: LedgerRow, col: LedgerCol): { page: number; x: number; y: number; width: number; height: number } | null {
  const page = col === 'balance' ? row.balancePage ?? row.mainPage : row.mainPage;
  const baseline = col === 'balance' ? row.balanceBaseline ?? row.baseline : row.baseline;
  const place = row.places[col];
  const cell = row.cells[col];
  const size = cell?.fontSize ?? Object.values(row.cells).find((c) => c && c.page === page)?.fontSize ?? 10;
  if (!place && !cell) return null;
  let left = place ? place.left : cell!.x;
  let right = place ? Math.max(place.right, place.dashRight ?? -Infinity) : cell!.right;
  if (cell) {
    left = Math.min(left, cell.x);
    right = Math.max(right, cell.right);
  }
  const box = { page, x: left - 3, y: baseline - size * 0.95, width: right - left + 5, height: size * 1.3 };
  if (l.skews[page]) {
    const at = unskew(l, page, box.x + box.width / 2, baseline);
    box.x = at.x - box.width / 2;
    box.y += at.y - baseline;
  }
  return box;
}

/** Short description of how the balance is worked out, in the document's own column names. */
export function ruleText(l: Ledger): string {
  const has = (c: AmountCol) => l.rows.some((r) => r.ids[c]);
  const [plus, minus]: AmountCol[] = l.sign === 1 ? ['credit', 'debit'] : ['debit', 'credit'];
  let s = `${columnName(l, 'balance')} = previous balance`;
  if (has(plus)) s += ` + ${columnName(l, plus)}`;
  if (has(minus)) s += ` − ${columnName(l, minus)}`;
  return s;
}
