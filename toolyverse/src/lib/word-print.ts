/**
 * Lays out a Word document (.docx) as one HTML page for the browser to print to PDF, with
 * docx-preview (Apache License 2.0): styles and fonts (embedded ones too), lists, tables,
 * pictures, headers and footers, footnotes, columns, and each section's paper size and margins.
 * Tracked changes print as accepted; comments are left out.
 *
 * Some things are put right on the way, so that the pages come out as Word prints them:
 * - Pages break where Word last broke them (files saved by Microsoft Word record it), and every
 *   section that starts on a new page does, without the blank pages docx-preview adds where two
 *   such breaks fall together. Files that do not record it are paged in the preview (fitPages):
 *   between lines, with widow and orphan control and headings kept with what follows them, and
 *   between table rows, with header rows repeated.
 * - Page number fields (PAGE, NUMPAGES, SECTIONPAGES) count the pages, in each section's number
 *   format and with its restarts, where docx-preview shows the number last saved or nothing.
 * - Tabs run to the paragraph's tab stops (left, centre, right and decimal, with leaders), where
 *   docx-preview puts a fixed space, and list numbers reach to the text's indent.
 * - Line spacing: Word's "multiple" spacing multiplies each font's own line height, where CSS
 *   multiplies the font size, and paragraphs are as tall as their text rather than 12pt Times.
 */

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const XML_NS = 'http://www.w3.org/XML/1998/namespace';

export interface WordPage {
  html: string;
}

export interface PageSize {
  /** CSS lengths, as docx-preview writes them from the file (595.3pt, 841.9pt for A4). */
  w: string;
  h: string;
}

/** Where a section's page numbers restart, and how they are written. */
interface SectionNumbers {
  start?: number;
  fmt: string;
}

