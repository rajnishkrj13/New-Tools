import { describe, expect, it } from 'vitest';
import { excelToPrintPage, indianGroups, rangeBox, themeColours, tinted } from '../src/lib/excel-print';
import { sampleWorkbook } from './fixtures/excel-sample';

describe('Excel to PDF page', () => {
  it('reads ranges, theme colours and tints', () => {
    expect(rangeBox('$B$2:D10')).toEqual({ top: 2, left: 2, bottom: 10, right: 4 });
    expect(rangeBox("'My sheet'!A1")).toEqual({ top: 1, left: 1, bottom: 1, right: 1 });
    expect(themeColours(undefined)[4]).toBe('4472C4');
    const xml = '<a:clrScheme name="x"><a:dk1><a:sysClr val="windowText" lastClr="111111"/></a:dk1><a:lt1><a:srgbClr val="FEFEFE"/></a:lt1></a:clrScheme>';
    expect(themeColours(xml).slice(0, 2)).toEqual(['FEFEFE', '111111']);
    expect(tinted('000000')).toBe('#000000');
    expect(tinted('4472C4', 0.6)).toBe('#b4c7e7');
    expect(indianGroups('₹1,234,567.50')).toBe('₹12,34,567.50');
    expect(indianGroups('12,345 and 1,000')).toBe('12,345 and 1,000');
  });

  it('lays out sheets with merges, styles, Excel number formats and page setup', async () => {
    const page = await excelToPrintPage(await sampleWorkbook(), { fitWidth: false, indianGrouping: true });
    expect(page.sheets).toEqual([
      { name: 'Invoice', hidden: false, rows: 10, cols: 6 },
      { name: 'Data', hidden: false, rows: 40, cols: 23 },
      { name: 'Workings', hidden: true, rows: 0, cols: 0 },
    ]);
    const { html } = page;
    expect(html).toContain('colspan="6"');
    expect(html).toContain('font-weight:700');
    expect(html).toContain('background:#1f4e79');
    // Theme colour 4 at 60% lighter, from the workbook's own theme (exceljs writes Office 2007's, accent 1 4F81BD).
    expect(html).toContain(`background:${tinted('4F81BD', 0.6)}`);
    expect(html).toContain('border-bottom:2px solid #000');
    expect(html).toContain('₹1,23,456.50');
    expect(html).toContain('₹1,27,956.50');
    expect(html).toContain('61,728.25');
    expect(html).toContain('05-Dec-2026');
    expect(html).toContain('>18%<');
    expect(html).toContain('<thead><tr style="height:20px"><td');
    expect(html).toMatch(/@page p1 \{ size: 210mm 297mm landscape;/);
    // The data sheet is set to fit one page wide: 23 columns of 64 px are shrunk.
    expect(html).toMatch(/aria-label="Data"><div style="zoom:0\.\d+/);
    expect(html).not.toContain('not printed');
    // The long text runs on into the empty cells beside it.
    expect(html).toMatch(/overflow:visible[^>]*>Bill to:/);
  });

  it('keeps Western grouping when asked, and refuses other files', async () => {
    const { html } = await excelToPrintPage(await sampleWorkbook(), { fitWidth: true, indianGrouping: false });
    expect(html).toContain('₹123,456.50');
    await expect(excelToPrintPage(new Uint8Array([0xd0, 0xcf, 0x11]), { fitWidth: true, indianGrouping: true })).rejects.toThrow(/old \.xls/);
    await expect(excelToPrintPage(new TextEncoder().encode('a,b'), { fitWidth: true, indianGrouping: true })).rejects.toThrow(/not an Excel/);
  });
});

describe('rows repeated on every page', () => {
  it('prints the rows above them first, once', async () => {
    const { html } = await excelToPrintPage(await sampleWorkbook(), { fitWidth: true, indianGrouping: true });
    const invoice = html.slice(html.indexOf('aria-label="Invoice"'), html.indexOf('aria-label="Data"'));
    expect(invoice.indexOf('TAX INVOICE')).toBeLessThan(invoice.indexOf('<thead>'));
    expect(invoice.indexOf('<thead>')).toBeLessThan(invoice.indexOf('Laptop'));
  });
});
