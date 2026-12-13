import { create } from 'zustand';
import type { CellEditObject } from '../types/objects';
import type { PageInfo } from '../types/pdf';
import { getPdfPage, pageCanvases, release, renderPage } from '../engines/PdfRenderer';
import { getOcrItems, loadTextModel, setOcrItems } from '../engines/PdfTextExtractor';
import { faceOf, hiddenTextShare, learnFaces } from '../engines/PdfFaces';
import { recognizePage, rereadCells, type OcrLanguage } from '../engines/Ocr';
import { resolvePdfFont } from '../engines/FontManager';
import {
  amountCellsToReread,
  cellArea,
  cellEditOf,
  computeLedger,
  detectLedger,
  type CellPlan,
  type Ledger,
  type LedgerCell,
  type LedgerCol,
  type LedgerInputs,
  type LedgerPageInput,
  mergeCellReadings,
} from '../engines/Ledger';
import type { RawTextItem } from '../types/text';
import { sampleCanvasColors, samplePageColors } from '../utils/canvasUtils';
import { feature } from '../utils/embed';
import { measureText } from '../utils/fontUtils';
import { newId } from '../utils/imageUtils';
import { getState, useEditorStore } from './documentStore';

/**
 * The ledger of the open document (see engines/Ledger). The ledger itself is read from the
 * pages; what the user changed lives in the document's edits (cell edits), so undo, redo,
 * auto-save and export work as for any other edit.
 */

export interface LedgerState {
  /** 'reading': recognising the text of scanned pages first. */
  status: 'idle' | 'scanning' | 'reading' | 'ready' | 'none' | 'error';
  progress: number;
  /** What is being done now, for the panel. */
  step: string | null;
  /** Language scanned pages are read in. */
  lang: OcrLanguage;
  /** Some pages are scans (their text was recognised or is hidden under a picture). */
  hadScans: boolean;
  ledger: Ledger | null;
  /** Which document and page layout the ledger was read from. */
  key: string | null;
  message: string | null;
  /** The cell being typed on the page. */
  focus: { row: number; col: LedgerCol } | null;
}

export const useLedgerStore = create<LedgerState>(() => ({ status: 'idle', progress: 0, step: null, lang: 'eng', hadScans: false, ledger: null, key: null, message: null, focus: null }));
const setLedger = (patch: Partial<LedgerState>) => useLedgerStore.setState(patch);

/** Identity of the document and its page layout: the ledger is read again when it changes. */
const keyOf = (docKey: number, pages: PageInfo[]) => `${docKey}|${pages.map((p) => `${p.id}r${p.rotation}`).join(',')}`;

let running: Promise<Ledger | null> | null = null;
/** Recognised words whose amounts were already read again cell by cell. */
const checked = new WeakSet<RawTextItem[]>();