// Marks left in the text. Page numbers (P the page, N the pages, C the pages of the section, each
// with a number format) are filled in page by page once the pages are laid out (MARK). The rest
// are taken out before that (LAID): a tab (\t, with a positional tab's alignment and leader), a
// paragraph's tab stops (S) and how it breaks across pages (K), a table's header rows (H) and the
// first page of a section (#index).
const MARK = /\uE000(?:([PNC])([1iIaA-]?)|#(\d+))\uE001/g;
const LAID = /\uE000(?:\t([lcr]i?)?(?::(\w+))?|S(\[[^\uE001]*\])|K([a-z]*)|H|#(\d+))\uE001/g;
const mark = (s: string) => `\uE000${s}\uE001`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

// ---------------------------------------------------------------------------------------------
// Page numbers

/** A Word number format, from a field's \* switch or a section's page numbers, as a short code ('' when not given). */
export function numberFormat(name: string | null | undefined): string {
  switch (name) {
    case 'Arabic':
    case 'decimal':
      return '1';
    case 'roman':
    case 'lowerRoman':
      return 'i';
    case 'ROMAN':
    case 'upperRoman':
      return 'I';
    case 'alphabetic':
    case 'lowerLetter':
      return 'a';
    case 'ALPHABETIC':
    case 'upperLetter':
      return 'A';
    case 'ArabicDash':
    case 'numberInDash':
      return '-';
    default:
      return '';
  }
}

const ROMAN: [number, string][] = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

/** A page number written in a number format code from numberFormat. */
export function formatNumber(n: number, code: string): string {
  if (n < 1 || !/^[iIaA-]$/.test(code)) return String(n);
  if (code === '-') return `- ${n} -`;
  if (code === 'a' || code === 'A') {
    // Word's letters run a…z, then aa, bb…
    const s = String.fromCharCode(97 + ((n - 1) % 26)).repeat(Math.floor((n - 1) / 26) + 1);
    return code === 'A' ? s.toUpperCase() : s;
  }
  let r = '';
  let v = n;
  for (const [d, s] of ROMAN) for (; v >= d; v -= d) r += s;
  return code === 'i' ? r.toLowerCase() : r;
}

/** The page number a field instruction asks for (PAGE, NUMPAGES or SECTIONPAGES) and its number format. */
export function pageField(instr: string): { kind: 'P' | 'N' | 'C'; fmt: string } | null {
  const m = /^\s*(PAGE|NUMPAGES|SECTIONPAGES)(?!\w)([\s\S]*)$/i.exec(instr);
  if (!m) return null;
  let fmt = '';
  for (const s of m[2].matchAll(/\\\*\s*(\w+)/g)) fmt = numberFormat(s[1]) || fmt;
  const name = m[1].toUpperCase();
  return { kind: name === 'PAGE' ? 'P' : name === 'NUMPAGES' ? 'N' : 'C', fmt };
}

// ---------------------------------------------------------------------------------------------
// The Word file, before docx-preview reads it

const kid = (el: Element | null | undefined, name: string) => (el ? [...el.children].find((c) => c.localName === name && c.namespaceURI === W) : undefined);

function wEl(doc: Document, name: string, attrs: Record<string, string> = {}): Element {
  const el = doc.createElementNS(W, `w:${name}`);
  for (const [k, v] of Object.entries(attrs)) el.setAttributeNS(W, `w:${k}`, v);
  return el;
}

function textRun(doc: Document, text: string, rPr?: Element): Element {
  const r = wEl(doc, 'r');
  if (rPr) r.append(rPr.cloneNode(true));
  const t = wEl(doc, 't');
  t.setAttributeNS(XML_NS, 'xml:space', 'preserve');
  t.textContent = text;
  r.append(t);
  return r;
}

/** The paragraph's properties, made when it has none. */
function pPrOf(p: Element): Element {
  let pPr = kid(p, 'pPr');
  if (!pPr) {
    pPr = wEl(p.ownerDocument, 'pPr');
    p.insertBefore(pPr, p.firstChild);
  }
  return pPr;
}

/** Sets a paragraph property, keeping the attributes it has that are not given. */
function setProp(pPr: Element, name: string, attrs: Record<string, string> = {}): Element {
  let el = kid(pPr, name);
  if (!el) {
    el = wEl(pPr.ownerDocument, name);
    pPr.insertBefore(el, kid(pPr, 'rPr') ?? kid(pPr, 'sectPr') ?? kid(pPr, 'pPrChange') ?? null);
  }
  for (const [k, v] of Object.entries(attrs)) el.setAttributeNS(W, `w:${k}`, v);
  return el;
}

/** Puts a run at the start of a paragraph, after its properties. */
function prepend(p: Element, run: Element) {
  const pPr = kid(p, 'pPr');
  p.insertBefore(run, pPr ? pPr.nextSibling : p.firstChild);
}

/** A tab stop: its place in points (from the margin, or a table cell's edge), how it lines up the text after it, and what fills up to it. */
export type TabStop = [pos: number, align: string, leader: string];

/** What laying out the pages needs of a paragraph's properties, set on it or by its style. */
interface ParaProps {
  keepNext?: boolean;
  keepLines?: boolean;
  widowControl?: boolean;
  pageBreakBefore?: boolean;
  justify?: boolean;
  /** Tab stops in twips; a 'clear' one takes away the style's stop at its place. */
  tabs?: { pos: number; val: string; leader: string }[];
}

type StyleOf = (id: string | null | undefined) => ParaProps;

const onOff = (el: Element | undefined) => (el ? !/^(?:0|false|off)$/.test(el.getAttributeNS(W, 'val') ?? '') : undefined);

/** Tab stops over those of the style below: each replaces the one at its place, or clears it. Sorted, without cleared ones. */
export function mergeTabs<T extends { pos: number; val: string }>(base: T[] = [], own: T[] = []): T[] {
  const at = new Map(base.map((t) => [t.pos, t]));
  for (const t of own) {
    if (t.val === 'clear') at.delete(t.pos);
    else at.set(t.pos, t);
  }
  return [...at.values()].sort((a, b) => a.pos - b.pos);
}

function ownProps(pPr: Element | undefined): ParaProps {
  if (!pPr) return {};
  const jc = kid(pPr, 'jc')?.getAttributeNS(W, 'val');
  const tabs = kid(pPr, 'tabs');
  return {
    keepNext: onOff(kid(pPr, 'keepNext')),
    keepLines: onOff(kid(pPr, 'keepLines')),
    widowControl: onOff(kid(pPr, 'widowControl')),
    pageBreakBefore: onOff(kid(pPr, 'pageBreakBefore')),
    justify: jc ? /^(?:both|distribute|\w*Kashida|thaiDistribute)$/.test(jc) : undefined,
    tabs: tabs
      ? [...tabs.children]
          .filter((t) => t.localName === 'tab')
          .map((t) => ({ pos: parseInt(t.getAttributeNS(W, 'pos') ?? '', 10), val: t.getAttributeNS(W, 'val') ?? 'left', leader: t.getAttributeNS(W, 'leader') ?? 'none' }))
          .filter((t) => Number.isFinite(t.pos))
      : undefined,
  };
}

function overProps(base: ParaProps, own: ParaProps): ParaProps {
  return {
    keepNext: own.keepNext ?? base.keepNext,
    keepLines: own.keepLines ?? base.keepLines,
    widowControl: own.widowControl ?? base.widowControl,
    pageBreakBefore: own.pageBreakBefore ?? base.pageBreakBefore,
    justify: own.justify ?? base.justify,
    tabs: own.tabs ? mergeTabs(base.tabs, own.tabs) : base.tabs,
  };
}

/** Each paragraph style's properties, through the styles it is based on; no style or an unknown one gives the default style's. */
function paragraphStyles(styles: Document | null): StyleOf {
  const defs = new Map<string, { own: ParaProps; basedOn?: string | null }>();
  let root: ParaProps = {};
  let fallback = '';
  if (styles) {
    root = overProps({}, ownProps(kid(styles.getElementsByTagNameNS(W, 'pPrDefault')[0], 'pPr')));
    for (const s of styles.getElementsByTagNameNS(W, 'style')) {
      const id = s.getAttributeNS(W, 'styleId');
      if (s.getAttributeNS(W, 'type') !== 'paragraph' || !id) continue;
      defs.set(id, { own: ownProps(kid(s, 'pPr')), basedOn: kid(s, 'basedOn')?.getAttributeNS(W, 'val') });
      if (/^(?:1|true|on)$/.test(s.getAttributeNS(W, 'default') ?? '')) fallback = id;
    }
  }
  const resolved = new Map<string, ParaProps>();
  const resolve = (id: string, depth: number): ParaProps => {
    const def = defs.get(id);
    if (!def) return root;
    let props = resolved.get(id);
    if (!props) {
      props = overProps(def.basedOn && depth < 20 ? resolve(def.basedOn, depth + 1) : root, def.own);
      resolved.set(id, props);
    }
    return props;
  };
  return (id) => resolve(id && defs.has(id) ? id : fallback, 0);
}

/** A paragraph's own properties over its style's. */
function propsOf(p: Element, styleOf: StyleOf): ParaProps {
  const pPr = kid(p, 'pPr');
  return overProps(styleOf(kid(pPr, 'pStyle')?.getAttributeNS(W, 'val')), ownProps(pPr));
}

/** The paragraph an element is in. */
function paragraphOf(el: Element): Element | null {
  for (let e = el.parentElement; e; e = e.parentElement) if (e.localName === 'p' && e.namespaceURI === W) return e;
  return null;
}

/** The body's paragraphs and tables in order, through content controls, as docx-preview reads them. */
function bodyBlocks(body: Element): Element[] {
  const blocks: Element[] = [];
  const collect = (el: Element) => {
    for (const c of [...el.children]) {
      if (c.namespaceURI !== W) continue;
      if (c.localName === 'p' || c.localName === 'tbl') blocks.push(c);
      else if (c.localName === 'sdt') {
        const content = kid(c, 'sdtContent');
        if (content) collect(content);
      }
    }
  };
  collect(body);
  return blocks;
}

/**
 * Splits a paragraph where Word's page broke inside it, at a recorded break in one of its runs.
 * The first part stays on its page; the rest, returned, starts the next page and continues the
 * paragraph: without a list number, first-line indent or space above.
 */
function splitAt(p: Element, run: Element, pageBreak: Element, justify: boolean): Element {
  const doc = p.ownerDocument;
  const first = wEl(doc, 'p');
  const pPr = kid(p, 'pPr');
  if (pPr) {
    const copy = pPr.cloneNode(true) as Element;
    kid(copy, 'sectPr')?.remove();
    setProp(copy, 'spacing', { after: '0', afterAutospacing: '0' });
    first.append(copy);
  }
  // Its last line is not the paragraph's last: in a justified paragraph it stays justified.
  if (justify) first.append(textRun(doc, mark('Kj')));
  for (const c of [...p.childNodes]) {
    if (c === run) break;
    if (c !== pPr) first.append(c);
  }
  const inRun = [...run.childNodes];
  const before = inRun.slice(0, inRun.indexOf(pageBreak)).filter((c) => !(c instanceof Element && c.localName === 'rPr'));
  if (before.length) {
    const r = wEl(doc, 'r');
    const rPr = kid(run, 'rPr');
    if (rPr) r.append(rPr.cloneNode(true));
    r.append(...before);
    first.append(r);
  }
  pageBreak.remove();
  p.parentNode!.insertBefore(first, p);

  const rest = pPrOf(p);
  setProp(rest, 'pageBreakBefore');
  setProp(rest, 'numPr').replaceChildren(wEl(doc, 'ilvl', { val: '0' }), wEl(doc, 'numId', { val: '0' }));
  const ind = setProp(rest, 'ind', { firstLine: '0' });
  ind.removeAttributeNS(W, 'hanging');
  ind.removeAttributeNS(W, 'hangingChars');
  ind.removeAttributeNS(W, 'firstLineChars');
  setProp(rest, 'spacing', { before: '0', beforeAutospacing: '0' });
  return p;
}

/** Whether an element of a paragraph belongs to a text box inside it rather than to the paragraph. */
function inTextBox(el: Element, p: Element): boolean {
  for (let e = el.parentElement; e && e !== p; e = e.parentElement) if (e.localName === 'txbxContent') return true;
  return false;
}

const CONTENT = new Set(['drawing', 'pict', 'object', 'sym', 'tab', 'noBreakHyphen', 'ptab']);

/**
 * Turns Word's recorded page breaks and the section breaks that start a new page into breaks
 * docx-preview keeps, each once, and marks the first page of each section for its page numbers.
 */
function fixPages(doc: Document, styleOf: StyleOf): SectionNumbers[] {
  const body = doc.getElementsByTagNameNS(W, 'body')[0];
  if (!body) return [];
  const sects = [...body.getElementsByTagNameNS(W, 'sectPr')].filter((s) => s.parentElement?.localName !== 'sectPrChange');
  const numbers = sects.map((s): SectionNumbers => {
    const n = kid(s, 'pgNumType');
    const start = parseInt(n?.getAttributeNS(W, 'start') ?? '', 10);
    return { start: Number.isFinite(start) ? start : undefined, fmt: numberFormat(n?.getAttributeNS(W, 'fmt')) };
  });

  const blocks = bodyBlocks(body);

  // Table rows that repeat at the top of each page: docx-preview reads this but does not show it.
  for (const tr of [...body.getElementsByTagNameNS(W, 'tr')]) {
    const header = kid(kid(tr, 'trPr'), 'tblHeader');
    const p = tr.getElementsByTagNameNS(W, 'p')[0];
    if (header && p && !/^(?:0|false|off)$/.test(header.getAttributeNS(W, 'val') ?? '')) prepend(p, textRun(doc, mark('H')));
  }

  let fresh = true; // at the top of a page, where a recorded break would only add a blank page
  let section = 0;
  let newSection = false; // the next block starts a section on a new page
  for (const block of blocks) {
    let p = block;
    if (newSection) {
      newSection = false;
      if (block.localName === 'tbl') {
        // docx-preview breaks pages before paragraphs only: a 1pt one goes before the table.
        p = wEl(doc, 'p');
        setProp(pPrOf(p), 'spacing', { before: '0', after: '0', line: '20', lineRule: 'exact' });
        block.parentNode!.insertBefore(p, block);
      }
      setProp(pPrOf(p), 'pageBreakBefore');
      prepend(p, textRun(doc, mark(`#${section}`)));
      fresh = true;
    }
    if (block.localName === 'tbl') {
      fresh = false;
      continue;
    }

    let atStart = true; // nothing of the paragraph is on the page yet
    for (const el of [...p.getElementsByTagNameNS(W, '*')]) {
      if (inTextBox(el, p)) continue;
      const name = el.localName;
      if (name === 'lastRenderedPageBreak') {
        const run = el.parentElement;
        if (fresh) el.remove();
        else if (atStart) {
          el.remove();
          // Word leaves out the space above a paragraph at the top of a page it ran onto by itself.
          if (!propsOf(p, styleOf).pageBreakBefore) setProp(pPrOf(p), 'spacing', { before: '0', beforeAutospacing: '0' });
          setProp(pPrOf(p), 'pageBreakBefore');
        } else if (run?.localName === 'r' && run.parentElement === p) {
          p = splitAt(p, run, el, !!propsOf(p, styleOf).justify);
          atStart = true;
        } else el.remove();
        fresh = true;
      } else if (name === 'br') {
        if (el.getAttributeNS(W, 'type') === 'page') fresh = true;
      } else if ((name === 't' && el.textContent) || CONTENT.has(name)) {
        fresh = false;
        atStart = false;
      }
    }

    if (kid(kid(p, 'pPr'), 'sectPr')) {
      section += 1;
      const type = kid(sects[section], 'type')?.getAttributeNS(W, 'val') ?? 'nextPage';
      newSection = type !== 'continuous';
    }
  }
  return numbers;
}

/**
 * Marks what laying out the pages needs of the paragraphs: each tab, with its paragraph's tab
 * stops, and for the body's paragraphs whether one keeps with the next, keeps its lines together,
 * or may leave a single line at the foot or top of a page (without widow and orphan control).
 */
function markParagraphs(doc: Document, styleOf: StyleOf, body: Set<Element>) {
  const tabs = new Map<Element, Element[]>();
  for (const t of [...doc.getElementsByTagNameNS(W, 'tab'), ...doc.getElementsByTagNameNS(W, 'ptab')]) {
    // Tabs in text, not the tab stops of paragraph properties.
    const p = t.parentElement?.localName === 'r' ? paragraphOf(t) : null;
    if (p) tabs.set(p, [...(tabs.get(p) ?? []), t]);
  }
  for (const p of [...doc.getElementsByTagNameNS(W, 'p')]) {
    const own = tabs.get(p);
    if (!own && !body.has(p)) continue;
    const props = propsOf(p, styleOf);
    const keep = body.has(p) ? `${props.keepNext ? 'n' : ''}${props.keepLines ? 'l' : ''}${props.widowControl === false ? 'w' : ''}` : '';
    if (keep) prepend(p, textRun(doc, mark(`K${keep}`)));
    if (!own) continue;
    const stops: TabStop[] = (props.tabs ?? []).filter((t) => t.val !== 'bar').map((t) => [t.pos / 20, t.val, t.leader]);
    prepend(p, textRun(doc, mark(`S${JSON.stringify(stops)}`)));
    for (const t of own) {
      let kind = '';
      if (t.localName === 'ptab') {
        // A positional tab: to the left or right margin or halfway, or the same for the indents.
        const align = t.getAttributeNS(W, 'alignment');
        kind = `${align === 'center' ? 'c' : align === 'right' ? 'r' : 'l'}${t.getAttributeNS(W, 'relativeTo') === 'indent' ? 'i' : ''}:${t.getAttributeNS(W, 'leader') || 'none'}`;
      }
      const text = wEl(doc, 't');
      text.setAttributeNS(XML_NS, 'xml:space', 'preserve');
      text.textContent = mark(`\t${kind}`);
      t.replaceWith(text);
    }
  }
}

/**
 * Marks page number fields to be filled in per page. Simple fields (fldSimple), which
 * docx-preview leaves out together with their text, are replaced by their runs.
 */
function markFields(doc: Document) {
  for (const f of [...doc.getElementsByTagNameNS(W, 'fldSimple')]) {
    const field = pageField(f.getAttributeNS(W, 'instr') ?? '');
    const runs = [...f.children].filter((c) => c.localName !== 'fldData');
    if (field) {
      const texts = [...f.getElementsByTagNameNS(W, 't')];
      for (const t of texts) t.textContent = t === texts[0] ? mark(field.kind + field.fmt) : '';
      if (!texts.length) runs.push(textRun(doc, mark(field.kind + field.fmt)));
    }
    for (const r of runs) f.parentNode!.insertBefore(r, f);
    f.remove();
  }

  // Complex fields: begin, the instruction, separate, the result Word last saved, end.
  const open: { instr: string; result: boolean; field?: ReturnType<typeof pageField>; written: boolean; rPr?: Element }[] = [];
  for (const r of [...doc.getElementsByTagNameNS(W, 'r')]) {
    for (const c of [...r.children]) {
      const top = open[open.length - 1];
      if (c.localName === 'fldChar') {
        const type = c.getAttributeNS(W, 'fldCharType');
        if (type === 'begin') open.push({ instr: '', result: false, written: false });
        else if (type === 'separate' && top) {
          top.result = true;
          top.field = pageField(top.instr);
        } else if (type === 'end' && top) {
          const field = top.result ? top.field : pageField(top.instr);
          if (field && !top.written) r.parentNode!.insertBefore(textRun(doc, mark(field.kind + field.fmt), top.rPr), r);
          open.pop();
        }
      } else if (c.localName === 'instrText' && top && !top.result) {
        top.instr += c.textContent ?? '';
        top.rPr ??= kid(r, 'rPr');
      } else if (c.localName === 't' && top?.result && top.field) {
        c.textContent = top.written ? '' : mark(top.field.kind + top.field.fmt);
        top.written = true;
      }
    }
  }
}

/** The Word file with its pages, page numbers and tabs fixed up, each section's page numbering, and the settings the pages need. */
async function prepare(bytes: Uint8Array): Promise<{ bytes: Uint8Array; sections: SectionNumbers[]; hyphenate: boolean; tabEvery: number }> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(bytes).catch(() => null);
  if (!zip) return { bytes, sections: [], hyphenate: false, tabEvery: 36 };
  const read = (xml: string | undefined) => {
    const doc = xml ? new DOMParser().parseFromString(xml, 'application/xml') : null;
    return doc && !doc.getElementsByTagName('parsererror').length ? doc : null;
  };
  const settings = (await zip.file('word/settings.xml')?.async('string')) ?? '';
  const hyphenate = /<w:autoHyphenation(?![^>]*w:val="(?:0|false|off)")/.test(settings);
  // Default tab stops: every half inch unless the document sets another distance.
  const every = Number(/<w:defaultTabStop\b[^>]*w:val="(\d+)"/.exec(settings)?.[1] ?? 720) / 20;
  const styleOf = paragraphStyles(read(await zip.file('word/styles.xml')?.async('string')));
  let sections: SectionNumbers[] = [];
  let changed = false;
  for (const name of Object.keys(zip.files)) {
    const main = name === 'word/document.xml';
    if (!main && !/^word\/(?:(?:header|footer)\d*|footnotes|endnotes)\.xml$/.test(name)) continue;
    const xml = await zip.file(name)!.async('string');
    if (!main && !/fldSimple|instrText|<w:p?tab\b/.test(xml)) continue;
    const doc = read(xml);
    if (!doc) continue;
    const body = main ? doc.getElementsByTagNameNS(W, 'body')[0] : undefined;
    if (main) sections = fixPages(doc, styleOf);
    markParagraphs(doc, styleOf, new Set(body ? bodyBlocks(body) : []));
    markFields(doc);
    zip.file(name, new XMLSerializer().serializeToString(doc));
    changed = true;
  }
  return { bytes: changed ? await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }) : bytes, sections, hyphenate, tabEvery: every > 0 ? every : 36 };
}

