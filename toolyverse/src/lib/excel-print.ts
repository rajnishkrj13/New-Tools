/**
 * Lays out an Excel workbook (.xlsx) as one HTML page for the browser to print to PDF: column
 * widths, row heights, hidden rows and columns, merged cells, fonts, fills, borders, alignment,
 * number formats (with SheetJS's Excel formatter, so ₹, Indian digit grouping and dates come out
 * as Excel shows them) and each sheet's page setup: paper, orientation, margins, scaling or fit
 * to width, print area, rows repeated on every page and print gridlines. Pictures, charts,
 * headers and footers are not drawn.
 */
import type { Cell, Worksheet } from 'exceljs';

export interface PrintOptions {
  /** Shrink sheets wider than the paper to fit its width (otherwise each sheet's own setting). */
  fitWidth: boolean;
  /**
   * Group digits the Indian way (12,34,567) where the format asks for thousands separators, as
   * Excel does on a computer set to English (India). Formats that spell out their own grouping are
   * kept as they are.
   */
  indianGrouping: boolean;
  /** Sheets to print, by name; every visible sheet when not given. */
  sheets?: string[];
}

export interface SheetInfo {
  name: string;
  hidden: boolean;
  /** Rows and columns that will be printed; 0 for an empty sheet. */
  rows: number;
  cols: number;
}

export interface PrintPage {
  html: string;
  sheets: SheetInfo[];
}

interface Ssf {
  format: (fmt: string, value: number, opts?: { date1904?: boolean }) => string;
}

