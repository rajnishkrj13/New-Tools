'use client';

import { useState, useSyncExternalStore } from 'react';
import { GST_STATES, rupees } from '@/lib/calc/gst';
import {
  INTEREST_RATE,
  daysLate,
  dueDate,
  formatDate,
  interest,
  isTimeBarred,
  lateFee,
  latestDuePeriod,
  parsePeriod,
  pastPeriods,
  periodKey,
  periodLabel,
  quarterlyDueDay,
  type Frequency,
  type GstReturn,
  type Turnover,
} from '@/lib/calc/gst-late';
import { Bench, Field, Notice, Segmented, useCopy, type ToolProps } from './kit';

const HEADS = [
  ['igst', 'IGST'],
  ['cgst', 'CGST'],
  ['sgst', 'SGST / UTGST'],
  ['cess', 'Cess'],
] as const;
type Head = (typeof HEADS)[number][0];
const NO_AMOUNTS: Record<Head, string> = { igst: '', cgst: '', sgst: '', cess: '' };

const STATES = Object.entries(GST_STATES)
  .filter(([code]) => code !== '97' && code !== '99')
  .sort((a, b) => a[1].localeCompare(b[1]));
const TURNOVER_LABEL: Record<Turnover, string> = { 'upto1.5': 'up to ₹1.5 crore', upto5: '₹1.5 crore to ₹5 crore', above5: 'above ₹5 crore' };
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const whole = (n: number) => `₹${new Intl.NumberFormat('en-IN').format(n)}`;
// Whole rupees without paise; anything else to the paisa.
const money = (n: number) => (Number.isInteger(n) ? whole(n) : rupees(n));

// Today is only known in the browser: the server renders the form without it.
const pad = (n: number) => String(n).padStart(2, '0');
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const noUpdates = () => () => {};
const useToday = () => useSyncExternalStore(noUpdates, localToday, () => '');

/** An amount typed in rupees: '' is nothing, anything that is not a figure is NaN. */
function amount(s: string) {
  const v = s.replace(/[\s,₹]/g, '');
  if (!v) return 0;
  return /^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(v) ? Number(v) : NaN;
}