/** Reads the ledger of the open document (again, if its pages changed). */
export function scanLedger(): Promise<Ledger | null> {
  const s = getState();
  const key = keyOf(s.docKey, s.pages);
  const now = useLedgerStore.getState();
  if (now.key === key && (now.status === 'ready' || now.status === 'none')) return Promise.resolve(now.ledger);
  if (running && now.key === key) return running;
  setLedger({ status: 'scanning', progress: 0, step: 'Reading the pages…', key, ledger: null, message: null, focus: null });
  lookCache.clear();
  const stale = () => useLedgerStore.getState().key !== key;
  const job = (async () => {
    try {
      const inputs: LedgerPageInput[] = [];
      const unread: PageInfo[] = [];
      for (const info of s.pages) {
        const page = await getPdfPage(info);
        const model = await loadTextModel(page, info);
        if (page) await learnFaces(page);
        if (stale()) return null;
        // Recognised text, or a scanner's invisible text over the picture of the page.
        const scan = getOcrItems(info).length > 0 || (!!page && hiddenTextShare(page) > 0.8);
        if (!model.lines.length && page && info.source !== 'blank') unread.push(info);
        inputs.push({ index: info.index, id: info.id, lines: model.lines, scan });
        setLedger({ progress: (info.index + 1) / s.pages.length });
      }
      // Scans and photos: their text is recognised first, on this device.
      if (unread.length && feature('ocr')) {
        const { lang } = useLedgerStore.getState();
        for (const [k, info] of unread.entries()) {
          setLedger({ status: 'reading', progress: k / unread.length, step: `Reading the scanned page ${info.index + 1} (${k + 1} of ${unread.length})…` });
          const items = await recognizePage(info, lang, (f) => {
            if (!stale()) setLedger({ progress: (k + f) / unread.length });
          });
          if (stale()) return null;
          setOcrItems(info, items);
          const model = await loadTextModel(await getPdfPage(info), info);
          inputs[info.index] = { ...inputs[info.index], lines: model.lines, scan: true };
        }
      }
      // Amounts on recognised pages are read again cell by cell: reading a whole page skips
      // many numbers next to a ₹ sign or a table rule.
      let reread = false;
      if (feature('ocr')) {
        const { lang } = useLedgerStore.getState();
        const todo = s.pages.filter((info) => getOcrItems(info).length && !checked.has(getOcrItems(info)));
        for (const [k, info] of todo.entries()) {
          const areas = amountCellsToReread(inputs[info.index]).slice(0, 800);
          checked.add(getOcrItems(info));
          if (!areas.length) continue;
          setLedger({ status: 'reading', progress: k / todo.length, step: `Checking the numbers on page ${info.index + 1} (${k + 1} of ${todo.length})…` });
          const reads = await rereadCells(info, lang, areas, (f) => {
            if (!stale()) setLedger({ progress: (k + f) / todo.length });
          });
          if (stale()) return null;
          const merged = mergeCellReadings(getOcrItems(info), areas, reads);
          setOcrItems(info, merged);
          checked.add(merged);
          const model = await loadTextModel(await getPdfPage(info), info);
          inputs[info.index] = { ...inputs[info.index], lines: model.lines, scan: true };
          reread = true;
        }
      }
      // Edit Text, Find and the saved file's searchable text use the recognised text too.
      if (unread.length || reread) getState().bumpFonts();
      setLedger({ status: 'scanning', step: 'Looking for the table…', hadScans: inputs.some((p) => p.scan) });
      const ledger = detectLedger(inputs);
      if (stale()) return null;
      if (ledger?.scanned) await readScanColors(ledger, s.pages, stale);
      if (stale()) return null;
      setLedger({ status: ledger ? 'ready' : 'none', step: null, ledger, message: ledger ? null : noLedgerMessage(inputs, unread.length) });
      if (ledger) refreshFonts(ledger);
      return ledger;
    } catch (e: any) {
      if (!stale()) setLedger({ status: 'error', step: null, message: `The pages could not be read: ${e?.message ?? e}` });
      return null;
    } finally {
      running = null;
    }
  })();
  running = job;
  return job;
}

/** Why no ledger was found, in words that say what to try. */
function noLedgerMessage(inputs: LedgerPageInput[], scanned: number): string {
  const anyText = inputs.some((p) => p.lines.length);
  if (scanned && !feature('ocr')) return 'This document is a scan, and reading scans is switched off here.';
  if (!anyText) {
    return scanned
      ? 'No text could be read on the scanned pages. The scan may be too faint, blurred or small: a sharper scan or a straight, well-lit photo works better.'
      : 'This document has no text to read.';
  }
  return (
    'No ledger table was found. The tool looks for a column of running balances that goes up and down with the amounts beside it, ' +
    'or columns of amounts with their total at the end.' +
    (scanned ? ' On a scan, check that the numbers are sharp and the page is not cut off.' : '')
  );
}

/** Stops reading the pages (the next opening of the tool starts again). */
export function stopLedgerScan() {
  setLedger({ key: null, status: 'none', step: null, ledger: null, message: 'Stopped. Open the Ledger tool again to start over.' });
}

