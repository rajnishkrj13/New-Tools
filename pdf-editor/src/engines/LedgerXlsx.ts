import { columnName, computeLedger, type Ledger, type LedgerCol, type LedgerInputs } from './Ledger';
import { zip } from '../utils/zip';

/**
 * The ledger as an Excel workbook with live formulas: each balance is the balance above it
 * plus credit minus debit (or the other way round, as the PDF does), and the totals are
 * SUMs, so the sheet keeps working when a value is changed in Excel.
 */

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Excel's serial day number of a written date (day first), or null. */
export function excelDate(text: string): number | null {
  const t = text.trim().toLowerCase();
  let d: number, m: number, y: number;
  let r = t.match(/^(\d{1,2})[-/. ]([a-z]{3,9})\.?[-/. ,]+(\d{2,4})$/);
  if (r) {
    d = +r[1];
    m = MONTHS.indexOf(r[2].slice(0, 3)) + 1;
    y = +r[3];
  } else if ((r = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) {
    [y, m, d] = [+r[1], +r[2], +r[3]];
  } else if ((r = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/))) {
    [d, m, y] = [+r[1], +r[2], +r[3]];
  } else return null;
  if (y < 100) y += 2000;
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const ms = Date.UTC(y, m - 1, d);
  const back = new Date(ms);
  if (back.getUTCDate() !== d) return null;
  return Math.round(ms / 86400000) + 25569;
}

/**
 * Cell styles, by index: [number format, font, fill]. 0 plain, 1 heading, 2 date, 3 amount,
 * 4 total label, 5 total amount, 6 plain, 7 changed amount, 8 changed date, 9 changed text.
 */
const XFS: [number, number, number][] = [
  [0, 0, 0],
  [0, 1, 2],
  [164, 0, 0],
  [165, 0, 0],
  [0, 1, 2],
  [165, 1, 2],
  [0, 0, 0],
  [165, 0, 3],
  [164, 0, 3],
  [0, 0, 3],
];
const xf = (numFmt: number, font: number, fill: number) =>
  `<xf numFmtId="${numFmt}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0"${numFmt ? ' applyNumberFormat="1"' : ''}${font ? ' applyFont="1"' : ''}${fill ? ' applyFill="1"' : ''}/>`;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const col = (n: number) => String.fromCharCode(65 + n);

/** Number format of the amounts, in Excel's words. */
function amountFormat(l: Ledger): string {
  const f = l.formats.balance.prefix ? l.formats.balance : l.formats.debit;
  const prefix = f.prefix.trim() ? `"${f.prefix}"` : '';
  const dec = f.decimals > 0 ? `.${'0'.repeat(f.decimals)}` : '';
  const dash = l.formats.debit.zero === '-' || l.formats.credit.zero === '-';
  if (f.group === 'indian') {
    return `[>=10000000]${prefix}##\\,##\\,##\\,##0${dec};[>=100000]${prefix}##\\,##\\,##0${dec};${prefix}#,##0${dec}`;
  }
  const grouped = f.group === 'none' ? `0${dec}` : `#,##0${dec}`;
  return dash ? `${prefix}${grouped};-${prefix}${grouped};"-"` : `${prefix}${grouped};-${prefix}${grouped}`;
}

