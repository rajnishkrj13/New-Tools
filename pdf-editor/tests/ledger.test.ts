import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PDFArray, PDFDocument, PDFName, PDFRef, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  amountCellsToReread,
  cellEditOf,
  columnName,
  computeLedger,
  detectLedger,
  formatAmount,
  mergeCellReadings,
  parseAmount,
  parseInput,
  ruleText,
  scanReadings,
  type Ledger,
  type LedgerPageInput,
} from '../src/engines/Ledger';
import type { RawTextItem } from '../src/types/text';
import { ledgerWorkbook, excelDate } from '../src/engines/LedgerXlsx';
import { exportPdf } from '../src/engines/PdfExporter';
import { analyzeOperatorList, editGlyphs, scanShowOps } from '../src/engines/TextRemover';
import { buildLines, readRawItems } from '../src/engines/PdfTextExtractor';
import { makePageInfo } from '../src/engines/CoordinateMapper';
import { setBundledFontLoader } from '../src/engines/FontManager';
import { setMeasureImpl } from '../src/utils/fontUtils';
import type { PageInfo } from '../src/types/pdf';

const NOTO = join(__dirname, '..', 'node_modules', '@expo-google-fonts', 'noto-sans');
const NOTO_FILES = ['400Regular/NotoSans_400Regular', '700Bold/NotoSans_700Bold', '400Regular_Italic/NotoSans_400Regular_Italic', '700Bold_Italic/NotoSans_700Bold_Italic'];
const fontFile = (bold: boolean) => new Uint8Array(readFileSync(join(NOTO, `${NOTO_FILES[bold ? 1 : 0]}.ttf`)));
const measure = fontkit.create(fontFile(false) as any) as any;
setMeasureImpl((t, _f, size) => (measure.layout(t).advanceWidth / measure.unitsPerEm) * size);
setBundledFontLoader(async (bold, italic) => new Uint8Array(readFileSync(join(NOTO, `${NOTO_FILES[(bold ? 1 : 0) + (italic ? 2 : 0)]}.ttf`))));

const intl = (minor: number) => (minor / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const indian = (minor: number) => {
  const [int, frac] = (minor / 100).toFixed(2).split('.');
  if (int.length <= 3) return `${int}.${frac}`;
  return `${int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${int.slice(-3)}.${frac}`;
};

const right = (page: PDFPage, text: string, x: number, y: number, font: PDFFont, size = 10) =>
  page.drawText(text, { x: x - font.widthOfTextAtSize(text, size), y, size, font, color: rgb(0, 0, 0) });

/** Entries of a petty-cash book: [date, debit, credit] in paise. Every digit appears in the body. */
const ENTRIES: [string, number, number][] = [
  ['01-Apr-2026', 0, 126779],
  ['02-Apr-2026', 6000, 0],
  ['03-Apr-2026', 10000, 0],
  ['04-Apr-2026', 0, 3240000],
  ['05-Apr-2026', 800000, 0],
  ['06-Apr-2026', 2000, 0],
  ['07-Apr-2026', 125050, 0],
  ['08-Apr-2026', 0, 500000],
  ['09-Apr-2026', 34500, 0],
  ['10-Apr-2026', 9900, 0],
  ['11-Apr-2026', 0, 300000],
  ['12-Apr-2026', 630000, 0],
  ['13-Apr-2026', 7000, 0],
  ['14-Apr-2026', 23400, 0],
  ['15-Apr-2026', 0, 1000000],
  ['16-Apr-2026', 450000, 0],
  ['17-Apr-2026', 2500, 0],
  ['18-Apr-2026', 16600, 0],
  ['19-Apr-2026', 95000, 0],
  ['20-Apr-2026', 0, 250000],
  ['21-Apr-2026', 47600, 0],
  ['22-Apr-2026', 1000, 0],
  ['23-Apr-2026', 20200, 0],
  ['24-Apr-2026', 0, 400000],
  ['25-Apr-2026', 1400000, 0],
];

/**
 * A ledger as Excel prints a wide sheet: Date, Debit and Credit of every row first, then the
 * Running Balance column on pages of its own. Totals in bold at the end.
 */
async function splitLedger(subset: boolean) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const reg = await doc.embedFont(fontFile(false), { subset });
  const bold = await doc.embedFont(fontFile(true), { subset });
  const money = (m: number) => (m ? `₹${intl(m)}` : '-');
  let bal = 0;
  const rows = ENTRIES.map(([d, dr, cr]) => {
    bal += cr - dr;
    return { d, dr, cr, bal };
  });
  const totals = { dr: rows.reduce((s, r) => s + r.dr, 0), cr: rows.reduce((s, r) => s + r.cr, 0) };
  const perPage = 15;
  const chunks = [rows.slice(0, perPage), rows.slice(perPage)];
  chunks.forEach((chunk, p) => {
    const page = doc.addPage([612, 792]);
    let y = 700;
    if (p === 0) {
      page.drawText('PETTY CASH LEDGER', { x: 60, y: 750, size: 16, font: bold });
      right(page, 'Date', 120, y, bold);
      right(page, 'Debit (₹)', 260, y, bold);
      right(page, 'Credit (₹)', 380, y, bold);
      y -= 16;
    }
    for (const r of chunk) {
      right(page, r.d, 120, y, reg);
      right(page, money(r.dr), 260, y, reg);
      right(page, money(r.cr), 380, y, reg);
      y -= 16;
    }
    if (p === chunks.length - 1) {
      right(page, `₹${intl(totals.dr)}`, 260, y, bold);
      right(page, `₹${intl(totals.cr)}`, 380, y, bold);
    }
  });
  chunks.forEach((chunk, p) => {
    const page = doc.addPage([612, 792]);
    let y = 700;
    if (p === 0) {
      right(page, 'Running Balance (₹)', 200, y, bold);
      y -= 16;
    }
    for (const r of chunk) {
      right(page, `₹${intl(r.bal)}`, 200, y, reg);
      y -= 16;
    }
    if (p === chunks.length - 1) right(page, `₹${intl(bal)}`, 200, y, bold);
  });
  return { bytes: await doc.save(), totals, closing: bal };
}