/** Reads the scanned pages again in another language, then looks for the ledger again. */
export function rereadScans(lang: OcrLanguage) {
  const s = getState();
  for (const info of s.pages) if (getOcrItems(info).length) setOcrItems(info, []);
  setLedger({ lang, key: null });
  void scanLedger();
}

/**
 * Paper and ink colours of every cell of the ledger on scanned pages, from a picture of each
 * page drawn for the purpose (pages that are not on screen have no picture to sample).
 */
async function readScanColors(ledger: Ledger, pages: PageInfo[], stale: () => boolean) {
  for (const index of ledger.pages) {
    const info = pages[index];
    if (!info) continue;
    const rows = ledger.rows.filter((r) => r.mainPage === index || r.balancePage === index);
    if (!rows.some((r) => Object.values(r.cells).some((c) => c?.scan && c.page === index))) continue;
    let canvas: HTMLCanvasElement | null = null;
    try {
      canvas = await renderPage(await getPdfPage(info), info, 2, 1).promise;
      if (stale()) return;
      for (const row of rows) {
        for (const col of Object.keys(row.ids) as LedgerCol[]) {
          const id = row.ids[col]!;
          const c = row.cells[col];
          const area = cellArea(ledger, row, col);
          if (!area || area.page !== index) continue;
          const g = c?.ink ?? c;
          const rect = g ? { x: g.x, y: g.top, width: g.right - g.x, height: g.bottom - g.top } : area;
          const sampled = sampleCanvasColors(canvas, rect, info.width);
          lookCache.set(id, { color: sampled.text, maskColor: sampled.background });
        }
      }
    } catch {
      /* black on white is used */
    } finally {
      release(canvas);
    }
  }
}

/** The ledger's cell edits of the document, by cell id. */
export function ledgerEdits(): Map<string, CellEditObject> {
  const out = new Map<string, CellEditObject>();
  for (const o of getState().objects) if (o.type === 'celledit') out.set(o.cell, o);
  return out;
}

/** Values the user typed, by cell id. */
export function typedInputs(): LedgerInputs {
  const inputs: LedgerInputs = {};
  for (const [cell, o] of ledgerEdits()) if (o.input !== undefined) inputs[cell] = o.input;
  return inputs;
}

const lookCache = new Map<string, { color: string; maskColor: string }>();

/** How the text of a planned cell looks (weight, colour, paper colour around it, size on scans). */
function lookOf(plan: CellPlan, previous: CellEditObject | undefined) {
  const cell = (plan.orig ?? plan.anchor)!;
  // On a scan, every new number of a page in one typeface (lines are recognised one by one
  // and some get another look).
  const style = cell.scan ? scanStyle(plan) : null;
  const src = style ? { ...cell, ...style } : cell;
  const face = faceOf(src.fontName);
  const page = getState().pages[plan.page];
  let colors = previous ? { color: previous.color, maskColor: previous.maskColor } : lookCache.get(plan.id);
  if (!colors && page && pageCanvases.get(page.id)?.width) {
    const g = src.ink ?? src;
    const sampled = samplePageColors(page.id, { x: g.x, y: g.top, width: g.right - g.x, height: g.bottom - g.top }, page.width);
    colors = { color: sampled.text, maskColor: sampled.background };
    lookCache.set(plan.id, colors);
  }
  const bold = face?.bold ?? /bold/i.test(src.realFontName ?? '');
  const italic = face?.italic ?? /italic/i.test(src.realFontName ?? '');
  return {
    bold,
    italic,
    color: colors?.color ?? '#000000',
    maskColor: colors?.maskColor ?? '#ffffff',
    ...(style ? { ...style, ...scanLook(plan, src, bold, italic) } : {}),
  };
}

/** Amount (or date) cells of a scanned page that hold a number. */
function scanCells(ledger: Ledger, page: number, dates: boolean): { col: LedgerCol; c: LedgerCell }[] {
  const cols: LedgerCol[] = dates ? ['date'] : ['debit', 'credit', 'balance'];
  return ledger.rows.flatMap((r) =>
    cols
      .map((col) => ({ col, c: r.cells[col] }))
      .filter((x): x is { col: LedgerCol; c: LedgerCell } => !!x.c?.scan && x.c.page === page && /\d.*\d/.test(x.c.text)),
  );
}