// ---------------------------------------------------------------------------------------------
// The pages, after docx-preview lays them out

/** Fills in the page numbers marked by markFields, counting each section's pages from its restart. */
function numberPages(pages: HTMLElement[], sections: SectionNumbers[]) {
  const sectionOf: number[] = [];
  const numberOf: number[] = [];
  let section = 0;
  let n = 0;
  pages.forEach((page, i) => {
    const start = page.dataset.section;
    if (i === 0) n = sections[0]?.start ?? 1;
    else if (start) {
      section = Number(start);
      n = sections[section]?.start ?? n + 1;
    } else n += 1;
    sectionOf.push(section);
    numberOf.push(n);
  });
  pages.forEach((page, i) => {
    const walker = page.ownerDocument.createTreeWalker(page, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    while (walker.nextNode()) if ((walker.currentNode as Text).data.includes('\uE000')) texts.push(walker.currentNode as Text);
    for (const t of texts) {
      t.data = t.data.replace(MARK, (_, kind: string | undefined, fmt: string) => {
        if (!kind) return '';
        if (kind === 'P') return formatNumber(numberOf[i], fmt || sections[sectionOf[i]]?.fmt || '');
        if (kind === 'N') return formatNumber(pages.length, fmt);
        return formatNumber(sectionOf.filter((s) => s === sectionOf[i]).length, fmt);
      });
    }
  });
}

/** Leaves out the empty paragraphs at the end of a page, which only push it onto another sheet. */
function dropTrailingBlanks(page: HTMLElement) {
  const article = [...page.children].filter((c) => c.tagName === 'ARTICLE').pop();
  for (let last = article?.lastElementChild; last; last = article?.lastElementChild) {
    const blank = last.tagName === 'P' && !last.textContent?.trim() && !last.querySelector('img, svg, canvas, object, video, table') && !/border|background/.test(last.getAttribute('style') ?? '');
    if (!blank) break;
    last.remove();
  }
}

/**
 * Puts a page's footer at its distance from the bottom of the page, as Word does. docx-preview
 * pulls it into the bottom margin with a negative margin, which in print pushes it onto a sheet of
 * its own; placed this way it also ends the last sheet of a page that runs onto more.
 */
function placeFooter(page: HTMLElement) {
  const footer = [...page.children].find((c): c is HTMLElement => c.tagName === 'FOOTER');
  // The margin is the footer distance less the bottom margin; browsers may write it as calc(-48.8px).
  const m = /(-?\d*\.?\d+)(px|pt)/.exec(footer?.style.marginBottom ?? '');
  const bottom = page.style.paddingBottom;
  if (!footer || !m || !bottom.endsWith('pt')) return;
  const distance = parseFloat(bottom) + Number(m[1]) * (m[2] === 'px' ? 0.75 : 1);
  Object.assign(footer.style, { position: 'absolute', left: page.style.paddingLeft, right: page.style.paddingRight, bottom: `${Math.max(0, distance)}pt`, marginBottom: '0', minHeight: '0' });
}

/**
 * Takes out the marks that laying out the pages needs, as elements and attributes: tabs become
 * span.docx-tab elements; the rest set attributes of their paragraph (data-tabs, data-keep), table
 * row (data-header) or page (data-section). Page numbers stay in, to be filled in.
 */
function takeMarks(body: HTMLElement) {
  const doc = body.ownerDocument;
  const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) if ((walker.currentNode as Text).data.includes('\uE000')) texts.push(walker.currentNode as Text);
  for (const t of texts) {
    const parent = t.parentElement;
    const p = parent?.closest('p');
    const nodes: (Node | string)[] = [];
    let from = 0;
    for (const m of t.data.matchAll(LAID)) {
      const [whole, align, leader, stops, keep, section] = m;
      nodes.push(t.data.slice(from, m.index));
      from = (m.index ?? 0) + whole.length;
      if (whole.startsWith('\uE000\t')) {
        const tab = doc.createElement('span');
        tab.className = 'docx-tab';
        if (align) tab.dataset.align = align;
        if (leader) tab.dataset.leader = leader;
        // A wide space until fitPages works out the tab stops; a line may break before or after it.
        tab.textContent = '\u2003';
        nodes.push('\u200b', tab, '\u200b');
      } else if (stops !== undefined) p?.setAttribute('data-tabs', stops);
      else if (keep !== undefined) p?.setAttribute('data-keep', (p.getAttribute('data-keep') ?? '') + keep);
      else if (section !== undefined) parent?.closest('section.docx')?.setAttribute('data-section', section);
      else parent?.closest('tr')?.setAttribute('data-header', '');
    }
    if (!from) continue;
    nodes.push(t.data.slice(from));
    t.replaceWith(...nodes.filter((n) => n !== ''));
    if (parent?.tagName === 'SPAN' && !parent.childNodes.length) parent.remove();
  }
}