export function ledgerWorkbook(l: Ledger, inputs: LedgerInputs, title = 'Ledger'): Uint8Array {
  const result = computeLedger(l, inputs);
  const scale = 10 ** l.decimals;
  const hasText = l.rows.some((r) => r.cells.text);
  const present = (c: LedgerCol) => l.rows.some((r) => r.ids[c]);
  // The columns the ledger has, under the document's own headings.
  const keys = (['date', 'text', 'debit', 'credit', 'balance'] as LedgerCol[]).filter(
    (k) => k === 'date' || (k === 'text' ? hasText : k === 'balance' ? l.hasBalance : present(k)),
  );
  const heads = keys.map((k) => columnName(l, k));
  const [cDate, cText, cDr, cCr, cBal] = (['date', 'text', 'debit', 'credit', 'balance'] as LedgerCol[]).map((k) => keys.indexOf(k));
  const changed = new Set(Object.keys(inputs));

  const rows: string[] = [];
  const cell = (c: number, r: number, body: string, style: number, type = '') => `<c r="${col(c)}${r}" s="${style}"${type}>${body}</c>`;
  /** A row's cells in column order, as Excel requires. */
  const rowXml = (r: number, cells: string[]) => {
    const order = (x: string) => x.charCodeAt(6) - 65;
    return `<row r="${r}">${[...cells].sort((a, b) => order(a) - order(b)).join('')}</row>`;
  };
  const text = (c: number, r: number, s: string, style = 0) => cell(c, r, `<is><t xml:space="preserve">${esc(s)}</t></is>`, style, ' t="inlineStr"');
  const num = (c: number, r: number, v: number, style: number) => cell(c, r, `<v>${v}</v>`, style);
  const formula = (c: number, r: number, f: string, v: number, style: number) => cell(c, r, `<f>${esc(f)}</f><v>${v}</v>`, style);

  rows.push(`<row r="1">${heads.map((h, i) => text(i, 1, h, 1)).join('')}</row>`);
  let r = 2;
  let firstEntry = 0;
  let prevBalance = '';
  // A balance carried in from before the first line gets a line of its own.
  if (l.hasBalance && l.rows[0]?.kind !== 'opening' && l.opening !== 0) {
    const label = hasText ? text(cText, r, 'Opening balance') : text(cDate, r, 'Opening balance');
    rows.push(rowXml(r, [label, num(cBal, r, l.opening / scale, 3)]));
    prevBalance = `${col(cBal)}${r}`;
    r++;
  }
  l.rows.forEach((row, i) => {
    const v = result.values[i];
    const cells: string[] = [];
    const dateText = v.date;
    const serial = dateText ? excelDate(dateText) : null;
    const dateChanged = row.ids.date !== undefined && changed.has(row.ids.date);
    if (row.kind === 'total') {
      cells.push(text(hasText ? cText : cDate, r, v.text || v.date || 'Total', 4));
      if (hasText && cDate >= 0) cells.push(text(cDate, r, '', 4));
      const first = firstEntry || 2;
      if (cDr >= 0) cells.push(formula(cDr, r, `SUM(${col(cDr)}${first}:${col(cDr)}${r - 1})`, v.debit / scale, 5));
      if (cCr >= 0) cells.push(formula(cCr, r, `SUM(${col(cCr)}${first}:${col(cCr)}${r - 1})`, v.credit / scale, 5));
      if (l.hasBalance && prevBalance) cells.push(formula(cBal, r, prevBalance, (v.balance ?? 0) / scale, 5));
    } else {
      if (serial !== null) cells.push(num(cDate, r, serial, dateChanged ? 8 : 2));
      else if (dateText) cells.push(text(cDate, r, dateText, dateChanged ? 9 : 0));
      if (hasText && v.text) cells.push(text(cText, r, v.text));
      if (row.kind === 'opening') {
        cells.push(num(cBal, r, (v.balance ?? 0) / scale, 3));
        prevBalance = `${col(cBal)}${r}`;
      } else {
        if (!firstEntry) firstEntry = r;
        const mark = (id?: string) => (id !== undefined && changed.has(id) ? 7 : 3);
        if (cDr >= 0) cells.push(num(cDr, r, v.debit / scale, mark(row.ids.debit)));
        if (cCr >= 0) cells.push(num(cCr, r, v.credit / scale, mark(row.ids.credit)));
        if (l.hasBalance) {
          const [plus, minus] = l.sign === 1 ? [cCr, cDr] : [cDr, cCr];
          const move = `${plus >= 0 ? `+${col(plus)}${r}` : ''}${minus >= 0 ? `-${col(minus)}${r}` : ''}`;
          const f = prevBalance ? `${prevBalance}${move}` : l.opening ? `${l.opening / scale}${move}` : move.replace(/^\+/, '');
          cells.push(formula(cBal, r, f, (v.balance ?? 0) / scale, 3));
          prevBalance = `${col(cBal)}${r}`;
        }
      }
    }
    rows.push(rowXml(r, cells));
    r++;
  });

  const widths = keys.map((k) => (k === 'text' ? 40 : k === 'date' ? 14 : 16));
  const sheet =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
    `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` +
    `<sheetData>${rows.join('')}</sheetData></worksheet>`;
  const fmt = esc(amountFormat(l));
  const styles =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<numFmts count="2"><numFmt numFmtId="164" formatCode="dd-mmm-yyyy"/><numFmt numFmtId="165" formatCode="${fmt}"/></numFmts>` +
    `<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>` +
    `<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/></patternFill></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/></patternFill></fill></fills>` +
    `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="10">${XFS.map(([numFmt, font, fill]) => xf(numFmt, font, fill)).join('')}</cellXfs>` +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
    `</styleSheet>`;
  const sheetName = esc(title.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31).trim() || 'Ledger');
  return zip([
    {
      name: '[Content_Types].xml',
      data:
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
        `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
        `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    },
    {
      name: '_rels/.rels',
      data:
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      name: 'xl/workbook.xml',
      data:
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
        `<sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      data:
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
        `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    { name: 'xl/worksheets/sheet1.xml', data: sheet },
    { name: 'xl/styles.xml', data: styles },
  ]);
}
