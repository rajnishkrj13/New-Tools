/**
 * Late fee and interest for a GSTR-3B or GSTR-1 filed after its due date.
 *
 * Late fee: section 47 of the CGST Act, as reduced by Notifications 19/2021 (GSTR-3B) and
 * 20/2021 (GSTR-1) - Central Tax: ₹25 a day under CGST and ₹25 under SGST/UTGST (₹10 + ₹10 for a
 * nil return), up to a cap set by the previous year's aggregate turnover.
 *
 * Interest: section 50(1) at 18% a year (Notification 13/2017 - Central Tax), on the tax paid in
 * cash (rule 88B), for every day after the due date until it is paid. Cash that was already in
 * the electronic cash ledger on the due date and stayed there until the return was filed is
 * left out (proviso to rule 88B(1), Notification 12/2024 - Central Tax).
 */

export type GstReturn = 'gstr3b' | 'gstr1';
export type Frequency = 'monthly' | 'quarterly';
/** Aggregate turnover in the previous financial year. */
export type Turnover = 'upto1.5' | 'upto5' | 'above5';

/** A return period: a month, or a quarter named by its last month (3, 6, 9 or 12). */
export interface Period {
  year: number;
  month: number;
}

export const INTEREST_RATE = 18;
export const LATE_FEE_CAP: Record<Turnover, number> = { 'upto1.5': 2000, upto5: 5000, above5: 10000 };
export const NIL_LATE_FEE_CAP = 500;

/**
 * States and union territories whose quarterly GSTR-3B is due on the 24th (rule 61); the rest
 * file on the 22nd. Keyed by GST state code.
 */
const DUE_ON_24TH = new Set(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '38']);
export const quarterlyDueDay = (stateCode: string) => (DUE_ON_24TH.has(stateCode) ? 24 : 22);

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = MONTHS.map((m) => m.slice(0, 3));

/** The day a return is due: monthly GSTR-3B on the 20th, quarterly on the 22nd or 24th; GSTR-1 on the 11th, or the 13th for a quarter. */
export function dueDate(form: GstReturn, frequency: Frequency, p: Period, stateCode = '27'): string {
  const [y, m] = p.month === 12 ? [p.year + 1, 1] : [p.year, p.month + 1];
  const day = form === 'gstr1' ? (frequency === 'monthly' ? 11 : 13) : frequency === 'monthly' ? 20 : quarterlyDueDay(stateCode);
  return iso(y, m, day);
}

/** Days from the due date to the day of filing or payment (0 when on time). */
export function daysLate(due: string, done: string): number {
  const d = Math.round((Date.parse(done) - Date.parse(due)) / 86400000);
  return Number.isFinite(d) ? Math.max(0, d) : 0;
}

/** A return cannot be filed more than three years after its due date (sections 37(5), 39(11) of the CGST Act). */
export function isTimeBarred(due: string, filed: string): boolean {
  const [y, m, d] = due.split('-').map(Number);
  return filed > iso(y + 3, m, d);
}

export interface LateFee {
  perDay: number;
  cap: number;
  days: number;
  /** Before the cap. */
  uncapped: number;
  total: number;
  /** Half under CGST, half under SGST/UTGST. */
  cgst: number;
  sgst: number;
  /** The day of delay from which the cap applies. */
  capReachedOn: number;
}

export function lateFee(days: number, nil: boolean, turnover: Turnover): LateFee {
  const perDay = nil ? 20 : 50;
  const cap = nil ? NIL_LATE_FEE_CAP : LATE_FEE_CAP[turnover];
  const uncapped = days * perDay;
  const total = Math.min(uncapped, cap);
  return { perDay, cap, days, uncapped, total, cgst: total / 2, sgst: total / 2, capReachedOn: Math.ceil(cap / perDay) };
}

export interface Interest {
  /** The cash on which interest runs: tax paid in cash less what was already in the cash ledger. */
  base: number;
  exact: number;
  /** Rounded to the nearest rupee (section 170). */
  rupees: number;
}

export function interest(paidInCash: number, alreadyInLedger: number, days: number): Interest {
  const base = Math.max(0, (paidInCash || 0) - Math.max(0, alreadyInLedger || 0));
  const exact = (base * INTEREST_RATE * days) / 36500;
  return { base, exact, rupees: Math.round(exact + 1e-9) };
}

export const periodLabel = (frequency: Frequency, p: Period) =>
  frequency === 'monthly' ? `${MONTHS[p.month - 1]} ${p.year}` : `${SHORT[p.month - 3]}–${SHORT[p.month - 1]} ${p.year}`;

export const periodKey = (p: Period) => `${p.year}-${pad(p.month)}`;
export const parsePeriod = (key: string): Period => ({ year: Number(key.slice(0, 4)), month: Number(key.slice(5, 7)) });

/** Return periods that have ended by `today`, newest first: months, or quarters (April–June, July–September, …). */
export function pastPeriods(frequency: Frequency, today: string, count: number): Period[] {
  let y = Number(today.slice(0, 4));
  let m = Number(today.slice(5, 7)) - 1;
  const out: Period[] = [];
  while (out.length < count) {
    if (m === 0) [y, m] = [y - 1, 12];
    if (frequency === 'monthly' || m % 3 === 0) out.push({ year: y, month: m });
    m--;
  }
  return out;
}

/** The newest period whose return was already due by `today`: the one most often checked. */
export function latestDuePeriod(form: GstReturn, frequency: Frequency, today: string, stateCode?: string): Period {
  const periods = pastPeriods(frequency, today, 3);
  return periods.find((p) => dueDate(form, frequency, p, stateCode) < today) ?? periods[periods.length - 1];
}

export const formatDate = (isoDate: string) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${d} ${SHORT[m - 1]} ${y}`;
};