/**
 * Splits a table at the first row that ends below the limit, so that its rows from there go to the
 * next page under a copy of its header rows. Returns those rows as a table, or null when the
 * table cannot split before that row (header rows only, or a cell spanning rows down past it).
 */
function splitTable(table: HTMLTableElement, limit: number): HTMLTableElement | null {
  const rows = [...table.rows].filter((r) => r.closest('table') === table);
  let cut = rows.findIndex((r) => r.getBoundingClientRect().bottom > limit + 0.5);
  // A cell spanning several rows keeps them together.
  for (let i = 0; i < cut; i++) for (const c of rows[i].cells) if (i + c.rowSpan > cut) cut = i;
  let headers = 0;
  while (headers < rows.length && rows[headers].hasAttribute('data-header')) headers += 1;
  if (cut <= headers) return null;
  const tail = table.cloneNode(false) as HTMLTableElement;
  for (const c of table.children) if (c.tagName === 'COLGROUP') tail.append(c.cloneNode(true));
  for (const h of rows.slice(0, headers)) tail.append(h.cloneNode(true));
  tail.append(...rows.slice(cut));
  return tail;
}

/** Where a line of a paragraph starts (a place in the DOM), and the top and bottom of its text. */
interface Line {
  node: Node;
  offset: number;
  top: number;
  bottom: number;
}