/** A one-page cash book: Date | Particulars | Dr | Cr | Balance, Indian digit groups, empty cells for zero. */
async function cashBook() {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const reg = await doc.embedFont(fontFile(false), { subset: true });
  const page = doc.addPage([612, 792]);
  const lines: [string, string, number, number][] = [
    ['01/04/2026', 'Opening cash', 12500000, 0],
    ['02/04/2026', 'Office rent', 0, 4500000],
    ['03/04/2026', 'Sales receipt', 2345678, 0],
    ['04/04/2026', 'Stationery', 0, 98760],
    ['05/04/2026', 'Bank deposit', 0, 1000000],
  ];
  let y = 700;
  page.drawText('Date', { x: 40, y, size: 10, font: reg });
  page.drawText('Particulars', { x: 110, y, size: 10, font: reg });
  right(page, 'Dr', 330, y, reg);
  right(page, 'Cr', 430, y, reg);
  right(page, 'Balance', 540, y, reg);
  let bal = 0;
  for (const [d, t, dr, cr] of lines) {
    y -= 16;
    bal += dr - cr;
    page.drawText(d, { x: 40, y, size: 10, font: reg });
    page.drawText(t, { x: 110, y, size: 10, font: reg });
    if (dr) right(page, indian(dr), 330, y, reg);
    if (cr) right(page, indian(cr), 430, y, reg);
    right(page, indian(bal), 540, y, reg);
  }
  return { bytes: await doc.save(), closing: bal };
}

async function read(bytes: Uint8Array) {
  const doc = await pdfjs.getDocument({ data: bytes.slice(), useSystemFonts: false, verbosity: 0 }).promise;
  const pages: LedgerPageInput[] = [];
  const infos: PageInfo[] = [];
  for (let i = 0; i < doc.numPages; i++) {
    const p = await doc.getPage(i + 1);
    const info = makePageInfo({ id: `p${i}`, source: 'main', srcIndex: i, viewBox: p.view as any, userUnit: 1, baseRotation: p.rotate }, i);
    const { items } = await readRawItems(p as any, info);
    pages.push({ index: i, id: info.id, lines: buildLines(items, i) });
    infos.push(info);
  }
  const analyzeText = async (i: number) => {
    const p: any = await doc.getPage(i + 1);
    return analyzeOperatorList(await p.getOperatorList(), pdfjs.OPS as any, infos[i].viewTransform, (name) => {
      for (const objs of [p.commonObjs, p.objs]) {
        try {
          if (objs?.has(name)) {
            const f = objs.get(name);
            return { fontMatrix0: f?.fontMatrix?.[0] ?? 0.001, vertical: !!f?.vertical };
          }
        } catch {
          /* not resolved */
        }
      }
      return null;
    });
  };
  return { doc, pages, infos, analyzeText };
}

/** Works the ledger out with `inputs` and saves the PDF, as the editor does. */
async function saveWith(bytes: Uint8Array, ledger: Ledger, inputs: Record<string, string>) {
  const src = await read(bytes);
  const res = computeLedger(ledger, inputs);
  const objects = res.plans.map((p, i) => cellEditOf(p, `c${i}`, { bold: false, italic: false, color: '#000000', maskColor: '#ffffff' }));
  const out = await exportPdf({ bytes, pages: src.infos, objects, assets: {}, analyzeText: src.analyzeText });
  return { out, res };
}

const allText = async (bytes: Uint8Array) => {
  const doc = await pdfjs.getDocument({ data: bytes.slice(), useSystemFonts: false, verbosity: 0 }).promise;
  const out: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) out.push(...((await (await doc.getPage(i)).getTextContent()).items as any[]).map((t) => t.str));
  return out;
};