/** The typeface most numbers (or dates) of a scanned page were recognised in. */
const scanStyles = new WeakMap<Ledger, Map<string, { realFontName?: string; generic: string }>>();
function scanStyle(plan: CellPlan): { realFontName?: string; generic: string } | null {
  const { ledger } = useLedgerStore.getState();
  if (!ledger) return null;
  let styles = scanStyles.get(ledger);
  if (!styles) scanStyles.set(ledger, (styles = new Map()));
  const key = `${plan.page}|${plan.col === 'date'}`;
  if (!styles.has(key)) {
    const counts = new Map<string, { n: number; style: { realFontName?: string; generic: string } }>();
    for (const { c } of scanCells(ledger, plan.page, plan.col === 'date')) {
      const k = `${c.realFontName ?? ''}|${c.generic}`;
      const hit = counts.get(k) ?? { n: 0, style: { realFontName: c.realFontName, generic: c.generic } };
      hit.n++;
      counts.set(k, hit);
    }
    const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
    if (!best) return null;
    styles.set(key, best.style);
  }
  return styles.get(key)!;
}

/**
 * Size of new text on a scanned page, and how far to widen the cover to the left when the
 * old number's ₹ sign (or other sign of its column) is in the picture but was not read.
 */
function scanLook(plan: CellPlan, src: LedgerCell, bold: boolean, italic: boolean): { fontSize: number; coverLeft?: number } {
  const fontSize = scanPageSize(plan, bold, italic) ?? scanSize(src, bold, italic);
  const prefix = plan.col === 'date' ? '' : useLedgerStore.getState().ledger?.formats[plan.col as 'debit'].prefix ?? '';
  if (!prefix || !plan.orig || plan.orig.text.startsWith(prefix) || !/^\d/.test(plan.orig.text)) return { fontSize };
  const spec = { fontFamily: resolvePdfFont(src.realFontName, src.generic).family, fontSize, bold, italic };
  const g = plan.orig.ink ?? plan.orig;
  const missing = measureText(prefix + plan.orig.text, spec) - (g.right - g.x);
  // The box already holds the sign when it is about as wide as the number with it.
  return missing > measureText(prefix, spec) * 0.4 ? { fontSize, coverLeft: missing + 0.5 } : { fontSize };
}

/** One size for the new numbers (or dates) of a scanned page: the usual size of its old ones. */
const scanSizes = new WeakMap<Ledger, Map<string, number | null>>();
function scanPageSize(plan: CellPlan, bold: boolean, italic: boolean): number | null {
  const { ledger } = useLedgerStore.getState();
  if (!ledger) return null;
  let sizes = scanSizes.get(ledger);
  if (!sizes) scanSizes.set(ledger, (sizes = new Map()));
  const dates = plan.col === 'date';
  const key = `${plan.page}|${dates}|${bold}|${italic}`;
  if (!sizes.has(key)) {
    const style = scanStyle(plan);
    const cells = scanCells(ledger, plan.page, dates).map(({ col, c }) => ({ col, c: style ? { ...c, ...style } : c }));
    // A number read without the sign its column has may still have the sign in its box, which
    // would make it look larger: the numbers read whole decide when there are enough of them.
    const whole = cells.filter(({ col, c }) => col === 'date' || c.text.startsWith(ledger.formats[col as 'debit'].prefix));
    const fits = (whole.length >= 3 ? whole : cells).map(({ c }) => scanSize(c, bold, italic)).sort((a, b) => a - b);
    sizes.set(key, fits.length >= 3 ? fits[Math.floor(fits.length / 2)] : null);
  }
  return sizes.get(key)!;
}

/**
 * Size of new text on a scan: the size at which the standard font closest to the print is
 * as wide as the old text (the recognised line height is only a rough guide).
 */