/**
 * A paragraph's lines, from where its text and pictures are. A picture or other box within a line
 * counts whole; text in boxes out of the lines (floating or placed) is left out.
 */
function linesOf(p: HTMLElement): Line[] {
  const doc = p.ownerDocument;
  const view = doc.defaultView!;
  const range = doc.createRange();
  const lines: Line[] = [];
  const add = (node: Node, offset: number, r: DOMRect) => {
    if (!r.width && !r.height) return;
    const line = lines[lines.length - 1];
    if (line && (r.top + r.bottom) / 2 <= line.bottom) {
      line.top = Math.min(line.top, r.top);
      line.bottom = Math.max(line.bottom, r.bottom);
    } else lines.push({ node, offset, top: r.top, bottom: r.bottom });
  };
  const text = (node: Text) => {
    range.selectNodeContents(node);
    const rects = range.getClientRects();
    if (rects.length < 2) {
      if (rects.length) add(node, 0, rects[0]);
      return;
    }
    for (let i = 0; i < node.length; i++) {
      const c = node.data.charCodeAt(i);
      if (c >= 0xdc00 && c <= 0xdfff) continue; // the second half of a character
      range.setStart(node, i);
      range.setEnd(node, Math.min(node.length, c >= 0xd800 && c <= 0xdbff ? i + 2 : i + 1));
      add(node, i, range.getBoundingClientRect());
    }
  };
  const visit = (el: Element) => {
    for (const [i, n] of [...el.childNodes].entries()) {
      if (n.nodeType === 3) text(n as Text);
      if (n.nodeType !== 1 || (n as Element).tagName === 'BR') continue;
      const e = n as Element;
      const s = view.getComputedStyle(e);
      if (s.display === 'none' || s.float !== 'none' || s.position === 'absolute' || s.position === 'fixed') continue;
      if (s.display.startsWith('inline-') || e.localName === 'svg' || /^(?:IMG|CANVAS|VIDEO|OBJECT|IFRAME)$/.test(e.tagName)) add(el, i, e.getBoundingClientRect());
      else visit(e);
    }
  };
  visit(p);
  return lines;
}

/** Cuts a paragraph where a line starts, leaving the lines above; returns the rest, as a paragraph that continues it. */
function cutParagraph(p: HTMLElement, at: Line): HTMLElement {
  const range = p.ownerDocument.createRange();
  range.setStart(at.node, at.offset);
  range.setEnd(p, p.childNodes.length);
  const rest = p.cloneNode(false) as HTMLElement;
  rest.removeAttribute('id');
  rest.setAttribute('data-cont', '');
  if (rest.dataset.keep) rest.dataset.keep = rest.dataset.keep.replace('j', '');
  rest.append(range.extractContents());
  p.setAttribute('data-split', '');
  return rest;
}

/**
 * Splits a paragraph between its lines: the lines that end above the limit stay, and the rest,
 * returned, goes on. At least two lines stay and two go (Word's widow and orphan control) unless
 * the paragraph allows one, and a paragraph that keeps its lines together does not split, except
 * one that starts its page, which splits wherever it has to.
 */
function splitParagraph(p: HTMLElement, limit: number, alone: boolean): HTMLElement | null {
  const keep = p.dataset.keep ?? '';
  if (keep.includes('l') && !alone) return null;
  const lines = linesOf(p);
  const style = p.ownerDocument.defaultView!.getComputedStyle(p);
  const below = parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth);
  // The first k lines end halfway between the text of the last of them and of the next.
  let fit = 0;
  while (fit + 1 < lines.length && (lines[fit].bottom + lines[fit + 1].top) / 2 + below <= limit + 0.5) fit += 1;
  const least = keep.includes('w') ? 1 : 2;
  let cut = Math.min(fit, lines.length - least);
  if (cut < least) cut = alone ? Math.min(fit, lines.length - 1) : 0;
  for (; cut >= 1; cut -= 1) {
    const rest = cutParagraph(p, lines[cut]);
    if (p.getBoundingClientRect().bottom <= limit + 0.5) {
      if (style.textAlign === 'justify') p.style.textAlignLast = 'justify';
      return rest;
    }
    // Lines of different heights end a little lower than reckoned: one line fewer.
    p.append(...rest.childNodes);
    p.removeAttribute('data-split');
    if (cut - 1 < least && !alone) break;
  }
  return null;
}

/**
 * Moves what does not fit above the limit to a new page after this one, with the same size,
 * margins, header and footer: from the first paragraph or table that runs below it, split between
 * its lines or rows where it may be, together with the paragraphs kept with it. Returns the new
 * page, or null when nothing can move (the page starts with a line, row or picture that does not
 * fit, or the text is in columns).
 */
