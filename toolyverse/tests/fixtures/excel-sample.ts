import ExcelJS from 'exceljs';

/** A small invoice, a wide data sheet set to fit one page wide, and a hidden sheet. */
export async function sampleWorkbook(): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  const inv = wb.addWorksheet('Invoice', { pageSetup: { paperSize: 9, orientation: 'portrait', printTitlesRow: '5:5' } });
  inv.columns = [{ width: 6 }, { width: 34 }, { width: 10 }, { width: 8 }, { width: 14 }, { width: 16 }];
  inv.mergeCells('A1:F1');
  inv.getCell('A1').value = 'TAX INVOICE';
  inv.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
  inv.getCell('A1').alignment = { horizontal: 'center' };
  inv.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E79' } };
  inv.getRow(1).height = 28;
  inv.getCell('A3').value = 'Bill to: Sharma Traders, a long name that runs on into the empty cells';
  inv.getCell('E3').value = new Date(Date.UTC(2026, 11, 5));
  inv.getCell('E3').numFmt = 'dd-mmm-yyyy';
  const head = ['Sr', 'Item', 'HSN', 'Qty', 'Rate', 'Amount'];
  head.forEach((h, i) => {
    const c = inv.getCell(5, i + 1);
    c.value = h;
    c.font = { bold: true };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { theme: 4, tint: 0.6 } as unknown as ExcelJS.Color };
    c.border = { top: { style: 'thin' }, bottom: { style: 'medium' }, left: { style: 'thin' }, right: { style: 'thin' } };
  });
  const items: [string, string, number, number][] = [
    ['Laptop, 14 inch', '847130', 2, 61_728.25],
    ['Wireless mouse', '847160', 10, 450],
  ];
  items.forEach(([item, hsn, qty, rate], i) => {
    const r = 6 + i;
    inv.getCell(r, 1).value = i + 1;
    inv.getCell(r, 2).value = item;
    inv.getCell(r, 3).value = hsn;
    inv.getCell(r, 4).value = qty;
    inv.getCell(r, 5).value = rate;
    inv.getCell(r, 5).numFmt = '#,##0.00';
    inv.getCell(r, 6).value = { formula: `D${r}*E${r}`, result: qty * rate } as ExcelJS.CellFormulaValue;
    inv.getCell(r, 6).numFmt = '"₹"#,##0.00';
  });
  inv.getCell('B9').value = 'Total';
  inv.getCell('F9').value = { formula: 'SUM(F6:F7)', result: 1_27_956.5 } as ExcelJS.CellFormulaValue;
  inv.getCell('F9').numFmt = '"₹"#,##0.00';
  inv.getCell('F9').font = { bold: true };
  inv.getCell('B10').value = 'GST at 18%';
  inv.getCell('C10').value = 0.18;
  inv.getCell('C10').numFmt = '0%';

  const data = wb.addWorksheet('Data', { pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  for (let r = 1; r <= 40; r++) for (let c = 1; c <= 24; c++) data.getCell(r, c).value = r * 100 + c;
  data.getColumn(3).hidden = true;

  const hidden = wb.addWorksheet('Workings', { state: 'hidden' });
  hidden.getCell('A1').value = 'not printed';
  return new Uint8Array(await wb.xlsx.writeBuffer());
}