interface Box {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

/** Paper sizes in millimetres by Excel's paper number; A4 when not set. */
const PAPER: Record<number, [number, number]> = { 1: [215.9, 279.4], 5: [215.9, 355.6], 8: [297, 420], 9: [210, 297], 11: [148, 210] };
const PX_PER_MM = 96 / 25.4;
const PX_PER_PT = 96 / 72;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** "B3" → row 3, column 2. */
function address(a: string): { row: number; col: number } {
  const m = /^\$?([A-Z]+)\$?(\d+)$/i.exec(a.trim());
  if (!m) throw new Error(`Not a cell address: ${a}`);
  let col = 0;
  for (const ch of m[1].toUpperCase()) col = col * 26 + ch.charCodeAt(0) - 64;
  return { row: Number(m[2]), col };
}

/** "A1:C3" → its box. */
export function rangeBox(range: string): Box {
  const [a, b = a] = range.replace(/^.*!/, '').split(':');
  const p = address(a);
  const q = address(b);
  return { top: Math.min(p.row, q.row), left: Math.min(p.col, q.col), bottom: Math.max(p.row, q.row), right: Math.max(p.col, q.col) };
}

// ---- Colours ----------------------------------------------------------------------------------

const OFFICE = ['FFFFFF', '000000', 'E7E6E6', '44546A', '4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47', '0563C1', '954F72'];
const INDEXED: Record<number, string> = {
  8: '000000', 9: 'FFFFFF', 10: 'FF0000', 11: '00FF00', 12: '0000FF', 13: 'FFFF00', 14: 'FF00FF', 15: '00FFFF',
  16: '800000', 17: '008000', 18: '000080', 19: '808000', 20: '800080', 21: '008080', 22: 'C0C0C0', 23: '808080', 64: '000000',
};

/** The workbook's theme colours in the order cells refer to them (light 1 and dark 1 first, as Excel swaps them). */
export function themeColours(themeXml: string | undefined): string[] {
  const scheme = themeXml?.match(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/)?.[0];
  if (!scheme) return OFFICE;
  const pick = (tag: string) => {
    const body = scheme.match(new RegExp(`<a:${tag}>([\\s\\S]*?)</a:${tag}>`))?.[1];
    const v = body?.match(/lastClr="([0-9A-Fa-f]{6})"|val="([0-9A-Fa-f]{6})"/);
    return v ? (v[1] ?? v[2]).toUpperCase() : null;
  };
  return ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'].map((t, i) => pick(t) ?? OFFICE[i]);
}

/** A colour lightened (tint above 0) or darkened (below 0) the way Excel does, on lightness. */
export function tinted(hex: string, tint = 0): string {
  if (!tint) return '#' + hex.toLowerCase();
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = (max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6;
  }
  l = tint < 0 ? l * (1 + tint) : l * (1 - tint) + tint;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const part = (t: number) => {
    t = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
  };
  const out = s === 0 ? [l, l, l] : [part(h + 1 / 3), part(h), part(h - 1 / 3)];
  return '#' + out.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}

type ColourSpec = { argb?: string; theme?: number; tint?: number; indexed?: number } | undefined;

function colour(c: ColourSpec, theme: string[]): string | null {
  if (!c) return null;
  if (c.argb && /^[0-9A-Fa-f]{6,8}$/.test(c.argb)) return tinted(c.argb.slice(-6), c.tint);
  if (c.theme !== undefined) return tinted(theme[c.theme] ?? '000000', c.tint);
  if (c.indexed !== undefined && INDEXED[c.indexed]) return '#' + INDEXED[c.indexed].toLowerCase();
  return null;
}

// ---- Cells ------------------------------------------------------------------------------------

const BORDER: Record<string, string> = {
  hair: '1px solid', thin: '1px solid', dotted: '1px dotted', dashed: '1px dashed', dashDot: '1px dashed', dashDotDot: '1px dashed',
  medium: '2px solid', mediumDashed: '2px dashed', mediumDashDot: '2px dashed', mediumDashDotDot: '2px dashed', slantDashDot: '2px dashed',
  thick: '3px solid', double: '3px double',
};

interface Shown {
  html: string;
  kind: 'number' | 'text' | 'bool' | 'error' | 'empty';
}

type FontSpec = { bold?: boolean; italic?: boolean; underline?: boolean | string; strike?: boolean; size?: number; name?: string; color?: ColourSpec };

function fontCss(f: FontSpec | undefined, theme: string[]): string {
  if (!f) return '';
  const css: string[] = [];
  if (f.name) css.push(`font-family:'${f.name.replace(/'/g, '')}',Calibri,Carlito,Arial,sans-serif`);
  if (f.size) css.push(`font-size:${f.size}pt`);
  if (f.bold) css.push('font-weight:700');
  if (f.italic) css.push('font-style:italic');
  const lines = [f.underline && f.underline !== 'none' ? 'underline' : '', f.strike ? 'line-through' : ''].filter(Boolean);
  if (lines.length) css.push(`text-decoration:${lines.join(' ')}${f.underline === 'double' ? ' double' : ''}`);
  const c = colour(f.color, theme);
  if (c) css.push(`color:${c}`);
  return css.join(';');
}

/** 1,234,567.50 → 12,34,567.50 */
export function indianGroups(s: string): string {
  return s.replace(/\d{1,3}(?:,\d{3})+/g, (m) => {
    const d = m.replace(/,/g, '');
    let rest = d.slice(0, -3);
    const parts: string[] = [];
    while (rest.length > 2) {
      parts.unshift(rest.slice(-2));
      rest = rest.slice(0, -2);
    }
    if (rest) parts.unshift(rest);
    return [...parts, d.slice(-3)].join(',');
  });
}

/** What Excel shows in the cell, as HTML. */
function shown(cell: Cell, ssf: Ssf, theme: string[], date1904: boolean, indian: boolean): Shown {
  let v = cell.value as unknown;
  if (v && typeof v === 'object' && ('formula' in v || 'sharedFormula' in v)) v = (v as { result?: unknown }).result;
  if (v && typeof v === 'object' && 'hyperlink' in v) v = (v as { text?: unknown }).text;
  const fmt = cell.numFmt || 'General';
  const number = (n: number) => {
    let out: string;
    try {
      out = ssf.format(fmt, n, { date1904 });
    } catch {
      return String(n);
    }
    return indian && /#,##?0/.test(fmt) && !/\[>=?\d/.test(fmt) ? indianGroups(out) : out;
  };
  if (v === null || v === undefined || v === '') return { html: '', kind: 'empty' };
  if (typeof v === 'number') return { html: esc(number(v)), kind: 'number' };
  if (v instanceof Date) {
    const serial = v.getTime() / 86_400_000 + (date1904 ? 24107 : 25569);
    return { html: esc(ssf.format(fmt === 'General' ? 'dd-mm-yyyy' : fmt, serial, { date1904 })), kind: 'number' };
  }
  if (typeof v === 'boolean') return { html: v ? 'TRUE' : 'FALSE', kind: 'bool' };
  if (typeof v === 'object' && 'richText' in v) {
    const runs = (v as { richText: { text: string; font?: FontSpec }[] }).richText;
    return { html: runs.map((r) => (r.font ? `<span style="${fontCss(r.font, theme)}">${esc(r.text)}</span>` : esc(r.text))).join(''), kind: 'text' };
  }
  if (typeof v === 'object' && 'error' in v) return { html: esc(String((v as { error: unknown }).error)), kind: 'error' };
  return { html: esc(String(v)), kind: 'text' };
}

function cellCss(cell: Cell, kind: Shown['kind'], theme: string[], spills: boolean): string {
  const css: string[] = [];
  const a = cell.alignment ?? {};
  const h = a.horizontal && (a.horizontal as string) !== 'general' ? a.horizontal : kind === 'number' ? 'right' : kind === 'bool' || kind === 'error' ? 'center' : 'left';
  css.push(`text-align:${h === 'centerContinuous' ? 'center' : h === 'distributed' ? 'justify' : h === 'fill' ? 'left' : h}`);
  if (a.vertical === 'top') css.push('vertical-align:top');
  else if (a.vertical === 'middle' || a.vertical === 'distributed' || a.vertical === 'justify') css.push('vertical-align:middle');
  if (a.wrapText) css.push('white-space:pre-wrap;overflow-wrap:anywhere');
  else if (spills) css.push('overflow:visible');
  if (a.indent) css.push(`padding-${h === 'right' ? 'right' : 'left'}:${2 + a.indent * 9}px`);
  const f = fontCss(cell.font as FontSpec, theme);
  if (f) css.push(f);
  const fill = cell.fill as { type?: string; pattern?: string; fgColor?: ColourSpec } | undefined;
  if (fill?.type === 'pattern' && fill.pattern && fill.pattern !== 'none') {
    const c = colour(fill.fgColor, theme);
    if (c) css.push(`background:${c}`);
  }
  const b = cell.border as Record<string, { style?: string; color?: ColourSpec } | undefined> | undefined;
  for (const side of ['top', 'right', 'bottom', 'left'] as const) {
    const s = b?.[side];
    if (s?.style && BORDER[s.style]) css.push(`border-${side}:${BORDER[s.style]} ${colour(s.color, theme) ?? '#000'}`);
  }
  return css.join(';');
}

// ---- Sheets -----------------------------------------------------------------------------------

type PageSetup = {
  orientation?: string;
  paperSize?: number;
  fitToPage?: boolean;
  fitToWidth?: number;
  scale?: number;
  printArea?: string;
  printTitlesRow?: string;
  showGridLines?: boolean;
  horizontalCentered?: boolean;
  margins?: { left?: number; right?: number; top?: number; bottom?: number };
};

/** The rows and columns to print: the print area, or every cell with a value, a fill or a border. */
function printBox(ws: Worksheet): Box | null {
  const setup = ws.pageSetup as PageSetup;
  if (setup.printArea) return rangeBox(setup.printArea.split('&&')[0].replace(/\$/g, ''));
  const dims = ws.dimensions as unknown as Box | undefined;
  if (!dims || !dims.bottom) return null;
  let box: Box | null = null;
  for (let r = dims.top; r <= dims.bottom; r++)
    for (let c = dims.left; c <= dims.right; c++) {
      const cell = ws.findCell(r, c);
      if (!cell) continue;
      const v = cell.value;
      const fill = cell.fill as { pattern?: string } | undefined;
      const border = cell.border as Record<string, { style?: string }> | undefined;
      const marked = (v !== null && v !== undefined && v !== '') || (fill?.pattern && fill.pattern !== 'none') || (border && Object.values(border).some((s) => s?.style));
      if (!marked) continue;
      box = box ? { top: Math.min(box.top, r), left: Math.min(box.left, c), bottom: Math.max(box.bottom, r), right: Math.max(box.right, c) } : { top: r, left: c, bottom: r, right: c };
    }
  if (!box) return null;
  // Merged cells that start inside the box are printed whole.
  for (const m of (ws.model as { merges?: string[] }).merges ?? []) {
    const mb = rangeBox(m);
    if (mb.top >= box.top && mb.top <= box.bottom && mb.left >= box.left && mb.left <= box.right) {
      box.bottom = Math.max(box.bottom, mb.bottom);
      box.right = Math.max(box.right, mb.right);
    }
  }
  return box;
}

const colPx = (ws: Worksheet, c: number) => {
  const width = ws.getColumn(c).width ?? ws.properties.defaultColWidth ?? 8.43;
  return Math.round(width * 7 + 5);
};
const rowPx = (ws: Worksheet, r: number) => Math.round((ws.findRow(r)?.height ?? ws.properties.defaultRowHeight ?? 15) * PX_PER_PT);

function sheetHtml(ws: Worksheet, index: number, opts: PrintOptions, ssf: Ssf, theme: string[], date1904: boolean): { css: string; html: string; info: SheetInfo } {
  const info: SheetInfo = { name: ws.name, hidden: ws.state !== 'visible', rows: 0, cols: 0 };
  const box = printBox(ws);
  if (!box) return { css: '', html: '', info };
  const setup = ws.pageSetup as PageSetup;
  const cols = Array.from({ length: box.right - box.left + 1 }, (_, i) => box.left + i).filter((c) => !ws.getColumn(c).hidden);
  const rows = Array.from({ length: box.bottom - box.top + 1 }, (_, i) => box.top + i).filter((r) => !ws.findRow(r)?.hidden);
  info.rows = rows.length;
  info.cols = cols.length;

  // Merged cells: the first cell spans the others, which are left out.
  const span = new Map<string, { rows: number; cols: number }>();
  const covered = new Set<string>();
  for (const m of (ws.model as { merges?: string[] }).merges ?? []) {
    const mb = rangeBox(m);
    span.set(`${mb.top}:${mb.left}`, {
      rows: rows.filter((r) => r >= mb.top && r <= mb.bottom).length,
      cols: cols.filter((c) => c >= mb.left && c <= mb.right).length,
    });
    for (let r = mb.top; r <= mb.bottom; r++) for (let c = mb.left; c <= mb.right; c++) if (r !== mb.top || c !== mb.left) covered.add(`${r}:${c}`);
  }

  const widths = cols.map((c) => colPx(ws, c));
  const tableWidth = widths.reduce((a, b) => a + b, 0);
  const [pw, ph] = PAPER[setup.paperSize ?? 9] ?? PAPER[9];
  const landscape = setup.orientation === 'landscape';
  const m = { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, ...setup.margins };
  const printable = (landscape ? ph : pw) * PX_PER_MM - (m.left + m.right) * 96;
  const fit = opts.fitWidth || (setup.fitToPage && (setup.fitToWidth ?? 1) >= 1);
  const scale = fit ? Math.min(1, printable / tableWidth) : Math.min(4, Math.max(0.1, (setup.scale ?? 100) / 100));

  const titles = setup.printTitlesRow ? rangeBox(`A${setup.printTitlesRow.replace(/\$/g, '').split(':')[0]}:A${setup.printTitlesRow.replace(/\$/g, '').split(':')[1] ?? setup.printTitlesRow}`) : null;
  const grid = setup.showGridLines ? ' grid' : '';

  const line = (r: number) => {
    let tds = '';
    cols.forEach((c, i) => {
      if (covered.has(`${r}:${c}`)) return;
      const cell = ws.findCell(r, c);
      const s = span.get(`${r}:${c}`);
      const attrs = (s && s.cols > 1 ? ` colspan="${s.cols}"` : '') + (s && s.rows > 1 ? ` rowspan="${s.rows}"` : '');
      if (!cell) return void (tds += `<td${attrs}></td>`);
      const out = shown(cell, ssf, theme, date1904, opts.indianGrouping);
      // Text runs on into empty cells to its right, as in Excel.
      const next = cols[i + 1];
      const nextCell = next === undefined ? undefined : ws.findCell(r, next);
      const spills = out.kind === 'text' && !s && next !== undefined && !covered.has(`${r}:${next}`) && (!nextCell || nextCell.value === null || nextCell.value === undefined || nextCell.value === '');
      const css = cellCss(cell, out.kind, theme, spills);
      tds += `<td${attrs}${css ? ` style="${css}"` : ''}>${out.html}</td>`;
    });
    return `<tr style="height:${rowPx(ws, r)}px">${tds}</tr>`;
  };

  // Rows repeated on every page go in a table head, which the browser repeats. Rows above them
  // (a title over the column headings) are printed once, before them, as a table of their own.
  const head = titles ? rows.filter((r) => r >= titles.top && r <= titles.bottom) : [];
  const before = head.length ? rows.filter((r) => r < head[0]) : [];
  const body = rows.filter((r) => !head.includes(r) && !before.includes(r));
  const table = (inner: string) => `<table style="width:${tableWidth}px"><colgroup>${widths.map((w) => `<col style="width:${w}px">`).join('')}</colgroup>${inner}</table>`;
  const page = `p${index}`;
  const css = `@page ${page} { size: ${pw}mm ${ph}mm ${landscape ? 'landscape' : 'portrait'}; margin: ${m.top}in ${m.right}in ${m.bottom}in ${m.left}in; }\n.${page} { page: ${page}; }`;
  const html =
    `<section class="sheet ${page}${grid}" aria-label="${esc(ws.name)}"><div style="zoom:${scale.toFixed(4)};${setup.horizontalCentered ? 'margin:0 auto;' : ''}width:${tableWidth}px">` +
    (before.length ? table(`<tbody>${before.map(line).join('')}</tbody>`) : '') +
    table((head.length ? `<thead>${head.map(line).join('')}</thead>` : '') + `<tbody>${body.map(line).join('')}</tbody>`) +
    `</div></section>`;
  return { css, html, info };
}

/** The workbook as a page to print. Throws a readable message for files that are not .xlsx. */
export async function excelToPrintPage(bytes: Uint8Array, opts: PrintOptions, title = 'Workbook'): Promise<PrintPage> {
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error('This is an old .xls file or a password-protected workbook. Open it in Excel and save it as .xlsx (without a password), then try again.');
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error('This file is not an Excel .xlsx workbook.');
  const [{ default: ExcelJS }, XLSX] = await Promise.all([import('exceljs'), import('xlsx')]);
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  } catch {
    throw new Error('This workbook is damaged and cannot be opened.');
  }
  const theme = themeColours((wb as unknown as { _themes?: Record<string, string> })._themes?.theme1);
  const date1904 = Boolean((wb.properties as { date1904?: boolean }).date1904);
  const ssf = (XLSX as unknown as { SSF: Ssf }).SSF;
  const wanted = opts.sheets?.length ? new Set(opts.sheets) : null;
  const parts = wb.worksheets.map((ws, i) => {
    const take = wanted ? wanted.has(ws.name) : ws.state === 'visible';
    return take ? sheetHtml(ws, i, opts, ssf, theme, date1904) : { css: '', html: '', info: { name: ws.name, hidden: ws.state !== 'visible', rows: 0, cols: 0 } };
  });
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
${parts.map((p) => p.css).filter(Boolean).join('\n')}
html, body { margin: 0; background: #fff; }
body { font-family: Calibri, Carlito, 'Segoe UI', Arial, sans-serif; font-size: 11pt; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
table { border-collapse: collapse; table-layout: fixed; }
td { padding: 0 3px; overflow: hidden; white-space: nowrap; vertical-align: bottom; line-height: 1.15; }
.grid td { outline: 1px solid #c8c8c8; outline-offset: -1px; }
.sheet + .sheet { break-before: page; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
@media screen { body { padding: 16px; } .sheet + .sheet { margin-top: 32px; border-top: 2px dashed #999; padding-top: 16px; } }
</style></head><body>${parts.map((p) => p.html).join('')}</body></html>`;
  return { html, sheets: parts.map((p) => p.info) };
}