function splitPage(page: HTMLElement, limit: number): HTMLElement | null {
  const view = page.ownerDocument.defaultView!;
  const articles = [...page.children].filter((c): c is HTMLElement => c.tagName === 'ARTICLE');
  for (const [ai, article] of articles.entries()) {
    const blocks = [...article.children] as HTMLElement[];
    let at = blocks.findIndex((b) => b.getBoundingClientRect().bottom > limit + 0.5);
    if (at < 0) continue;
    if (Number(view.getComputedStyle(article).columnCount) > 1) return null;
    const block = blocks[at];
    let tail: HTMLElement | null = null;
    if (block.getBoundingClientRect().top < limit) {
      // Elements of the preview's frame: not instances of this window's HTMLTableElement.
      if (block.tagName === 'TABLE') tail = splitTable(block as HTMLTableElement, limit);
      else if (block.tagName === 'P') tail = splitParagraph(block, limit, ai === 0 && at === 0);
    }
    if (!tail) {
      // Paragraphs kept with the next one go with it, unless that would leave the page empty.
      let k = at;
      while (k > 0 && blocks[k - 1].dataset.keep?.includes('n')) k -= 1;
      if (k > 0 || ai > 0) at = k;
      if (ai === 0 && at === 0) return null;
    }
    const moved = tail ? [tail, ...blocks.slice(at + 1)] : blocks.slice(at);
    // Word leaves out the space above a paragraph at the top of a page it ran onto by itself.
    if (moved[0].tagName === 'P') moved[0].style.marginTop = '0px';
    const next = page.cloneNode(false) as HTMLElement;
    next.removeAttribute('data-section');
    next.setAttribute('data-flow', '');
    const header = [...page.children].find((c) => c.tagName === 'HEADER');
    const footer = [...page.children].find((c) => c.tagName === 'FOOTER');
    if (header) next.append(header.cloneNode(true));
    const rest = article.cloneNode(false) as HTMLElement;
    rest.append(...moved);
    next.append(rest, ...articles.slice(ai + 1));
    if (footer) next.append(footer.cloneNode(true));
    page.after(next);
    return next;
  }
  return null;
}

/** List numbers followed by a tab reach to the text's indent, as in Word (the rule is in the page's styles). */
function hangLists(doc: Document) {
  const view = doc.defaultView!;
  for (const p of doc.querySelectorAll<HTMLElement>('p[class*="docx-num-"]')) {
    const indent = parseFloat(view.getComputedStyle(p).textIndent);
    if (indent < 0) p.style.setProperty('--hang', `${-indent}px`);
  }
}

/**
 * The tab stop that a tab at x (points from the margin) runs to: the paragraph's next stop after
 * it, the left indent on the first line of a paragraph with a hanging indent, or else the next
 * default stop; default stops before the paragraph's own last stop are left out, as in Word.
 */
export function nextStop(stops: TabStop[], x: number, every: number, hang?: number): TabStop {
  let stop = stops.find(([pos]) => pos > x + 0.25);
  if (hang !== undefined && hang > x + 0.25 && (!stop || hang < stop[0])) stop = [hang, 'left', 'none'];
  if (stop) return stop;
  const from = Math.max(x, stops.length ? stops[stops.length - 1][0] : 0);
  return [(Math.floor((from + 0.25) / every) + 1) * every, 'left', 'none'];
}

/**
 * How far the text after a tab reaches on its line, up to the next tab, or up to its decimal
 * point: what a right, centre or decimal stop lines up. In pixels from the tab's end.
 */
function textAfter(tab: HTMLElement, next: HTMLElement | undefined, p: HTMLElement, box: DOMRect, decimal: boolean): number {
  const doc = p.ownerDocument;
  const range = doc.createRange();
  if (decimal) {
    const walker = doc.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    walker.currentNode = tab;
    for (let n = walker.nextNode(); n && !next?.contains(n); n = walker.nextNode()) {
      const at = tab.contains(n) ? -1 : (n as Text).data.indexOf('.');
      if (at < 0) continue;
      range.setStart(n, at);
      range.setEnd(n, at + 1);
      return range.getBoundingClientRect().left - box.right;
    }
  }
  range.setStartAfter(tab);
  if (next) range.setEndBefore(next);
  else range.setEnd(p, p.childNodes.length);
  const mid = (box.top + box.bottom) / 2;
  let end = box.right;
  for (const r of range.getClientRects()) if (r.width && r.top <= mid && r.bottom >= mid) end = Math.max(end, r.right);
  return end - box.right;
}

const LEADERS: Record<string, string> = { dot: '.', middleDot: '\u00b7', hyphen: '\u2011', underscore: '_', heavy: '_' };

/** Makes a tab the given width in pixels: its space (own wide) widened, or filled with its leader's dots, dashes or line. */
function fill(tab: HTMLElement, width: number, own: number, leader: string) {
  const ch = LEADERS[leader];
  if (ch) {
    // Measured in a row and without ligatures (fonts join dots into ellipses, but not when spaced out).
    tab.style.fontVariantLigatures = 'none';
    tab.textContent = ch.repeat(8);
    const each = tab.getBoundingClientRect().width / 8;
    const k = each > 0 ? Math.floor(width / each) : 0;
    if (k > 0) {
      tab.textContent = ch.repeat(k);
      tab.style.letterSpacing = `${(width - tab.getBoundingClientRect().width) / k}px`;
      return;
    }
    tab.textContent = '\u00a0';
  }
  tab.style.wordSpacing = `${width - own}px`;
}

/**
 * Lays out tabs as Word does, left to right in each paragraph: each runs to its stop (nextStop,
 * or a positional tab's place), and right, centre and decimal stops line up the text after them.
 * Stops are measured from the margin, or from the edge of a table cell.
 */
function setTabs(tabs: HTMLElement[], every: number) {
  const byParagraph = new Map<HTMLElement, HTMLElement[]>();
  for (const t of tabs) {
    const p = t.closest('p');
    if (p) byParagraph.set(p, [...(byParagraph.get(p) ?? []), t]);
  }
  for (const [p, list] of byParagraph) {
    const style = p.ownerDocument.defaultView!.getComputedStyle(p);
    if (style.direction === 'rtl') continue;
    let stops: TabStop[] = [];
    try {
      stops = JSON.parse(p.dataset.tabs || '[]');
    } catch {
      // none
    }
    const left = parseFloat(style.marginLeft);
    const right = parseFloat(style.marginRight);
    const hang = parseFloat(style.textIndent) < 0 ? left * 0.75 : undefined;
    for (const [i, tab] of list.entries()) {
      tab.textContent = '\u00a0';
      tab.style.wordSpacing = '';
      tab.style.letterSpacing = '';
      tab.style.fontVariantLigatures = '';
      const box = tab.getBoundingClientRect();
      if (!box.height) continue;
      const line = p.getBoundingClientRect();
      const x = (box.left - (line.left - left)) * 0.75;
      const align = tab.dataset.align;
      let stop: TabStop;
      if (align) {
        const from = align.includes('i') ? left : 0;
        const to = left + line.width + (align.includes('i') ? 0 : right);
        const kind = align[0] === 'r' ? 'right' : align[0] === 'c' ? 'center' : 'left';
        stop = [(kind === 'right' ? to : kind === 'center' ? (from + to) / 2 : from) * 0.75, kind, tab.dataset.leader ?? 'none'];
      } else stop = nextStop(stops, x, every, hang);
      const [pos, kind, leader] = stop;
      let width = (pos - x) / 0.75;
      if (/^(?:right|end|center|decimal)$/.test(kind)) {
        const after = textAfter(tab, list[i + 1], p, box, kind === 'decimal');
        // A pixel short: text that ends at the margin would otherwise wrap from rounding.
        width -= (kind === 'center' ? after / 2 : after) + 1;
      }
      fill(tab, Math.max(0, width), box.width, leader);
    }
  }
}