export default function GstLateFeeCalculator(props: ToolProps) {
  const today = useToday();
  const [form, setForm] = useState<GstReturn>(props.preset?.form === 'gstr1' ? 'gstr1' : 'gstr3b');
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [state, setState] = useState('');
  const [periodPick, setPeriodPick] = useState('');
  const [filedPick, setFiledPick] = useState('');
  const [dueEdit, setDueEdit] = useState<{ key: string; value: string } | null>(null);
  const [nil, setNil] = useState(false);
  const [turnover, setTurnover] = useState<Turnover>('upto1.5');
  const [cash, setCash] = useState(NO_AMOUNTS);
  const [ledger, setLedger] = useState(NO_AMOUNTS);
  const { copied, copy } = useCopy();

  const periods = today ? pastPeriods(frequency, today, frequency === 'monthly' ? 40 : 14) : [];
  const periodK = periods.some((p) => periodKey(p) === periodPick) ? periodPick : today ? periodKey(latestDuePeriod(form, frequency, today, state || undefined)) : '';
  const period = periodK ? parsePeriod(periodK) : null;
  const needsState = form === 'gstr3b' && frequency === 'quarterly';
  const computedDue = period && (!needsState || state) ? dueDate(form, frequency, period, state) : '';
  const context = `${form}|${frequency}|${periodK}|${state}`;
  const dueChanged = !!dueEdit && dueEdit.key === context && isDate(dueEdit.value) && dueEdit.value !== computedDue;
  const due = dueChanged ? dueEdit!.value : computedDue;
  const filed = isDate(filedPick) ? filedPick : today;
  const days = due && filed ? daysLate(due, filed) : 0;
  // QRMP is only open to turnover up to ₹5 crore.
  const tv: Turnover = frequency === 'quarterly' && turnover === 'above5' ? 'upto5' : turnover;
  const fee = lateFee(days, nil, tv);
  const withInterest = form === 'gstr3b' && !nil;
  const heads = HEADS.map(([key, label]) => {
    const paid = amount(cash[key]);
    const held = amount(ledger[key]);
    return { key, label, paid, held, bad: Number.isNaN(paid) || Number.isNaN(held), ...interest(paid || 0, held || 0, days) };
  });
  const badAmount = withInterest && heads.some((h) => h.bad);
  const interestTotal = withInterest ? heads.reduce((s, h) => s + h.rupees, 0) : 0;
  const total = fee.total + interestTotal;
  const barred = !!due && !!filed && isTimeBarred(due, filed);
  const name = form === 'gstr3b' ? 'GSTR-3B' : 'GSTR-1';
  // A waiver recommended by the GST Council in October 2026, not yet notified when this was written.
  const waiverCase = form === 'gstr3b' && tv !== 'above5' && days > 0 && filed.slice(0, 7) === due.slice(0, 7);

  const summary = () =>
    [
      `${name}, ${period ? periodLabel(frequency, period) : ''} (${frequency === 'monthly' ? 'monthly' : 'quarterly'})`,
      `Due ${formatDate(due)}, filed ${formatDate(filed)}: ${days} day${days === 1 ? '' : 's'} late`,
      `Late fee: ${whole(fee.total)} (CGST ${whole(fee.cgst)} + SGST/UTGST ${whole(fee.sgst)})`,
      ...(withInterest ? heads.filter((h) => h.rupees).map((h) => `Interest on ${h.label} @ ${INTEREST_RATE}%: ${whole(h.rupees)}`) : []),
      `Total: ${whole(total)}`,
    ].join('\n');

  const setAmount = (which: 'cash' | 'ledger', key: Head, v: string) => (which === 'cash' ? setCash : setLedger)((was) => ({ ...was, [key]: v }));

  return (
    <Bench>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <div className="flex flex-wrap gap-3">
            <Segmented
              label="Return"
              value={form}
              onChange={setForm}
              options={[
                { value: 'gstr3b', label: 'GSTR-3B' },
                { value: 'gstr1', label: 'GSTR-1' },
              ]}
            />
            <Segmented
              label="How often you file"
              value={frequency}
              onChange={setFrequency}
              options={[
                { value: 'monthly', label: 'Monthly' },
                { value: 'quarterly', label: 'Quarterly (QRMP)' },
              ]}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={frequency === 'monthly' ? 'Month' : 'Quarter'}>
              <select className="field" value={periodK} onChange={(e) => setPeriodPick(e.target.value)} disabled={!periods.length}>
                {periods.map((p) => (
                  <option key={periodKey(p)} value={periodKey(p)}>
                    {periodLabel(frequency, p)}
                  </option>
                ))}
              </select>
            </Field>
            {needsState && (
              <Field label="State of your principal place of business">
                <select className="field" value={state} onChange={(e) => setState(e.target.value)}>
                  <option value="">Choose the state</option>
                  {STATES.map(([code, s]) => (
                    <option key={code} value={code}>
                      {s} (due on the {quarterlyDueDay(code)}th)
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Due date" hint={dueChanged ? undefined : 'Change it if the due date was extended for your period or state.'}>
              <input type="date" className="field" value={due} disabled={!computedDue} onChange={(e) => setDueEdit({ key: context, value: e.target.value })} />
              {dueChanged && (
                <button type="button" className="mt-1 block text-[0.8rem] text-ink-3 underline" onClick={() => setDueEdit(null)}>
                  Back to the usual due date, {formatDate(computedDue)}
                </button>
              )}
            </Field>
            <Field label="Filed (or will file) on">
              <input type="date" className="field" value={filed} onChange={(e) => setFiledPick(e.target.value)} />
            </Field>
          </div>

          <label className="flex items-start gap-2.5 text-[0.95rem]">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--ink)]" checked={nil} onChange={(e) => setNil(e.target.checked)} />
            <span>{form === 'gstr3b' ? 'Nil return: no tax to pay for this period' : 'Nil return: no sales (outward supplies) in this period'}</span>
          </label>

          {!nil && (
            <div>
              <span className="label mb-1 block">Aggregate turnover in the previous financial year</span>
              <Segmented
                label="Aggregate turnover in the previous financial year"
                value={tv}
                onChange={setTurnover}
                options={[
                  { value: 'upto1.5', label: 'Up to ₹1.5 crore' },
                  { value: 'upto5', label: '₹1.5–5 crore' },
                  ...(frequency === 'monthly' ? [{ value: 'above5' as const, label: 'Above ₹5 crore' }] : []),
                ]}
              />
            </div>
          )}

          {withInterest && (
            <fieldset>
              <legend className="label mb-1">Tax paid in cash with the late return (for interest)</legend>
              <div className="grid grid-cols-[minmax(5.5rem,auto)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5 text-[0.9rem] max-[18rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <span className="max-[18rem]:hidden" />
                <span className="text-[0.78rem] text-ink-3">Paid in cash (₹)</span>
                <span className="text-[0.78rem] text-ink-3">Already in cash ledger (₹)</span>
                {heads.map((h) => (
                  <div key={h.key} className="contents">
                    <span className="text-ink-2 max-[18rem]:col-span-2">{h.label}</span>
                    <input
                      className={`field !min-h-10 tabular-nums ${Number.isNaN(h.paid) ? '!border-bad' : ''}`}
                      inputMode="decimal"
                      aria-label={`${h.label} paid in cash`}
                      aria-invalid={Number.isNaN(h.paid)}
                      value={cash[h.key]}
                      onChange={(e) => setAmount('cash', h.key, e.target.value)}
                    />
                    <input
                      className={`field !min-h-10 tabular-nums ${Number.isNaN(h.held) ? '!border-bad' : ''}`}
                      inputMode="decimal"
                      aria-label={`${h.label} already in the cash ledger from the due date until filing`}
                      aria-invalid={Number.isNaN(h.held)}
                      value={ledger[h.key]}
                      onChange={(e) => setAmount('ledger', h.key, e.target.value)}
                    />
                  </div>
                ))}
              </div>
              <p className="mt-1.5 text-[0.8rem] text-ink-3">
                Paid in cash: the cash column of the return’s payment table, not tax set off with input tax credit. Already in cash ledger: the lowest balance of that head in your electronic cash ledger
                between the due date and the day you filed; no interest is charged on it.
              </p>
              {badAmount && <Notice tone="bad">Type the amounts in figures, like 25000 or 1250.50.</Notice>}
            </fieldset>
          )}
        </div>

        <div className="self-start border-t border-ink pt-4 md:sticky md:top-4 md:border-l md:border-t-0 md:pl-8 md:pt-0" aria-live="polite">
          {!today ? (
            <p className="text-ink-3">Working out today’s date…</p>
          ) : !due ? (
            <p className="text-ink-3">Choose the state of your principal place of business: a quarterly GSTR-3B is due on the 22nd or the 24th depending on it.</p>
          ) : (
            <>
              <p className="label">
                {name} · {period && periodLabel(frequency, period)}
              </p>
              <p className="mt-1 text-[1.05rem]">
                Due {formatDate(due)} · {days ? `filed ${formatDate(filed)}, ` : ''}
                <strong className={days ? 'text-bad' : 'text-ok'}>{days ? `${days} day${days === 1 ? '' : 's'} late` : 'on time'}</strong>
              </p>

              {days > 0 && (
                <>
                  <dl className="mt-4 font-mono text-[0.88rem]">
                    <div className="flex justify-between gap-3 border-b border-dashed border-rule-2 py-2 max-[18rem]:flex-wrap max-[18rem]:gap-y-0">
                      <dt className="text-ink-2">
                        Late fee: {whole(fee.perDay)} × {days} day{days === 1 ? '' : 's'}
                        {fee.uncapped > fee.cap && <span className="block text-[0.8rem] text-ink-3">capped at {whole(fee.cap)}{nil ? ' for a nil return' : ` for turnover ${TURNOVER_LABEL[tv]}`}, reached on day {fee.capReachedOn}</span>}
                      </dt>
                      <dd className="tabular-nums">{whole(fee.total)}</dd>
                    </div>
                    <div className="flex justify-between gap-3 border-b border-dashed border-rule-2 py-1.5 pl-3 max-[18rem]:flex-wrap max-[18rem]:gap-y-0 text-[0.85rem] text-ink-3">
                      <dt>CGST + SGST/UTGST</dt>
                      <dd className="tabular-nums">
                        {whole(fee.cgst)} + {whole(fee.sgst)}
                      </dd>
                    </div>
                    {withInterest &&
                      heads
                        .filter((h) => h.base > 0)
                        .map((h) => (
                          <div key={h.key} className="flex justify-between gap-3 border-b border-dashed border-rule-2 py-2 max-[18rem]:flex-wrap max-[18rem]:gap-y-0">
                            <dt className="text-ink-2">
                              Interest on {h.label}
                              <span className="block text-[0.8rem] text-ink-3">
                                {money(h.base)} × {INTEREST_RATE}% × {days} ÷ 365 = {rupees(h.exact)}
                              </span>
                            </dt>
                            <dd className="tabular-nums">{whole(h.rupees)}</dd>
                          </div>
                        ))}
                  </dl>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <p className="label">{withInterest && interestTotal ? 'Late fee and interest' : 'Late fee'}</p>
                      <p className="display text-[2.4rem] tabular-nums">{whole(total)}</p>
                    </div>
                    <button type="button" className="btn btn-ghost" disabled={badAmount} onClick={() => copy(summary())}>
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  {withInterest && !interestTotal && !badAmount && <p className="mt-2 text-[0.85rem] text-ink-3">Type the tax paid in cash to add the interest.</p>}
                  {withInterest && interestTotal > 0 && <p className="mt-2 text-[0.85rem] text-ink-3">Interest is worked out for each tax head and rounded to the nearest rupee.</p>}
                </>
              )}

              {!days && <Notice tone="ok">Filed by the due date: no late fee and no interest.</Notice>}
              {barred && (
                <Notice tone="bad">
                  More than three years have passed since the due date, so the law no longer allows this return to be filed, and the GST portal does not accept it.
                </Notice>
              )}
              {form === 'gstr1' && days > 0 && (
                <Notice>
                  GSTR-1 carries no tax, so there is no interest on it. The portal adds its late fee to your next GSTR-3B, in Table 5.1, to be paid in cash.
                </Notice>
              )}
              {waiverCase && (
                <Notice tone="warn">
                  In October 2026 the GST Council recommended waiving this late fee for businesses with turnover up to ₹5 crore that file within the month the return was due. It applies only once the
                  government notifies it, so check whether it has been notified before you pay.
                </Notice>
              )}
            </>
          )}
        </div>
      </div>
    </Bench>
  );
}
