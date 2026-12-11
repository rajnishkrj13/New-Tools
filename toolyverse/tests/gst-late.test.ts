import { describe, expect, it } from 'vitest';
import { daysLate, dueDate, interest, isTimeBarred, lateFee, latestDuePeriod, pastPeriods, periodLabel, quarterlyDueDay } from '../src/lib/calc/gst-late';

/** GST late fee and interest: the due dates, caps and formula a late GSTR-3B or GSTR-1 is charged by. */

describe('due dates', () => {
  it('follows the monthly and quarterly due days of GSTR-3B and GSTR-1', () => {
    expect(dueDate('gstr3b', 'monthly', { year: 2026, month: 10 })).toBe('2026-11-20');
    expect(dueDate('gstr3b', 'monthly', { year: 2026, month: 12 })).toBe('2027-01-20');
    expect(dueDate('gstr1', 'monthly', { year: 2026, month: 12 })).toBe('2027-01-11');
    expect(dueDate('gstr1', 'quarterly', { year: 2026, month: 12 })).toBe('2027-01-13');
  });

  it('gives a quarterly GSTR-3B the 22nd or the 24th by the state of the principal place of business', () => {
    expect(dueDate('gstr3b', 'quarterly', { year: 2026, month: 9 }, '27')).toBe('2026-10-22'); // Maharashtra
    expect(dueDate('gstr3b', 'quarterly', { year: 2026, month: 9 }, '07')).toBe('2026-10-24'); // Delhi
    expect(['22', '23', '24', '26', '29', '30', '31', '32', '33', '34', '35', '36', '37'].map(quarterlyDueDay)).toEqual(Array(13).fill(22));
    expect(['01', '02', '03', '04', '05', '06', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '38'].map(quarterlyDueDay)).toEqual(Array(21).fill(24));
  });

  it('counts the days after the due date', () => {
    expect(daysLate('2026-11-20', '2026-11-20')).toBe(0);
    expect(daysLate('2026-11-20', '2026-11-21')).toBe(1);
    expect(daysLate('2026-11-20', '2026-12-10')).toBe(20);
    expect(daysLate('2026-11-20', '2026-11-01')).toBe(0);
    expect(daysLate('2027-02-20', '2027-03-20')).toBe(28);
  });

  it('knows when a return can no longer be filed', () => {
    expect(isTimeBarred('2022-11-20', '2025-11-20')).toBe(false);
    expect(isTimeBarred('2022-11-20', '2025-11-21')).toBe(true);
  });
});

describe('late fee', () => {
  it('charges ₹50 a day, half CGST and half SGST, up to the cap for the turnover', () => {
    expect(lateFee(10, false, 'upto1.5')).toMatchObject({ perDay: 50, total: 500, cgst: 250, sgst: 250 });
    expect(lateFee(60, false, 'upto1.5')).toMatchObject({ uncapped: 3000, total: 2000, capReachedOn: 40 });
    expect(lateFee(150, false, 'upto5')).toMatchObject({ total: 5000, capReachedOn: 100 });
    expect(lateFee(365, false, 'above5')).toMatchObject({ total: 10000, capReachedOn: 200 });
  });

  it('charges a nil return ₹20 a day, at most ₹500 whatever the turnover', () => {
    expect(lateFee(10, true, 'above5')).toMatchObject({ perDay: 20, total: 200 });
    expect(lateFee(30, true, 'upto1.5')).toMatchObject({ total: 500, capReachedOn: 25 });
    expect(lateFee(0, false, 'above5').total).toBe(0);
  });
});

describe('interest', () => {
  it('runs at 18% a year on the tax paid in cash, rounded to the rupee', () => {
    const i = interest(200000, 0, 20);
    expect(i.exact).toBeCloseTo(1972.6, 2);
    expect(i.rupees).toBe(1973);
  });

  it('leaves out cash that was already in the ledger on the due date', () => {
    expect(interest(200000, 50000, 20)).toMatchObject({ base: 150000, rupees: 1479 });
    expect(interest(30000, 50000, 20)).toMatchObject({ base: 0, exact: 0, rupees: 0 });
  });
});

describe('return periods', () => {
  it('lists the months and quarters that have ended, newest first', () => {
    expect(pastPeriods('monthly', '2026-12-10', 3)).toEqual([
      { year: 2026, month: 11 },
      { year: 2026, month: 10 },
      { year: 2026, month: 9 },
    ]);
    expect(pastPeriods('monthly', '2027-01-05', 2)).toEqual([
      { year: 2026, month: 12 },
      { year: 2026, month: 11 },
    ]);
    expect(pastPeriods('quarterly', '2026-12-10', 2)).toEqual([
      { year: 2026, month: 9 },
      { year: 2026, month: 6 },
    ]);
    expect(periodLabel('quarterly', { year: 2027, month: 3 })).toBe('Jan–Mar 2027');
    expect(periodLabel('monthly', { year: 2026, month: 10 })).toBe('October 2026');
  });

  it('starts with the newest return that is already due', () => {
    expect(latestDuePeriod('gstr3b', 'monthly', '2026-12-10')).toEqual({ year: 2026, month: 10 });
    expect(latestDuePeriod('gstr1', 'monthly', '2026-12-12')).toEqual({ year: 2026, month: 11 });
    expect(latestDuePeriod('gstr3b', 'quarterly', '2026-12-10', '07')).toEqual({ year: 2026, month: 9 });
  });
});