describe('amounts', () => {
  it('reads amounts written in many ways', () => {
    const p = (s: string) => {
      const a = parseAmount(s);
      return a && a !== 'dash' ? a.value : a;
    };
    expect(p('₹1,250.75')).toBe(1250.75);
    expect(p('1,23,456.00')).toBe(123456);
    expect(p('(₹100.00)')).toBe(-100);
    expect(p('-$12.5')).toBe(-12.5);
    expect(p('Rs. 500')).toBe(500);
    expect(p('1,234.00 Cr')).toBe(-1234);
    expect(p('-')).toBe('dash');
    expect(p('01-Apr-2026')).toBeNull();
    expect(p('495 source transactions')).toBeNull();
    expect((parseAmount('1,23,456.00') as any).group).toBe('indian');
    expect((parseAmount('345,146.47') as any).group).toBe('intl');
  });

  it('writes amounts the way the column does', () => {
    const base = { prefix: '₹', suffix: '', decimals: 2, group: 'intl' as const, zero: '-', negative: 'minus' as const, dr: ' Dr', cr: ' Cr' };
    expect(formatAmount(12345678, 2, base)).toBe('₹123,456.78');
    expect(formatAmount(0, 2, base)).toBe('-');
    expect(formatAmount(-1500, 2, base)).toBe('-₹15.00');
    expect(formatAmount(12345678, 2, { ...base, prefix: '', group: 'indian', zero: '' })).toBe('1,23,456.78');
    expect(formatAmount(-5000, 2, { ...base, negative: 'drcr' })).toBe('₹50.00 Cr');
    expect(parseInput('1,500.50', 2)).toBe(150050);
    expect(parseInput('₹ 60', 2)).toBe(6000);
    expect(parseInput('', 2)).toBe(0);
    expect(parseInput('abc', 2)).toBeNull();
  });
});