/**
 * Lays out the pages in the document that prints (the preview), once it and its fonts have
 * loaded: list numbers and tabs first; then fits each page to its sheet; then fills in the page
 * numbers and the tabs of headers and footers, and shows the pages. A page whose text runs up to
 * 6% past its sheet, from small differences between the browser's fonts and Word's, is scaled
 * down to fit; one that runs on further (the file does not record Word's page breaks) is split
 * into pages (splitPage). Returns how many sheets the pages print on, and how many pages still
 * run onto more than one.
 */
export function fitPages(doc: Document): { sheets: number; overflowing: number } {
  const view = doc.defaultView!;
  const wrapper = doc.querySelector<HTMLElement>('.docx-wrapper');
  const every = Number(wrapper?.dataset.tab) || 36;
  const inMargin = (t: HTMLElement) => !!t.closest('header, footer');
  let sheets = 0;
  let overflowing = 0;
  try {
    hangLists(doc);
    setTabs([...doc.querySelectorAll<HTMLElement>('span.docx-tab')].filter((t) => !inMargin(t)), every);
    for (let page = doc.querySelector<HTMLElement>('section.docx'); page; page = page.nextElementSibling as HTMLElement | null) {
      if (!page.matches('section.docx')) continue;
      const current = page;
      const style = view.getComputedStyle(page);
      const padTop = parseFloat(style.paddingTop);
      const padBottom = parseFloat(style.paddingBottom);
      const paper = page.style.minHeight;
      const height = parseFloat(paper) * (paper.endsWith('pt') ? 4 / 3 : 1);
      const top = page.getBoundingClientRect().top;
      // The text ends above the bottom margin, or above the footer where that reaches higher; 3px
      // short, as in print a page is 2pt shorter than its paper.
      const footer = [...page.children].find((c): c is HTMLElement => c.tagName === 'FOOTER');
      const footerTop = footer?.style.bottom.endsWith('pt') ? height - (parseFloat(footer.style.bottom) * 4) / 3 - footer.getBoundingClientRect().height : height;
      const limit = top + Math.min(height - padBottom, footerTop) - 3;
      const room = limit - top - padTop;
      const end = () => {
        current.style.setProperty('min-height', '0px', 'important');
        const b = current.getBoundingClientRect().bottom - padBottom;
        current.style.setProperty('min-height', paper);
        return b;
      };
      if (!(room > 0) || end() <= limit) {
        sheets += 1;
        continue;
      }
      const articles = [...page.children].filter((c): c is HTMLElement => c.tagName === 'ARTICLE');
      // Space below the last paragraph may run into the bottom margin, as in Word.
      const last = articles[articles.length - 1]?.lastElementChild;
      if (last?.tagName === 'P') {
        const below = last as HTMLElement;
        const was = below.style.marginBottom;
        below.style.marginBottom = '0px';
        if (end() <= limit) {
          sheets += 1;
          continue;
        }
        below.style.marginBottom = was;
      }
      const over = end() - limit;
      const flow = articles.reduce((sum, a) => sum + a.getBoundingClientRect().height, 0);
      if (!page.hasAttribute('data-flow') && over <= 0.06 * room && flow > over) {
        const zoom = Math.floor((1 - over / flow) * 1000) / 1000;
        for (const a of articles) a.style.zoom = String(zoom);
        if (end() <= limit) {
          sheets += 1;
          continue;
        }
        for (const a of articles) a.style.zoom = '';
      }
      if (splitPage(page, limit)) {
        sheets += 1;
        continue;
      }
      overflowing += 1;
      sheets += Math.ceil((end() - top - padTop) / room);
    }
    numberPages([...doc.querySelectorAll<HTMLElement>('section.docx')], JSON.parse(wrapper?.dataset.sections ?? '[]'));
    // Header and footer tabs, now that their page numbers are in.
    setTabs([...doc.querySelectorAll<HTMLElement>('span.docx-tab')].filter(inMargin), every);
  } finally {
    wrapper?.setAttribute('data-fitted', '');
  }
  return { sheets, overflowing };
}

// ---------------------------------------------------------------------------------------------
// Line spacing

/**
 * docx-preview's CSS with Word's line spacing. "Multiple" spacing (a bare number) becomes that
 * many times the font's own line height (--lk, set wherever a font is), and the multiple is kept
 * in --lm for the text runs, which work out their own; "at least" (calc(100% + Xpt), which adds
 * the font size) becomes the larger of X and the font's line height. Exact spacing stays.
 */
export function spacingCss(css: string, factor: (family: string) => number): string {
  return css
    .replace(/font-family:\s*([^;{}]+?)\s*(?=;|\})/g, (m, f: string) => `${m}; --lk: ${factor(f)}`)
    .replace(/line-height:\s*(\d*\.?\d+)\s*(?=;|\})/g, (_, n: string) => `--lm: ${n}; line-height: calc(${n} * var(--lk, 1.2))`)
    .replace(/line-height:\s*calc\(100% \+ (\d*\.?\d+)pt\)\s*(?=;|\})/g, (_, x: string) => `--lm: initial; line-height: max(${x}pt, calc(var(--lk, 1.2) * 1em))`)
    .replace(/line-height:\s*(\d*\.?\d+pt)\s*(?=;|\})/g, (_, v: string) => `--lm: initial; line-height: ${v}`);
}

/**
 * Rules giving paragraphs the font of their style's text. docx-preview sets fonts on the text
 * runs only (".docx span", "p.docx_heading1 span"), so a paragraph keeps the browser's 12pt
 * Times, and every line of 9pt text would still be as tall as a line of 12pt Times.
 */
export function strutCss(css: string): string {
  const rules: string[] = [];
  for (const m of css.matchAll(/(?:^|\n)\s*(\.docx|p\.docx_[\w-]+) span\s*\{([^}]*)\}/g)) {
    const decls = m[2]
      .split(';')
      .map((d) => d.trim())
      .filter((d) => /^(?:font-family|font-size|--lk)\s*:/.test(d));
    if (decls.length) rules.push(`${m[1] === '.docx' ? '.docx p' : m[1]} { ${decls.join('; ')}; }`);
  }
  return rules.join('\n');
}

/** Each font's own line height (Word's "single" spacing, CSS's "normal") per point of font size. */
async function lineHeights(families: string[], faces: string): Promise<Map<string, number>> {
  const style = document.createElement('style');
  style.textContent = faces;
  const probe = document.createElement('span');
  probe.textContent = 'Hg';
  probe.setAttribute('aria-hidden', 'true');
  Object.assign(probe.style, { position: 'absolute', left: '-10000px', top: '0', visibility: 'hidden', display: 'inline-block', whiteSpace: 'nowrap', fontSize: '100px', lineHeight: 'normal' });
  document.head.append(style);
  document.body.append(probe);
  const out = new Map<string, number>();
  try {
    for (const f of families) {
      probe.style.fontFamily = '';
      probe.style.fontFamily = f;
      if (!probe.style.fontFamily) continue;
      await document.fonts?.load(`100px ${f}`).catch(() => undefined);
      const h = probe.getBoundingClientRect().height;
      if (h > 50 && h < 400) out.set(f, Math.round(h * 10) / 1000);
    }
  } finally {
    probe.remove();
    style.remove();
  }
  return out;
}