function scanSize(c: LedgerCell, bold: boolean, italic: boolean): number {
  const g = c.ink ?? c;
  const family = resolvePdfFont(c.realFontName, c.generic).family;
  const w = measureText(c.text, { fontFamily: family, fontSize: 10, bold, italic });
  if (!(w > 0)) return c.fontSize;
  const fit = (10 * (g.right - g.x)) / w;
  return Math.min(c.fontSize * 1.3, Math.max(c.fontSize * 0.7, fit));
}

/**
 * Works the ledger out with `inputs` and writes the result as the document's cell edits,
 * in one undo step. Returns the typed values that are not numbers.
 */
export function applyLedger(inputs: LedgerInputs): Record<string, string> {
  const { ledger } = useLedgerStore.getState();
  const s = getState();
  if (!ledger) return {};
  const result = computeLedger(ledger, inputs);
  const before = ledgerEdits();
  const ids = new Set(ledger.rows.flatMap((r) => Object.values(r.ids)));
  const cells = result.plans.map((p) => cellEditOf(p, before.get(p.id)?.id ?? newId(), lookOf(p, before.get(p.id))));
  const ownBefore = [...before.values()].filter((o) => ids.has(o.cell));
  const same =
    ownBefore.length === cells.length &&
    cells.every((c) => {
      const b = before.get(c.cell);
      return b && b.text === c.text && b.input === c.input;
    });
  if (same) return result.errors;
  const kept = s.objects.filter((o) => o.type !== 'celledit' || !ids.has(o.cell));
  s.commit([...kept, ...cells]);
  return result.errors;
}

/** Sets one cell to what the user typed and works the ledger out again. */
export function setLedgerCell(row: number, col: LedgerCol, value: string): string | null {
  const { ledger } = useLedgerStore.getState();
  const id = ledger?.rows[row]?.ids[col];
  if (!ledger || !id) return null;
  const inputs = typedInputs();
  const original = ledger.rows[row].cells[col]?.text ?? '';
  // Typing the original value back undoes the change of that cell.
  if (value.trim() === original.trim()) delete inputs[id];
  else inputs[id] = value;
  const errors = applyLedger(inputs);
  return errors[id] ?? null;
}

/** Removes every change made to the ledger (one undo step). */
export function resetLedger() {
  const { ledger } = useLedgerStore.getState();
  if (!ledger) return;
  const ids = new Set(ledger.rows.flatMap((r) => Object.values(r.ids)));
  const s = getState();
  s.commit(s.objects.filter((o) => o.type !== 'celledit' || !ids.has(o.cell)));
}

/** Rewrites the balances that do not add up in the PDF (keeps what the user typed). */
export function correctBalances() {
  applyLedger(typedInputs());
}

/**
 * Cell edits restored from an earlier session name fonts of the PDF.js document of that
 * session; point them at the fonts of this one (no undo step).
 */
function refreshFonts(ledger: Ledger) {
  const edits = ledgerEdits();
  if (!edits.size) return;
  let changed = false;
  const byCell = new Map<string, { fontName: string; realFontName?: string }>();
  for (const row of ledger.rows) {
    for (const col of Object.keys(row.ids) as LedgerCol[]) {
      const c = row.cells[col] ?? Object.values(row.cells).find((x) => x && x.page === (col === 'balance' ? row.balancePage : row.mainPage));
      if (c) byCell.set(row.ids[col]!, { fontName: c.fontName, realFontName: c.realFontName });
    }
  }
  const objects = getState().objects.map((o) => {
    if (o.type !== 'celledit') return o;
    const f = byCell.get(o.cell);
    if (!f || f.fontName === o.fontName) return o;
    changed = true;
    return { ...o, ...f };
  });
  if (changed) useEditorStore.setState({ objects });
}

/** Cell edits drawn with a font this session does not know yet: read the ledger once to find it. */
export function ensureLedgerFonts() {
  const s = getState();
  if (useLedgerStore.getState().key === keyOf(s.docKey, s.pages)) return;
  void scanLedger().then(() => getState().bumpFonts());
}