describe('ledger of a sheet printed in two halves', () => {
  it('finds the columns, joins the halves row by row and knows the totals', async () => {
    const { bytes, totals, closing } = await splitLedger(true);
    const { pages } = await read(bytes);
    const l = detectLedger(pages)!;
    expect(l).toBeTruthy();
    expect(l.split).toBe(true);
    expect(l.rows.filter((r) => r.kind === 'entry')).toHaveLength(ENTRIES.length);
    expect(l.rows[l.rows.length - 1].kind).toBe('total');
    expect(l.sign).toBe(1);
    expect(l.mismatches).toEqual([]);
    // Row 3 (index 2) has its balance on page 3.
    expect(l.rows[2].balancePage).toBe(2);
    expect(l.rows[20].mainPage).toBe(1);
    expect(l.rows[20].balancePage).toBe(3);
    const none = computeLedger(l, {});
    expect(none.plans).toEqual([]);
    expect(none.totals).toEqual({ debit: totals.dr, credit: totals.cr, closing });
  });

  it('changes a debit: every later balance and the totals follow, in the PDF’s own font', async () => {
    const { bytes, totals, closing } = await splitLedger(false);
    const { pages } = await read(bytes);
    const l = detectLedger(pages)!;
    // 60.00 -> 160.00 on the second line.
    const { out, res } = await saveWith(bytes, l, { [l.rows[1].ids.debit!]: '160' });
    expect(res.errors).toEqual({});
    expect(out.warnings).toEqual([]);
    const after = await read(out.bytes);
    const l2 = detectLedger(after.pages)!;
    expect(l2.mismatches).toEqual([]);
    expect(l2.rows[1].cells.debit!.text).toBe('₹160.00');
    const total = l2.rows[l2.rows.length - 1];
    expect(total.cells.debit!.text).toBe(`₹${intl(totals.dr + 10000)}`);
    expect(total.cells.balance!.text).toBe(`₹${intl(closing - 10000)}`);
    for (let i = 1; i < ENTRIES.length; i++) {
      expect(l2.rows[i].cells.balance!.text).toBe(`₹${intl(parseInt(l.rows[i].cells.balance!.text.replace(/[₹,.]/g, ''), 10) - 10000)}`);
    }
    // Same font as the unchanged text of the column, ending where the old text ended.
    expect(l2.rows[1].cells.debit!.fontName).toBe(l2.rows[2].cells.debit!.fontName);
    expect(l2.rows[1].cells.debit!.right).toBeCloseTo(l.rows[1].cells.debit!.right, 2);
    expect(l2.rows[5].cells.balance!.fontName).toBe(l2.rows[6].cells.balance!.fontName);
    // The old values are gone from the file's text.
    const text = await allText(out.bytes);
    expect(text).not.toContain(`₹${intl(closing)}`);
  });

  it('writes digits the bold font never used from its font program, or a sibling weight when it has none', async () => {
    // Whole fonts embedded: the bold digits come from the font program itself.
    {
      const { bytes, totals } = await splitLedger(false);
      const l = detectLedger((await read(bytes)).pages)!;
      const { out } = await saveWith(bytes, l, { [l.rows[1].ids.debit!]: '888.88' });
      expect(out.warnings).toEqual([]);
      const l2 = detectLedger((await read(out.bytes)).pages)!;
      const total = l2.rows[l2.rows.length - 1].cells.debit!;
      expect(total.text).toBe(`₹${intl(totals.dr - 6000 + 88888)}`);
      expect(total.fontName).toBe(l2.rows[l2.rows.length - 1].cells.credit!.fontName);
    }

    // Subset fonts: a digit the bold subset lacks is written in the regular weight, drawn heavier.
    {
      const { bytes, totals } = await splitLedger(true);
      const l = detectLedger((await read(bytes)).pages)!;
      const { out } = await saveWith(bytes, l, { [l.rows[1].ids.debit!]: '888.88' });
      expect(out.warnings.join(' ')).toMatch(/another weight of the PDF's own typeface/);
      const text = await allText(out.bytes);
      expect(text).toContain(`₹${intl(totals.dr - 6000 + 88888)}`);
    }
  });

  it('turns a dash into an amount and an amount into a dash', async () => {
    const { bytes } = await splitLedger(true);
    const l = detectLedger((await read(bytes)).pages)!;
    const { out } = await saveWith(bytes, l, { [l.rows[2].ids.credit!]: '50', [l.rows[2].ids.debit!]: '' });
    const l2 = detectLedger((await read(out.bytes)).pages)!;
    expect(l2.rows[2].cells.credit!.text).toBe('₹50.00');
    expect(l2.rows[2].cells.debit!.text).toBe('-');
    expect(l2.mismatches).toEqual([]);
  });
});

describe('ledger with every column on the page', () => {
  it('learns that the balance grows with debits and fills an empty cell', async () => {
    const { bytes, closing } = await cashBook();
    const l = detectLedger((await read(bytes)).pages)!;
    expect(l.split).toBe(false);
    expect(l.sign).toBe(-1);
    expect(l.formats.balance.group).toBe('indian');
    expect(l.rows).toHaveLength(5);
    expect(l.rows[1].cells.text!.text).toBe('Office rent');
    // The first line has no Cr: typing one writes it into the empty cell.
    const { out, res } = await saveWith(bytes, l, { [l.rows[0].ids.credit!]: '1000' });
    expect(res.plans.find((p) => p.col === 'credit')!.orig).toBeNull();
    const l2 = detectLedger((await read(out.bytes)).pages)!;
    expect(l2.rows[0].cells.credit!.text).toBe('1,000.00');
    expect(l2.rows[0].cells.credit!.right).toBeCloseTo(l.rows[1].cells.credit!.right, 1);
    expect(l2.rows[4].cells.balance!.text).toBe(indian(closing - 100000));
    expect(l2.mismatches).toEqual([]);
  });
});

describe('writing into the page text', () => {
  it('writes new text in place of old glyphs and keeps every other glyph where it was', () => {
    const stream = new TextEncoder().encode('BT /F1 10 Tf 0 0 Td (12.50 99) Tj ET');
    const chars = [...'12.50 99'];
    const info = [
      {
        editable: true,
        upright: true,
        unit: 0.01,
        tc: 0,
        tw: 0,
        glyphs: chars.map((ch, k) => ({ x: k * 5 + 2.5, y: 5, left: k * 5, right: k * 5 + 5, unicode: ch, w0: 500, comp: -500 })),
      },
    ];
    const encoder = {
      encode: (text: string, seen: Map<string, { code: number[]; w0: number }>) => {
        const g = [...text].map((ch) => seen.get(ch));
        return g.every(Boolean) ? { codes: g.map((x) => x!.code), widths: g.map((x) => x!.w0) } : null;
      },
    };
    // "12.50" becomes "9.50", ending where "12.50" ended.
    const res = editGlyphs(stream, info as any, [], [{ anchor: { x: 0, y: 0, width: 25, height: 10 }, replace: true, text: '9.50', left: 0, right: 25, align: 'right' }], () => encoder);
    if ('error' in res) throw new Error(res.error);
    expect(res.inserted).toEqual([true]);
    expect(res.removedPerInsert).toEqual([5]);
    // Where each glyph of the new text operator lands, in thousandths of the font size.
    const op = scanShowOps(res.bytes)[0];
    const placed: [string, number][] = [];
    let pen = 0;
    for (const e of op.elems) {
      if (typeof e === 'number') pen -= e;
      else
        for (const byte of e) {
          placed.push([String.fromCharCode(byte), pen]);
          pen += 500;
        }
    }
    expect(placed).toEqual([
      ['9', 500],
      ['.', 1000],
      ['5', 1500],
      ['0', 2000],
      [' ', 2500],
      ['9', 3000],
      ['9', 3500],
    ]);
  });
});

describe('Excel workbook', () => {
  it('has the entries with balance formulas and total SUMs', async () => {
    const { bytes } = await splitLedger(true);
    const l = detectLedger((await read(bytes)).pages)!;
    const book = ledgerWorkbook(l, { [l.rows[1].ids.debit!]: '160' }, 'Petty cash');
    // Stored ZIP: find the sheet by its name.
    const s = new TextDecoder().decode(book);
    expect(s.startsWith('PK')).toBe(true);
    const sheet = s.slice(s.indexOf('<worksheet'), s.indexOf('</worksheet>') + 12);
    expect(sheet).toContain('<f>C2-B2</f>');
    expect(sheet).toContain('<f>D2+C3-B3</f>');
    expect(sheet).toContain(`<f>SUM(B2:B${ENTRIES.length + 1})</f>`);
    // The changed debit is marked and holds the new value.
    expect(sheet).toMatch(/<c r="B3" s="7"><v>160<\/v><\/c>/);
    expect(s).toContain('<sheet name="Petty cash"');
    expect(excelDate('01-Apr-2026')).toBe(46113);
    expect(excelDate('31/12/2026')).toBe(46387);
    expect(excelDate('31-Feb-2026')).toBeNull();
  });
});

// ---- any headings, no headings, scans -------------------------------------------------------------

const textWidth = (t: string, size: number) => (measure.layout(t).advanceWidth / measure.unitsPerEm) * size;

/** A word as text recognition reports it, on a page tilted by `tilt` radians. */
function word(str: string, x: number, baseline: number, size = 10, tilt = 0, scan = true): RawTextItem {
  return {
    str,
    x: x - tilt * baseline,
    baseline: baseline + tilt * x,
    width: textWidth(str, size),
    fontSize: size,
    fontName: scan ? 'ocr' : 'f1',
    realFontName: scan ? 'Scanned text: sans-serif' : 'Helvetica',
    generic: 'sans-serif',
    ascent: 0.9,
    descent: -0.25,
    angle: 0,
  };
}
const rightWord = (str: string, right: number, baseline: number, size = 10, tilt = 0, scan = true) => word(str, right - textWidth(str, size), baseline, size, tilt, scan);

/** Lines of a cash book: [date, details, out, in] in paise; the balance follows. */
const CASH: [string, string, number, number][] = [
  ['01-04-2026', 'Opening cash', 0, 500000],
  ['02-04-2026', 'Milk', 4500, 0],
  ['03-04-2026', 'Bus fare', 2000, 0],
  ['04-04-2026', 'From bank', 0, 150000],
  ['05-04-2026', 'Rent', 120000, 0],
  ['06-04-2026', 'Vegetables', 8750, 0],
  ['07-04-2026', 'Sold scrap', 0, 25000],
  ['08-04-2026', 'Electricity', 31280, 0],
];

/** Rows of a cash book page with the given headings, as recognised words (or vector text). */
function cashBookWords(heads: string[], opts: { tilt?: number; scan?: boolean; misread?: boolean } = {}) {
  const { tilt = 0, scan = true, misread = false } = opts;
  const items: RawTextItem[] = [];
  const cols = { date: 60, text: 130, out: 330, in: 420, bal: 520 };
  let y = 120;
  items.push(word(heads[0], cols.date, y, 10, tilt, scan), word(heads[1], cols.text, y, 10, tilt, scan));
  items.push(rightWord(heads[2], cols.out, y, 10, tilt, scan), rightWord(heads[3], cols.in, y, 10, tilt, scan), rightWord(heads[4], cols.bal, y, 10, tilt, scan));
  let bal = 0;
  const money = (m: number) => `₹${intl(m)}`;
  CASH.forEach(([d, t, out, inn], i) => {
    y += 18;
    bal += inn - out;
    items.push(word(d, cols.date, y, 10, tilt, scan));
    let x = cols.text;
    for (const w of t.split(' ')) {
      items.push(word(w, x, y, 10, tilt, scan));
      x += textWidth(w + ' ', 10);
    }
    // What recognition gets wrong: ₹ read as %, O for 0, a table rule read as |.
    let outText = out ? money(out) : '-';
    let balText = money(bal);
    if (misread && i === 4) outText = `%${intl(out)}`;
    if (misread && i === 5) outText = money(out).replace(/0/g, 'O');
    if (misread && i === 6) balText = `${money(bal)}|`;
    items.push(rightWord(outText, cols.out + (misread && i === 6 ? 0 : 0), y, 10, tilt, scan));
    items.push(rightWord(inn ? money(inn) : '-', cols.in, y, 10, tilt, scan));
    items.push(rightWord(balText, cols.bal + (misread && i === 6 ? textWidth('|', 10) : 0), y, 10, tilt, scan));
  });
  return { items, closing: bal };
}

const pageOf = (items: RawTextItem[], scan: boolean, index = 0): LedgerPageInput => ({ index, id: `p${index}`, lines: buildLines(items, index), scan });

describe('ledgers with any headings', () => {
  it('finds the columns from the arithmetic when the headings are words it does not know', () => {
    const { items, closing } = cashBookWords(['On', 'What for', 'Given', 'Got', 'Left'], { scan: false });
    const l = detectLedger([pageOf(items, false)])!;
    expect(l).toBeTruthy();
    expect(l.inferred).toBe(true);
    expect(l.scanned).toBe(false);
    expect(l.rows).toHaveLength(CASH.length);
    expect(l.labels).toMatchObject({ debit: 'Given', credit: 'Got', balance: 'Left', date: 'On', text: 'What for' });
    expect(l.sign).toBe(1);
    expect(l.mismatches).toEqual([]);
    expect(columnName(l, 'debit')).toBe('Given');
    expect(ruleText(l)).toBe('Left = previous balance + Got − Given');
    expect(l.rows[1].cells.text!.text).toBe('Milk');
    expect(computeLedger(l, {}).totals.closing).toBe(closing);
    // Changing an amount moves every balance after it.
    const res = computeLedger(l, { [l.rows[1].ids.debit!]: '100' });
    expect(res.totals.closing).toBe(closing - 5500);
    expect(res.plans.filter((p) => p.col === 'balance')).toHaveLength(CASH.length - 1);
  });

  it('knows Hindi headings', () => {
    const { items } = cashBookWords(['दिनांक', 'विवरण', 'नामे', 'जमा', 'शेष'], { scan: false });
    const l = detectLedger([pageOf(items, false)])!;
    expect(l.inferred).toBe(false);
    expect(l.labels).toMatchObject({ date: 'दिनांक', text: 'विवरण', debit: 'नामे', credit: 'जमा', balance: 'शेष' });
    expect(l.mismatches).toEqual([]);
  });

  it('takes a list of amounts with its total at the end, without any headings', () => {
    const items: RawTextItem[] = [];
    const amounts = [12000, 4550, 99900, 25];
    amounts.forEach((a, i) => {
      items.push(word(`Item ${i + 1}`, 60, 100 + i * 16, 10, 0, false), rightWord(intl(a), 300, 100 + i * 16, 10, 0, false));
    });
    const total = amounts.reduce((s, a) => s + a, 0);
    items.push(rightWord(intl(total), 300, 100 + amounts.length * 16, 10, 0, false));
    const l = detectLedger([pageOf(items, false)])!;
    expect(l.inferred).toBe(true);
    expect(l.hasBalance).toBe(false);
    expect(l.rows[l.rows.length - 1].kind).toBe('total');
    expect(columnName(l, 'debit')).toBe('Amount');
    const res = computeLedger(l, { [l.rows[0].ids.debit!]: '200' });
    expect(res.plans.find((p) => l.rows[p.row].kind === 'total')!.text).toBe(intl(total - 12000 + 20000));
  });
});

describe('page content the file does not have, or shares between pages', () => {
  it('changes numbers on a page that lists a content part missing from the file', async () => {
    const { bytes, closing } = await cashBook();
    const doc = await PDFDocument.load(bytes);
    const page = doc.getPage(0);
    const contents = page.node.Contents()!;
    const list = contents instanceof PDFArray ? contents : doc.context.obj([page.node.get(PDFName.of('Contents'))!]);
    list.push(PDFRef.of(9999));
    page.node.set(PDFName.of('Contents'), list);
    const broken = await doc.save();
    const l = detectLedger((await read(broken)).pages)!;
    const { out } = await saveWith(broken, l, { [l.rows[1].ids.credit!]: '46000' });
    expect(out.warnings.join(' ')).not.toMatch(/could not be taken out/);
    expect(out.removedGlyphs).toBeGreaterThan(0);
    const text = (await allText(out.bytes)).join('|');
    expect(text).toContain(indian(closing - 100000));
    expect(text).not.toContain(indian(closing));
  });

  it('keeps content a deleted page shared with a page that stays', async () => {
    const { bytes } = await cashBook();
    const doc = await PDFDocument.load(bytes);
    const [copy] = await doc.copyPages(doc, [0]);
    doc.addPage(copy);
    // The second page draws with the very same content as the first.
    copy.node.set(PDFName.of('Contents'), doc.getPage(0).node.get(PDFName.of('Contents'))!);
    const shared = await doc.save();
    const src = await read(shared);
    const out = await exportPdf({ bytes: shared, pages: [src.infos[0]], objects: [], assets: {}, analyzeText: src.analyzeText });
    const text = await allText(out.bytes);
    expect(text).toContain('Office rent');
    expect(text).toContain('Balance');
  });
});

describe('ledgers with centred amounts', () => {
  // A bank statement: amounts centred in their columns, a Ref No column of dashes, headings
  // drawn as pictures except "Balance", and descriptions over several lines, the first just
  // above the line with the date and amounts.
  const mid = (str: string, cx: number, y: number) => word(str, cx - textWidth(str, 8) / 2, y, 8, 0, false);
  const lines: [string, number, number][] = [
    ['06/04/2026', 15000, 0],
    ['07/04/2026', 4500, 0],
    ['08/04/2026', 0, 1825000],
    ['09/04/2026', 600000, 0],
    ['11/04/2026', 127500, 0],
    ['11/04/2026', 6000, 0],
  ];
  function statement() {
    const items: RawTextItem[] = [mid('Balance', 530, 38)];
    let bal = 123456;
    lines.forEach(([d, out, inn], i) => {
      const y = 75 + i * 50;
      bal += inn - out;
      items.push(word('WDL TFR', 138, y - 7.2, 8, 0, false), word('UPI/DR/0001/someone', 138, y + 2.2, 8, 0, false), word('BRANCH', 138, y + 30, 8, 0, false));
      items.push(word(d, 27.5, y, 8, 0, false), word(d, 82.5, y, 8, 0, false), mid('-', 305, y));
      items.push(mid(out ? intl(out) : '-', 367.5, y), mid(inn ? intl(inn) : '-', 447.5, y), mid(intl(bal), 530, y));
    });
    return { items, closing: bal };
  }

  it('finds centred columns, a credit column with one amount among dashes, and not the Ref No dashes', () => {
    const { items, closing } = statement();
    const l = detectLedger([pageOf(items, false)])!;
    expect(l.rows).toHaveLength(lines.length);
    expect(l.mismatches).toEqual([]);
    expect(l.rows.map((r) => r.cells.debit?.text)).toEqual(['150.00', '45.00', '-', '6,000.00', '1,275.00', '60.00']);
    expect(l.rows[2].cells.credit!.text).toBe('18,250.00');
    expect(l.labels.balance).toBe('Balance');
    // The first line of a description is not a heading.
    expect(l.labels.text).toBeUndefined();
    expect(l.rows[0].places.debit!.align).toBe('center');
    expect(computeLedger(l, {}).totals.closing).toBe(closing);
    // A new amount is centred where the old one was.
    const res = computeLedger(l, { [l.rows[1].ids.debit!]: '1350' });
    const debit = res.plans.find((p) => p.row === 1 && p.col === 'debit')!;
    expect(debit.text).toBe('1,350.00');
    expect(debit.align).toBe('center');
    expect((debit.left + debit.right) / 2).toBeCloseTo(367.5, 1);
    const bal = res.plans.find((p) => p.row === 5 && p.col === 'balance')!;
    expect(bal.text).toBe(intl(closing - 130500));
    expect((bal.left + bal.right) / 2).toBeCloseTo(530, 1);
  });

  it('points at a changed credit whose balances were not changed with it', () => {
    const { items } = statement();
    items.find((i) => i.str === '18,250.00')!.str = '27,400.00';
    const l = detectLedger([pageOf(items, false)])!;
    expect(l.rows[2].cells.credit!.text).toBe('27,400.00');
    expect(l.mismatches).toEqual([2]);
  });
});

describe('scanned ledgers', () => {
  it('straightens a tilted scan, fixes misread characters and keeps the real place of each number', () => {
    const tilt = 0.012;
    const { items, closing } = cashBookWords(['Dt', 'Remarks', 'Kharcha', 'Aamad', 'Bachat'], { tilt, misread: true });
    const l = detectLedger([pageOf(items, true)])!;
    expect(l).toBeTruthy();
    expect(l.scanned).toBe(true);
    expect(l.inferred).toBe(true);
    expect(Math.abs(l.skews[0] - tilt)).toBeLessThan(0.0025);
    expect(l.rows).toHaveLength(CASH.length);
    expect(l.mismatches).toEqual([]);
    expect(l.labels).toMatchObject({ debit: 'Kharcha', credit: 'Aamad', balance: 'Bachat' });
    expect(l.rows[4].cells.debit!.text).toBe('₹1,200.00');
    expect(l.rows[5].cells.debit!.text).toBe('₹87.50');
    expect(l.rows[6].cells.balance!.text.endsWith('|')).toBe(false);
    expect(computeLedger(l, {}).totals.closing).toBe(closing);

    const res = computeLedger(l, { [l.rows[2].ids.debit!]: '25' });
    const bal = res.plans.find((p) => p.row === 3 && p.col === 'balance')!;
    // Placed where the old number really is on the tilted page.
    expect(Math.abs(bal.right - bal.orig!.ink!.right)).toBeLessThan(0.6);
    expect(Math.abs(bal.baseline - bal.orig!.ink!.baseline)).toBeLessThan(0.6);
    const o = cellEditOf(bal, 'x', { bold: false, italic: false, color: '#111111', maskColor: '#f4f1ea' });
    expect(o.scan).toBe(true);
    expect(o.orig!.x).toBeCloseTo(bal.orig!.ink!.x, 5);
  });

  it('settles numbers whose ₹ sign was read as a digit by the arithmetic', () => {
    expect(scanReadings('345.00')).toEqual(['345.00', '₹45.00']);
    expect(scanReadings('₹45.00')).toEqual(['₹45.00']);
    expect(scanReadings('1 1500.00')).toEqual(['₹1500.00', '1500.00']);
    const { items, closing } = cashBookWords(['Dt', 'Remarks', 'Kharcha', 'Aamad', 'Bachat'], { tilt: 0.008 });
    const misread = (from: string, to: string) => (items.find((i) => i.str === from)!.str = to);
    misread('₹45.00', '345.00');
    misread('₹6,435.00', '36,435.00');
    misread('₹1,200.00', '71,200.00');
    // The first line has no balance before it: the reading that opens the book from nothing.
    items.find((i) => i.str === '₹5,000.00' && i.x < 400)!.str = '35,000.00';
    const l = detectLedger([pageOf(items, true)])!;
    expect(l.mismatches).toEqual([]);
    expect(l.rows[0].cells.credit!.text).toBe('₹5,000.00');
    expect(l.opening).toBe(0);
    expect(l.rows[1].cells.debit!.text).toBe('₹45.00');
    expect(l.rows[3].cells.balance!.text).toBe('₹6,435.00');
    expect(l.rows[4].cells.debit!.text).toBe('₹1,200.00');
    expect(computeLedger(l, {}).totals.closing).toBe(closing);
  });

  it('reads amounts the page reading missed again, cell by cell, and puts them in', () => {
    const { items, closing } = cashBookWords(['Dt', 'Remarks', 'Kharcha', 'Aamad', 'Bachat'], { tilt: 0.01 });
    const missing = ['₹87.50', '₹5,147.50', '₹250.00'];
    const gone = items.filter((i) => missing.includes(i.str));
    const kept = items.filter((i) => !missing.includes(i.str));
    const areas = amountCellsToReread(pageOf(kept, true));
    const inside = (a: (typeof areas)[number], g: RawTextItem) => {
      const cx = g.x + g.width / 2;
      return cx >= a.x && cx <= a.x + a.width && g.baseline >= a.y && g.baseline <= a.y + a.height;
    };
    for (const g of gone) expect(areas.filter((a) => inside(a, g))).toHaveLength(1);
    // Cells read alone come back as digits: the ₹ is not in the character list (often a 3).
    const reads = areas.map((a) => {
      const g = gone.find((x) => inside(a, x));
      return g ? { text: g.str.replace('₹', '3'), x: g.x, width: g.width, baseline: g.baseline } : null;
    });
    const l = detectLedger([pageOf(mergeCellReadings(kept, areas, reads), true)])!;
    expect(l.mismatches).toEqual([]);
    expect(l.rows[5].cells.debit!.text).toBe('₹87.50');
    expect(l.rows[6].cells.credit!.text).toBe('₹250.00');
    expect(computeLedger(l, {}).totals.closing).toBe(closing);
    // Read without its ₹ sign, a number typed in that cell still gets the column's sign.
    const noSign = mergeCellReadings(kept, areas, reads.map((r) => r && { ...r, text: r.text.replace(/^3/, '') }));
    const l2 = detectLedger([pageOf(noSign, true)])!;
    expect(l2.rows[5].cells.debit!.text).toBe('87.50');
    expect(computeLedger(l2, { [l2.rows[5].ids.debit!]: '90' }).plans.find((p) => p.row === 5 && p.col === 'debit')!.text).toBe('₹90.00');
    // A stray mark read as a lone digit where amounts have paise is not taken.
    const stray = mergeCellReadings(kept, areas, areas.map((a) => ({ text: '2', x: a.x, width: 4, baseline: a.y + a.height - 3 })));
    expect(stray).toHaveLength(kept.length);
  });

  it('covers the old number on a scan and writes the new one as real text', async () => {
    const { items, closing } = cashBookWords(['Dt', 'Remarks', 'Kharcha', 'Aamad', 'Bachat']);
    const doc = await PDFDocument.create();
    const page = doc.addPage([612, 792]);
    // The "picture" of the page: a slightly yellow sheet.
    page.drawRectangle({ x: 0, y: 0, width: 612, height: 792, color: rgb(0.96, 0.95, 0.9) });
    const bytes = await doc.save();
    const src = await read(bytes);
    const l = detectLedger([pageOf(items, true)])!;
    const res = computeLedger(l, { [l.rows[1].ids.debit!]: '50' });
    const objects = res.plans.map((p, i) => cellEditOf(p, `c${i}`, { bold: false, italic: false, color: '#111111', maskColor: '#f5f2e6' }));
    const out = await exportPdf({ bytes, pages: src.infos, objects, assets: {}, analyzeText: src.analyzeText, ocrText: { 0: items } });
    expect(out.warnings).toEqual([]);
    expect(out.notes.join(' ')).toMatch(/covered with the paper colour/);
    // ₹ comes from another font than the digits: the pieces are joined to compare.
    const text = (await allText(out.bytes)).join('|').replace(/₹\|/g, '₹');
    const newClosing = `₹${intl(closing - 500)}`;
    expect(text).toContain(newClosing);
    expect(text).toContain('₹50.00');
    // The old numbers are not left in the searchable text.
    expect(text).not.toContain(`₹${intl(closing)}`);
    expect(text).not.toContain('₹45.00');
    // Untouched recognised words still are.
    expect(text).toContain('Electricity');
  });
});