/** docx-preview's CSS and the pages' own styles with Word's line spacing, and the rules that go before and after them. */
async function lineSpacing(css: string, body: HTMLElement): Promise<{ before: string; css: string; after: string }> {
  const faces = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  const rest = css.replace(/@font-face\s*\{[^}]*\}/g, '');
  const vars = new Map([...rest.matchAll(/(--docx-[\w-]+)\s*:\s*([^;}]+)/g)].map((m) => [m[1], m[2].trim()]));
  const resolve = (f: string) => f.replace(/var\((--[\w-]+)(?:\s*,\s*([^)]*))?\)/g, (_, v: string, fallback?: string) => vars.get(v) ?? fallback ?? '').trim();
  const base = '"Times New Roman"'; // Word's font where a document names none

  const styled = [...body.querySelectorAll<HTMLElement>('[style]')];
  const families = new Set([base]);
  for (const m of rest.matchAll(/font-family:\s*([^;{}]+?)\s*(?=;|\})/g)) families.add(resolve(m[1]));
  for (const el of styled) if (el.style.fontFamily) families.add(resolve(el.style.fontFamily));
  families.delete('');
  const measured = await lineHeights([...families], faces.join('\n'));
  const factor = (f: string) => measured.get(resolve(f)) ?? 1.2;

  for (const el of styled) {
    if (el.style.fontFamily) el.style.setProperty('--lk', String(factor(el.style.fontFamily)));
    const lh = el.style.lineHeight;
    if (!lh) continue;
    if (/^\d*\.?\d+$/.test(lh)) {
      el.style.setProperty('--lm', lh);
      el.style.lineHeight = `calc(${lh} * var(--lk, 1.2))`;
      continue;
    }
    el.style.setProperty('--lm', 'initial');
    // Browsers may give calc(100% + 18pt) back as calc(100% + 24px).
    const atLeast = /^calc\(100% \+ (\d*\.?\d+)(pt|px)\)$/.exec(lh);
    if (atLeast) el.style.lineHeight = `max(${atLeast[1]}${atLeast[2]}, calc(var(--lk, 1.2) * 1em))`;
  }

  const spaced = spacingCss(rest, factor);
  return {
    before: `.docx { font-family: ${base}; font-size: 10pt; --lk: ${factor(base)}; }`,
    css: `${faces.join('\n')}\n${spaced}`,
    after: [
      strutCss(spaced),
      // Text runs: the paragraph's multiple of their own font's line height, or else the paragraph's spacing.
      '.docx span { line-height: calc(var(--lm) * var(--lk)); }',
      // An empty paragraph is a line tall, as in Word.
      '.docx p::after { content: "\\200b"; }',
    ].join('\n'),
  };
}

// ---------------------------------------------------------------------------------------------
// The page to print

/**
 * Print rules for the page sizes used: each gets a named page of exactly that size without
 * margins (each page box carries the document's margins as padding). In print a page box is 2pt
 * shorter than the paper, so rounding never pushes its last line onto a sheet of its own.
 */
export function pageRules(sizes: PageSize[]): string {
  return sizes
    .map(({ w, h }, i) => `@page wp${i} { size: ${w} ${h}; margin: 0; }\n@media print { section.docx.wp${i} { page: wp${i}; min-height: calc(${h} - 2pt) !important; } }`)
    .join('\n');
}

/** The document as a page to print. Throws a readable message for files that are not .docx. */
export async function wordToPrintPage(bytes: Uint8Array, title = 'Document'): Promise<WordPage> {
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error('This is an old .doc file or a password-protected Word file. Open it in Word and save it as .docx (without a password), then try again.');
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error('This file is not a Word .docx document.');
  const prepared = await prepare(bytes);
  const { renderAsync } = await import('docx-preview');
  // Laid out in elements of this page that are never shown, then handed to the preview as HTML.
  const body = document.createElement('div');
  const styles = document.createElement('div');
  try {
    await renderAsync(prepared.bytes, body, styles, {
      className: 'docx',
      inWrapper: true,
      hideWrapperOnPrint: true,
      breakPages: true,
      // Recorded breaks are already turned into page breaks; this keeps continuous sections on one page.
      ignoreLastRenderedPageBreak: false,
      ignoreWidth: false,
      ignoreHeight: false,
      ignoreFonts: false,
      useBase64URL: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderEndnotes: true,
      renderChanges: false,
      renderComments: false,
      experimental: false,
    });
  } catch (e) {
    throw new Error(`This Word file could not be read${e instanceof Error && e.message ? ` (${e.message})` : ''}. If it opens in Word, save it again as .docx and try that.`);
  }

  const pages = [...body.querySelectorAll<HTMLElement>('section.docx')];
  takeMarks(body);
  // Tabs, page breaks and page numbers are done by fitPages in the preview; until then the pages stay hidden.
  const wrapper = body.querySelector('.docx-wrapper');
  wrapper?.setAttribute('data-sections', JSON.stringify(prepared.sections));
  wrapper?.setAttribute('data-tab', String(prepared.tabEvery));
  pages.forEach(dropTrailingBlanks);
  pages.forEach(placeFooter);
  const sizes: PageSize[] = [];
  for (const s of pages) {
    const w = s.style.width;
    const h = s.style.minHeight;
    if (!w || !h) continue;
    let i = sizes.findIndex((p) => p.w === w && p.h === h);
    if (i < 0) i = sizes.push({ w, h }) - 1;
    s.classList.add(`wp${i}`);
  }

  const css = [...styles.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n');
  const spacing = await lineSpacing(css, body);
  // List numbers followed by a tab: the number's box reaches to the text's indent (--hang, from fitPages).
  const tabbed = [...css.matchAll(/(p\.docx-num-[\w-]+):before\s*\{[^}]*content:[^;]*\\9/g)].map((m) => `${m[1]}::before`);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${spacing.before}</style><style>${spacing.css}</style><style>${spacing.after}
.docx { hyphens: ${prepared.hyphenate ? 'auto' : 'manual'}; }
section.docx > article:not(:last-of-type) { margin-bottom: 0; }
.docx-wrapper:not([data-fitted]) { visibility: hidden; }
${tabbed.length ? `${tabbed.join(', ')} { display: inline-block; min-width: var(--hang, 0px); text-indent: 0; }` : ''}
/* A paragraph split across pages: the first part without space below or the paragraph's end, the rest without its first line's indent, number or space above. */
.docx p[data-split] { margin-bottom: 0 !important; }
.docx p[data-split]::after { content: none; }
.docx p[data-keep*="j"] { text-align-last: justify; }
.docx p[data-cont] { display: block !important; text-indent: 0 !important; margin-top: 0 !important; counter-set: none !important; }
.docx p[data-cont]::before { content: none !important; counter-increment: none !important; }
html, body { margin: 0; background: #fff; }
body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
@page { margin: 0; }
${pageRules(sizes)}
@media print {
  section.docx { break-after: page; box-decoration-break: clone; -webkit-box-decoration-break: clone; overflow: clip; }
  section.docx:last-of-type { break-after: auto; }
}
</style></head><body>${body.innerHTML}</body></html>`;
  return { html };
}
