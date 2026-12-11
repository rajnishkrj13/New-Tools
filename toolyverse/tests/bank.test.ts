import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  LINE_SPAN,
  STARTER_RULES,
  arrange,
  detectLayout,
  findStatement,
  guessBankLedger,
  isCashOrBank,
  joinStatements,
  keywordOf,
  missingLine,
  readDate,
  readMoney,
  readStatement,
  ruleMatcher,
  statementTotals,
  toVouchers,
  withEdits,
  type BankOptions,
} from '../src/lib/tally/bank';
import { guessGroup, profileFor, vouchersXml } from '../src/lib/tally/build';
import { totals } from '../src/lib/tally/model';
import { validate } from '../src/lib/tally/validate';
import { extractTables } from '../src/lib/tables/extract';
import type { PdfDoc } from '../src/lib/pdf/render';

/** Bank statements to Tally: columns from each bank's own headings, transactions, and vouchers. */

const cols = (header: string[]) => detectLayout([header])?.columns;

describe('statement columns', () => {
  it('reads the headings Indian banks use', () => {
    expect(cols(['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'])).toMatchObject({ date: 0, narration: 1, reference: 2, withdrawal: 4, deposit: 5, balance: 6, amount: -1 });
    expect(cols(['Txn Date', 'Value Date', 'Description', 'Ref No./Cheque No.', 'Debit', 'Credit', 'Balance'])).toMatchObject({ date: 0, narration: 2, reference: 3, withdrawal: 4, deposit: 5, balance: 6 });
    expect(cols(['S No.', 'Value Date', 'Transaction Date', 'Cheque Number', 'Transaction Remarks', 'Withdrawal Amount (INR )', 'Deposit Amount (INR )', 'Balance (INR )'])).toMatchObject({ date: 2, reference: 3, narration: 4, withdrawal: 5, deposit: 6, balance: 7 });
    expect(cols(['Tran Date', 'Chq No', 'Particulars', 'Debit', 'Credit', 'Balance', 'Init. Br'])).toMatchObject({ date: 0, reference: 1, narration: 2, withdrawal: 3, deposit: 4, balance: 5 });
    expect(cols(['Date', 'Narration', 'Chq/Ref No', 'Withdrawal (Dr)', 'Deposit (Cr)', 'Balance'])).toMatchObject({ withdrawal: 3, deposit: 4, side: -1 });
    expect(cols(['Txn Date', 'Description', 'Cheque No.', 'Dr Amount', 'Cr Amount', 'Balance', 'Value Date'])).toMatchObject({ date: 0, withdrawal: 3, deposit: 4 });
    expect(cols(['Date', 'Description', 'Amount', 'Dr/Cr', 'Balance'])).toMatchObject({ amount: 2, side: 3, withdrawal: -1, deposit: -1 });
    // A statement with only a value date uses it; a cheque's date is never the entry date.
    expect(cols(['Value Date', 'Cheque Date', 'Particulars', 'Debit', 'Credit'])).toMatchObject({ date: 0 });
  });

  it('finds the headings under the bank’s title rows, and nothing in a table that is not a statement', () => {
    expect(detectLayout([['HDFC BANK Ltd.'], ['Statement of account'], [], ['Date', 'Narration', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'], ['01/04/26', 'X', '1.00', '', '9.00']])?.headerRow).toBe(3);
    expect(detectLayout([['Item', 'Qty', 'Rate', 'Amount']])).toBeNull();
  });
});

describe('values', () => {
  it('reads dates with times and Excel dates, and nothing that is not a date', () => {
    expect(readDate('01/11/2026')).toBe('2026-11-01');
    expect(readDate('01-Nov-2026 10:24:13')).toBe('2026-11-01');
    expect(readDate('01 Nov 26')).toBe('2026-11-01');
    expect(readDate(new Date(2026, 10, 1))).toBe('2026-11-01');
    expect(readDate(46327)).toBe('2026-11-01');
    expect(readDate('Opening Balance')).toBeNull();
    expect(readDate('3')).toBeNull();
  });

  it('reads amounts with or without Dr/Cr', () => {
    expect(readMoney('25,000.00 Cr')).toEqual({ value: 25000, side: 'cr' });
    expect(readMoney('1,23,456.50Dr')).toEqual({ value: 123456.5, side: 'dr' });
    expect(readMoney('(250.00)')).toEqual({ value: -250, side: null });
    expect(readMoney('₹ 1,250')).toEqual({ value: 1250, side: null });
    expect(readMoney('-')).toBeNull();
    expect(readMoney('')).toBeNull();
    expect(readMoney('Cr')).toBeNull();
  });
});

const HEAD = ['Date', 'Narration', 'Chq./Ref.No.', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'];

describe('reading a statement', () => {
  it('keeps transactions, joins wrapped narrations, and skips balances, totals and page furniture', () => {
    const rows = [
      ['HDFC BANK'],
      HEAD,
      ['01/04/2026', 'Opening Balance', '', '', '', '10,000.00 Cr'],
      ['02/04/2026', 'UPI/DR/123/GROCERY MART', '0001', '1,250.00', '', '8,750.00 Cr'],
      ['', 'PUNE MH', '', '', '', ''],
      ['', 'Page 1 of 2', '', '', '', ''],
      HEAD,
      ['05/04/2026', 'NEFT CR-SALARY APRIL', '', '', '50,000.00', '58,750.00 Cr'],
      ['09/04/2026', 'ATM WDL 0091', '', '5,000.00', '', '53,750.00 Cr'],
      ['', 'Total', '', '6,250.00', '50,000.00', ''],
      ['', 'Closing Balance', '', '', '', '53,750.00 Cr'],
    ];
    const layout = detectLayout(rows)!;
    const st = readStatement([{ rows, layout }]);
    expect(st.txns.map((t) => [t.date, t.narration, t.reference, t.out, t.in, t.balance])).toEqual([
      ['2026-04-02', 'UPI/DR/123/GROCERY MART PUNE MH', '0001', 1250, 0, 8750],
      ['2026-04-05', 'NEFT CR-SALARY APRIL', '', 0, 50000, 58750],
      ['2026-04-09', 'ATM WDL 0091', '', 5000, 0, 53750],
    ]);
    expect(st).toMatchObject({ opening: 10000, closing: 53750, breaks: [], problems: [], reversed: false });
    expect(statementTotals(st.txns)).toEqual({ out: 6250, in: 50000 });
  });

  it('reads one amount column with a Dr/Cr column, a Dr/Cr suffix or a minus sign', () => {
    const rows = [
      ['Date', 'Description', 'Amount', 'Dr/Cr', 'Balance'],
      ['01-04-2026', 'Rent', '500.00', 'DR', '9,500.00'],
      ['02-04-2026', 'Refund', '200.00', 'CR', '9,700.00'],
      ['03-04-2026', 'Fees', '100.00 Dr', '', '9,600.00'],
      ['04-04-2026', 'Card', '-50', '', '9,550.00'],
    ];
    const st = readStatement([{ rows, layout: detectLayout(rows)! }]);
    expect(st.txns.map((t) => [t.out, t.in])).toEqual([
      [500, 0],
      [0, 200],
      [100, 0],
      [50, 0],
    ]);
    expect(st.breaks).toEqual([]);
    expect(st.opening).toBe(10000);
  });

  it('turns a newest-first statement round and checks every balance', () => {
    const rows = [
      HEAD,
      ['03/04/2026', 'C', '', '100.00', '', '1,150.00'],
      ['02/04/2026', 'B', '', '', '300.00', '1,250.00'],
      ['01/04/2026', 'A', '', '50.00', '', '950.00'],
    ];
    const st = readStatement([{ rows, layout: detectLayout(rows)! }]);
    expect(st.reversed).toBe(true);
    expect(st.txns.map((t) => t.narration)).toEqual(['A', 'B', 'C']);
    expect(st).toMatchObject({ opening: 1000, closing: 1150, breaks: [] });
  });

  it('points at a balance that does not follow, as a misread amount would cause', () => {
    const rows = [HEAD, ['01/04/2026', 'A', '', '50.00', '', '950.00'], ['02/04/2026', 'B', '', '', '300.00', '1,350.00'], ['03/04/2026', 'C', '', '100.00', '', '1,250.00']];
    const st = readStatement([{ rows, layout: detectLayout(rows)! }]);
    expect(st.breaks).toEqual([{ txn: 1, expected: 1250, found: 1350 }]);
  });

  it('reads overdrawn (Dr) balances as negative, and Excel values as they are', () => {
    const rows = [
      ['Txn Date', 'Description', 'Debit', 'Credit', 'Balance'],
      [new Date(2026, 3, 1), 'Interest', 1200, '', '-51,200.00'],
      [new Date(2026, 3, 2), 'Deposit', '', 1200, '50,000.00 Dr'],
    ];
    const st = readStatement([{ rows, layout: detectLayout(rows)! }]);
    expect(st.txns.map((t) => [t.date, t.out, t.in, t.balance])).toEqual([
      ['2026-04-01', 1200, 0, -51200],
      ['2026-04-02', 0, 1200, -50000],
    ]);
    expect(st.breaks).toEqual([]);
  });

  it('reports an amount without a date instead of guessing', () => {
    const rows = [HEAD, ['01/04/2026', 'A', '', '50.00', '', '950.00'], ['', 'B', '', '20.00', '', '930.00']];
    const st = readStatement([{ rows, layout: detectLayout(rows)! }]);
    expect(st.txns).toHaveLength(1);
    expect(st.problems).toEqual([{ source: 0, row: 3, message: expect.stringContaining('no date') }]);
  });

  it('picks the statement among several tables and joins pages laid out the same way', () => {
    const summary = [['Account', 'Branch'], ['1234', 'Pune']];
    const p1 = [HEAD, ['01/04/2026', 'A', '', '50.00', '', '950.00']];
    const p2 = [HEAD, ['02/04/2026', 'B', '', '', '300.00', '1,250.00']];
    const found = findStatement([summary, p1, p2]);
    expect(found.map((f) => f.index)).toEqual([1, 2]);
    const st = readStatement(found.map((f) => ({ rows: [summary, p1, p2][f.index], layout: f.layout })));
    expect(st.txns.map((t) => t.narration)).toEqual(['A', 'B']);
  });
});

describe('ledgers and vouchers', () => {
  const opts = (o: Partial<BankOptions> = {}): BankOptions => ({
    bankLedger: 'HDFC Bank',
    fallback: 'Suspense A/c',
    rules: [{ words: 'SWIGGY, ZOMATO', ledger: 'Staff Welfare', side: 'out' }, ...STARTER_RULES],
    chosen: {},
    types: { Payment: 'Payment', Receipt: 'Receipt', Contra: 'Contra' },
    ...o,
  });
  const rows = [
    HEAD,
    ['01/04/2026', 'UPI/DR/1/SWIGGY LTD/BLR', '', '450.00', '', '9,550.00'],
    ['02/04/2026', 'ATW-5129 CASH WDL PUNE', '', '2,000.00', '', '7,550.00'],
    ['03/04/2026', 'NEFT CR-ACME PVT LTD', 'N123', '', '25,000.00', '32,550.00'],
    ['04/04/2026', 'SMS CHARGES QTR', '', '17.70', '', '32,532.30'],
    ['05/04/2026', 'INT.PD:01-01-2026 TO 31-03-2026', '', '', '210.00', '32,742.30'],
    ['06/04/2026', 'CASH DEP PUNE BR', '', '', '5,000.00', '37,742.30'],
  ];
  const st = readStatement([{ rows, layout: detectLayout(rows)! }]);

  it('matches rule words at the start of a word, for the side they are meant for', () => {
    const atm = ruleMatcher({ words: 'ATM, INT.PD', ledger: 'x', side: 'any' })!;
    expect(atm.test('ATM WDL 0091')).toBe(true);
    expect(atm.test('UPI/ATM-123')).toBe(true);
    expect(atm.test('BATMAN TOYS')).toBe(false);
    expect(atm.test('INT.PD:01-10-2026')).toBe(true);
    expect(ruleMatcher({ words: ' , ', ledger: 'x', side: 'any' })).toBeNull();
  });

  it('makes payments, receipts and contra entries against the bank ledger', () => {
    const v = toVouchers(st.txns, opts());
    expect(v.map((x) => [x.type, x.entries.map((e) => `${e.dr ? 'Dr' : 'Cr'} ${e.ledger} ${e.dr || e.cr}`)])).toEqual([
      ['Payment', ['Dr Staff Welfare 450', 'Cr HDFC Bank 450']],
      ['Contra', ['Dr Cash 2000', 'Cr HDFC Bank 2000']],
      ['Receipt', ['Dr HDFC Bank 25000', 'Cr Suspense A/c 25000']],
      ['Payment', ['Dr Bank Charges 17.7', 'Cr HDFC Bank 17.7']],
      ['Receipt', ['Dr HDFC Bank 210', 'Cr Interest Received 210']],
      ['Contra', ['Dr HDFC Bank 5000', 'Cr Cash 5000']],
    ]);
    for (const x of v) expect(totals(x).dr).toBe(totals(x).cr);
    expect(v[2]).toMatchObject({ date: '2026-04-03', reference: 'N123', narration: 'NEFT CR-ACME PVT LTD', number: '' });
  });

  it('lets one transaction take its own ledger, renames voucher types and numbers vouchers', () => {
    const v = toVouchers(st.txns, opts({ chosen: { 2: 'Acme Pvt Ltd' }, types: { Payment: 'Bank Payment', Receipt: 'Bank Receipt', Contra: 'Contra' }, numbering: { prefix: 'HDFC/', start: 101 } }));
    expect(v[2].entries[1].ledger).toBe('Acme Pvt Ltd');
    expect(v.map((x) => x.type)).toEqual(['Bank Payment', 'Contra', 'Bank Receipt', 'Bank Payment', 'Bank Receipt', 'Contra']);
    expect(v.map((x) => x.number)).toEqual(['HDFC/101', 'HDFC/102', 'HDFC/103', 'HDFC/104', 'HDFC/105', 'HDFC/106']);
  });

  it('writes vouchers Tally accepts, with nothing but the missing numbers to warn about', () => {
    const v = toVouchers(st.txns, opts());
    const check = validate(v);
    expect(check.issues.filter((i) => i.level === 'error')).toEqual([]);
    expect(check.issues.every((i) => /no voucher number/.test(i.message))).toBe(true);
    const xml = vouchersXml(v, profileFor('prime'));
    expect(xml.match(/<VOUCHER /g)).toHaveLength(6);
    expect(xml).toContain('<VOUCHER VCHTYPE="Contra"');
    expect(xml).toContain('<LEDGERNAME>HDFC Bank</LEDGERNAME>');
  });

  it('tells cash and bank ledgers from expenses that mention a bank', () => {
    for (const l of ['Cash', 'Petty Cash', 'Cash-in-Hand', 'HDFC Bank', 'SBI Current A/c', 'Axis Bank OD']) expect(isCashOrBank(l), l).toBe(true);
    for (const l of ['Bank Charges', 'Interest Received', 'Cash Discount', 'Suspense A/c', 'Staff Welfare', 'Bank Interest']) expect(isCashOrBank(l), l).toBe(false);
    expect(guessGroup('Bank Charges')).toBe('Indirect Expenses');
    expect(guessGroup('HDFC Bank')).toBe('Bank Accounts');
  });

  it('offers the payee’s name, not the payment channel, as the word for a new rule', () => {
    expect(keywordOf('UPI/DR/412345678901/SWIGGY LTD/YBL/BLR')).toBe('SWIGGY');
    expect(keywordOf('NEFT CR-HDFC0000123-ACME TRADERS')).toBe('ACME');
    expect(keywordOf('POS 4512XXXX1234 AMAZON PAY')).toBe('AMAZON');
    expect(keywordOf('12345678')).toBe('');
  });

  it('suggests the bank ledger from the file or the statement heading', () => {
    expect(guessBankLedger('Acct_Statement_XX1234_HDFC.pdf')).toBe('HDFC Bank');
    expect(guessBankLedger('statement.xlsx', 'State Bank of India, Pune Branch')).toBe('State Bank of India');
    expect(guessBankLedger('download.csv')).toBe('Bank Account');
  });
});

describe('correcting misread lines', () => {
  // The second line's 50.00 was read as 500.00, so its balance does not follow from the first.
  const rows = [HEAD, ['01/04/2026', 'A', '', '50.00', '', '950.00'], ['02/04/2026', 'B', '', '500.00', '', '900.00'], ['03/04/2026', 'C', '', '', '300.00', '1,200.00']];
  const read = readStatement([{ rows, layout: detectLayout(rows)! }]);
  const statement = (r: unknown[][]) => readStatement([{ rows: r, layout: detectLayout(r)! }]);

  it('checks every balance again with the corrected amount, and keeps what was read', () => {
    expect(read.breaks).toEqual([{ txn: 1, expected: 450, found: 900 }]);
    const { st, changed, unfinished } = withEdits(read, { 1: { out: '50.00' } });
    expect(st.breaks).toEqual([]);
    expect(st.txns[1]).toMatchObject({ out: 50, in: 0, balance: 900 });
    expect(statementTotals(st.txns)).toEqual({ out: 100, in: 300 });
    expect([...changed]).toEqual([1]);
    expect(unfinished.size).toBe(0);
    expect(read.txns[1].out).toBe(500);
    expect(withEdits(read, {}).st).toBe(read);
  });

  it('clears both breaks a misread balance causes', () => {
    const st0 = statement([HEAD, ['01/04/2026', 'A', '', '50.00', '', '950.00'], ['02/04/2026', 'B', '', '100.00', '', '860.00'], ['03/04/2026', 'C', '', '', '300.00', '1,150.00']]);
    expect(st0.breaks.map((b) => b.txn)).toEqual([1, 2]);
    const { st } = withEdits(st0, { 1: { balance: '850' } });
    expect(st.breaks).toEqual([]);
    expect(st.closing).toBe(1150);
  });

  it('moves an amount to the other side, which makes the payment a receipt', () => {
    const st0 = statement([HEAD, ['01/04/2026', 'A', '', '50.00', '', '950.00'], ['02/04/2026', 'NEFT CR-ACM3', '', '300.00', '', '1,250.00']]);
    expect(st0.breaks).toEqual([{ txn: 1, expected: 650, found: 1250 }]);
    const { st } = withEdits(st0, { 1: { out: '', in: '300', narration: ' NEFT CR-ACME ' } });
    expect(st.breaks).toEqual([]);
    const v = toVouchers(st.txns, { bankLedger: 'HDFC Bank', fallback: 'Suspense A/c', rules: [], chosen: {}, types: { Payment: 'Payment', Receipt: 'Receipt', Contra: 'Contra' } });
    expect(v.map((x) => x.type)).toEqual(['Payment', 'Receipt']);
    expect(v[1]).toMatchObject({ narration: 'NEFT CR-ACME', entries: [{ ledger: 'HDFC Bank', dr: 300 }, { ledger: 'Suspense A/c', cr: 300 }] });
  });

  it('works the opening balance out again from a corrected first line, but keeps a printed one', () => {
    const first = [['01/04/2026', 'A', '', '50.00', '', '950.00']];
    expect(withEdits(statement([HEAD, ...first]), { 0: { out: '40' } }).st).toMatchObject({ opening: 990, breaks: [] });
    const printed = statement([HEAD, ['', 'Opening Balance', '', '', '', '1,000.00'], ...first]);
    expect(withEdits(printed, { 0: { out: '40' } }).st).toMatchObject({ opening: 1000, breaks: [{ txn: 0, expected: 960, found: 950 }] });
  });

  it('keeps what was read while a correction is not a figure or a date, and says what to do', () => {
    const { st, changed, unfinished } = withEdits(read, { 0: { out: '', in: '' }, 1: { out: '5.0.0' }, 2: { date: '' } });
    expect(st.txns.map((t) => [t.date, t.out, t.in])).toEqual(read.txns.map((t) => [t.date, t.out, t.in]));
    expect(unfinished.get(0)).toEqual({ fields: ['out', 'in'], message: 'Type the amount under Money out or Money in.' });
    expect(unfinished.get(1)).toEqual({ fields: ['out'], message: expect.stringContaining('in figures') });
    expect(unfinished.get(2)).toEqual({ fields: ['date'], message: 'Choose the date.' });
    expect(changed.size).toBe(0);
  });

  it('takes a corrected date, ignores a line typed back as it was, and leaves a blank balance unchecked', () => {
    expect(withEdits(read, { 1: { date: '2026-04-05' } }).st.txns[1].date).toBe('2026-04-05');
    expect(withEdits(read, { 1: { out: '500', narration: ' B ', date: '2026-04-02', balance: '900.00' } }).changed.size).toBe(0);
    const { st } = withEdits(read, { 1: { balance: '' } });
    expect(st.txns[1].balance).toBeNull();
    expect(st.breaks).toEqual([]);
    expect(withEdits(read, { 2: { balance: '-1,200' } }).st.txns[2].balance).toBe(-1200);
  });

  const TYPES = { Payment: 'Payment', Receipt: 'Receipt', Contra: 'Contra' };

  it('adds a line the reading missed, filled in from the gap in the balances', () => {
    // The statement has a payment of 200.00 between B and C that was not read.
    const st0 = statement([HEAD, ['01/04/2026', 'A', '', '50.00', '', '950.00'], ['02/04/2026', 'B', '', '50.00', '', '900.00'], ['04/04/2026', 'C', '', '', '300.00', '1,000.00']]);
    expect(st0.breaks).toEqual([{ txn: 2, expected: 1200, found: 1000 }]);
    const start = missingLine(st0, 2);
    expect(start).toEqual({ date: '2026-04-02', out: '200.00', in: '', balance: '700.00' });
    const { st, ids, added, changed, unfinished } = withEdits(st0, { [-1]: { ...start, date: '2026-04-03', narration: ' UPI-ZOMATO ' } }, [{ id: -1, after: 1 }]);
    expect(st.breaks).toEqual([]);
    expect(ids).toEqual([0, 1, -1, 2]);
    expect([...added]).toEqual([2]);
    expect(changed.size).toBe(0);
    expect(unfinished.size).toBe(0);
    expect(st.txns[2]).toMatchObject({ date: '2026-04-03', narration: 'UPI-ZOMATO', out: 200, in: 0, balance: 700, row: 0 });
    expect(statementTotals(st.txns)).toEqual({ out: 300, in: 300 });
    expect(st0.txns).toHaveLength(3);
    const v = toVouchers(st.txns, { bankLedger: 'HDFC Bank', fallback: 'Suspense A/c', rules: [], chosen: { 2: 'Staff Welfare' }, types: TYPES });
    expect(v.map((x) => x.date)).toEqual(['2026-04-01', '2026-04-02', '2026-04-03', '2026-04-04']);
    expect(v[2]).toMatchObject({ type: 'Payment', narration: 'UPI-ZOMATO', entries: [{ ledger: 'Staff Welfare', dr: 200 }, { ledger: 'HDFC Bank', cr: 200 }] });
  });

  it('asks for the date and the amount of an added line, and corrects read lines around it', () => {
    expect(withEdits(read, { [-1]: { date: '2026-04-01' } }, [{ id: -1, after: null }]).unfinished.get(0)).toEqual({ fields: ['out', 'in'], message: 'Type the amount under Money out or Money in.' });
    expect(withEdits(read, { [-1]: { date: '', out: '10' } }, [{ id: -1, after: 2 }]).unfinished.get(3)?.fields).toEqual(['date']);
    expect(withEdits(read, {}, [{ id: -2, after: 0 }]).unfinished.get(1)?.fields).toEqual(['date', 'out', 'in']);
    // A correction stays with its line when a line is added before it.
    const { st, changed } = withEdits(read, { 1: { out: '50' }, [-1]: { date: '2026-04-01', in: '5' } }, [{ id: -1, after: null }]);
    expect(st.txns.map((t) => t.out)).toEqual([0, 50, 50, 0]);
    expect([...changed]).toEqual([2]);
    // Nothing before the first line, and no opening balance printed: no gap to fill.
    expect(missingLine(read, 0)).toEqual({ date: '2026-04-01' });
    // Where the balances already follow, only the date is filled in.
    expect(missingLine(withEdits(read, { 1: { out: '50' } }).st, 2)).toEqual({ date: '2026-04-02' });
  });

  it('notices a closing balance the last line does not reach, and fills the missing line from it', () => {
    const st0 = statement([HEAD, ['01/04/2026', 'A', '', '50.00', '', '950.00'], ['', 'Closing Balance', '', '', '', '1,450.00']]);
    expect(st0.closingGap).toEqual({ last: 950, closing: 1450 });
    expect(missingLine(st0, 1)).toEqual({ date: '2026-04-01', out: '', in: '500.00', balance: '1450.00' });
    const { st } = withEdits(st0, { [-1]: { ...missingLine(st0, 1), narration: 'NEFT CR' } }, [{ id: -1, after: 0 }]);
    expect(st).toMatchObject({ closingGap: null, breaks: [], closing: 1450 });
    expect(read.closingGap).toBeNull();
  });

  it('puts each added line straight after the line it was added after', () => {
    expect(arrange([0, 1, 2], [])).toEqual([0, 1, 2]);
    // Added after line 0, newest first: -2 was added after -1, so it comes first.
    expect(arrange([0, 1, 2], [{ id: -2, after: 0 }, { id: -1, after: 0 }])).toEqual([0, -2, -1, 1, 2]);
    // A line added after an added line, and one before the first line.
    expect(arrange([0, 1], [{ id: -3, after: -1 }, { id: -2, after: null }, { id: -1, after: 1 }])).toEqual([-2, 0, 1, -1, -3]);
    // After a line that is gone: left out, with any added after it.
    expect(arrange([0, 1], [{ id: -2, after: -1 }, { id: -1, after: 7 }])).toEqual([0, 1]);
  });
});

describe('several statements', () => {
  const statement = (r: unknown[][]) => readStatement([{ rows: [HEAD, ...r], layout: detectLayout([HEAD, ...r])! }]);
  const april = statement([
    ['', 'Opening Balance', '', '', '', '1,000.00'],
    ['01/04/2026', 'A', '', '50.00', '', '950.00'],
    ['30/04/2026', 'B', '', '', '100.00', '1,050.00'],
  ]);
  const may = statement([
    ['', 'Opening Balance', '', '', '', '1,050.00'],
    ['02/05/2026', 'C', '', '200.00', '', '850.00'],
    ['31/05/2026', 'D', '', '', '25.00', '875.00'],
    ['', 'Closing Balance', '', '', '', '875.00'],
  ]);

  it('joins statements in date order, whatever order they come in, and checks the balances across them', () => {
    const j = joinStatements([{ key: 1, st: may }, { key: 0, st: april }]);
    expect(j.st.txns.map((t) => t.narration)).toEqual(['A', 'B', 'C', 'D']);
    expect(j.ids).toEqual([0, 1, LINE_SPAN, LINE_SPAN + 1]);
    expect(j.parts).toEqual([
      { key: 0, from: '2026-04-01', to: '2026-04-30', lines: 2, firstId: 0 },
      { key: 1, from: '2026-05-02', to: '2026-05-31', lines: 2, firstId: LINE_SPAN },
    ]);
    expect(j.st).toMatchObject({ opening: 1000, closing: 875, breaks: [], closingGap: null, printed: { opening: 1000, closing: 875 } });
    expect([j.repeated, j.overlaps]).toEqual([0, []]);
  });

  it('points at the join when a statement in between is missing', () => {
    const july = statement([['01/07/2026', 'E', '', '75.00', '', '500.00']]);
    const j = joinStatements([{ key: 0, st: april }, { key: 2, st: july }]);
    expect(j.st.breaks).toEqual([{ txn: 2, expected: 975, found: 500 }]);
    expect(j.parts[1].firstId).toBe(2 * LINE_SPAN);
  });

  it('keeps once the lines two overlapping statements share', () => {
    // 15 April to 15 May: B is in both.
    const middle = statement([
      ['30/04/2026', 'B', '', '', '100.00', '1,050.00'],
      ['02/05/2026', 'C', '', '200.00', '', '850.00'],
    ]);
    const j = joinStatements([{ key: 0, st: april }, { key: 1, st: middle }, { key: 2, st: may }]);
    expect(j.st.txns.map((t) => t.narration)).toEqual(['A', 'B', 'C', 'D']);
    expect(j.ids).toEqual([0, 1, LINE_SPAN + 1, 2 * LINE_SPAN + 1]);
    expect(j.repeated).toBe(2);
    // Which line was kept for each line left out: B of April for B of the middle one, C of the middle one for C of May.
    expect([...j.repeatOf]).toEqual([
      [LINE_SPAN, 1],
      [2 * LINE_SPAN, LINE_SPAN + 1],
    ]);
    expect(j.st.breaks).toEqual([]);
    // The same statement chosen twice adds nothing.
    const twice = joinStatements([{ key: 0, st: april }, { key: 1, st: april }]);
    expect([twice.st.txns.length, twice.repeated, twice.parts[1].lines]).toEqual([2, 2, 0]);
  });

  it('keeps two equal payments on one day, and reports days shared without balances to tell lines apart', () => {
    const same = statement([
      ['01/04/2026', 'TEA', '', '10.00', '', '990.00'],
      ['01/04/2026', 'TEA', '', '10.00', '', '980.00'],
    ]);
    expect(joinStatements([{ key: 0, st: same }]).st.txns).toHaveLength(2);
    const plain = (r: unknown[][]) => {
      const head = ['Date', 'Narration', 'Withdrawal', 'Deposit'];
      return readStatement([{ rows: [head, ...r], layout: detectLayout([head, ...r])! }]);
    };
    const j = joinStatements([
      { key: 0, st: plain([['01/04/2026', 'X', '10.00', ''], ['20/04/2026', 'Y', '5.00', '']]) },
      { key: 1, st: plain([['15/04/2026', 'Z', '7.00', ''], ['20/04/2026', 'Y', '5.00', '']]) },
    ]);
    expect(j.st.txns).toHaveLength(4);
    expect(j.overlaps).toEqual([{ key: 1, before: 0, from: '2026-04-15', to: '2026-04-20', lines: 1 }]);
  });

  it('numbers lines by statement, so corrections stay with their lines when statements come and go', () => {
    const j = joinStatements([{ key: 3, st: april }, { key: 5, st: may }]);
    const { st, ids, changed } = withEdits(j.st, { [5 * LINE_SPAN]: { out: '20' }, [-1]: { date: '2026-05-01', out: '1' } }, [{ id: -1, after: 3 * LINE_SPAN + 1 }], j.ids);
    expect(ids).toEqual([3 * LINE_SPAN, 3 * LINE_SPAN + 1, -1, 5 * LINE_SPAN, 5 * LINE_SPAN + 1]);
    expect(st.txns.map((t) => t.out)).toEqual([50, 0, 1, 20, 0]);
    expect([...changed]).toEqual([3]);
    // Without April, the line added after its last line goes with it; the correction to May stays.
    const k = joinStatements([{ key: 5, st: may }]);
    const later = withEdits(k.st, { [5 * LINE_SPAN]: { out: '20' }, [-1]: { date: '2026-05-01', out: '1' } }, [{ id: -1, after: 3 * LINE_SPAN + 1 }], k.ids);
    expect(later.st.txns.map((t) => t.out)).toEqual([20, 0]);
    expect(k.st.problems).toEqual([]);
  });

  it('says which statement a problem is in', () => {
    const odd = statement([['', 'X', '', '50.00', '', '950.00'], ['01/04/2026', 'A', '', '50.00', '', '950.00']]);
    expect(joinStatements([{ key: 4, st: odd }]).st.problems).toEqual([expect.objectContaining({ key: 4, row: 2 })]);
  });
});

describe('a statement PDF, end to end', () => {
  it('reads every transaction of the sample statement and its balances check out', async () => {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const data = new Uint8Array(fs.readFileSync(path.join(__dirname, 'fixtures', 'statement.pdf')));
    const doc = (await pdfjs.getDocument({ data, verbosity: 0 }).promise) as unknown as PdfDoc;
    const ex = await extractTables(doc, { ocr: 'never', languages: 'auto', mode: 'auto', join: true }, () => {});
    const sources = ex.tables.map((t) => t.rows.map((r) => r.map((c) => (c.hidden ? '' : c.text))));
    const found = findStatement(sources);
    expect(found).toHaveLength(1);
    const st = readStatement(found.map((f) => ({ rows: sources[f.index], layout: f.layout })));
    const expected = (JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'expected-tables.json'), 'utf8')) as Record<string, { rows: string[][] }[]>).statement[0].rows;
    const withMoney = expected.slice(1).filter((r) => r[3] || r[4]);
    expect(st.txns).toHaveLength(withMoney.length);
    expect(st.opening).toBe(25000);
    expect(st.breaks).toEqual([]);
    expect(st.problems).toEqual([]);
    expect(st.txns.at(-1)!.balance).toBe(30844.75);
    const v = toVouchers(st.txns, { bankLedger: 'HDFC Bank', fallback: 'Suspense A/c', rules: STARTER_RULES, chosen: {}, types: { Payment: 'Payment', Receipt: 'Receipt', Contra: 'Contra' } });
    expect(validate(v).summary.invalid).toBe(0);
    expect(v.filter((x) => x.type === 'Contra').length).toBeGreaterThan(0);
  }, 60000);
});
