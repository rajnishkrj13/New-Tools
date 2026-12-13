import { PDFDocument } from 'pdf-lib';
import type { EditorObject } from '../types/objects';
import type { Matrix, PageInfo } from '../types/pdf';
import { applyMatrix, invert, makePageInfo, mul } from '../engines/CoordinateMapper';
import { openSource, readPages } from '../engines/PdfRenderer';
import { rotateMark } from '../engines/TextHighlighter';
import { newId } from '../utils/imageUtils';
import { validatePdfFile } from '../utils/validationUtils';
import { getState } from './documentStore';
import { parsePageRanges } from '../engines/PdfTools';
import { askText } from './promptActions';
import { sizeLimitProblem } from '../utils/embed';

/**
 * Page tools: delete, rotate, move, insert a blank page, add the pages of another PDF.
 * The original file is not touched while editing; the page list is the plan that the
 * exporter carries out. Every action is one undo step and keeps edits on their pages.
 */

const renumber = (pages: PageInfo[]): PageInfo[] => pages.map((p, i) => (p.index === i ? p : { ...p, index: i }));

/** Moves edits to the new position of their page; edits of removed pages are dropped. */
function remap(objects: EditorObject[], before: PageInfo[], after: PageInfo[]): EditorObject[] {
  const where = new Map(after.map((p, i) => [p.id, i]));
  const out: EditorObject[] = [];
  for (const o of objects) {
    const to = where.get(before[o.pageIndex]?.id);
    if (to === undefined) continue;
    out.push(to === o.pageIndex ? o : { ...o, pageIndex: to });
  }
  return out;
}

function apply(pages: PageInfo[], objects: EditorObject[], focus: number) {
  const s = getState();
  const next = renumber(pages);
  s.commitDoc(remap(objects, s.pages, next), next);
  getState().goToPage(Math.max(0, Math.min(focus, next.length - 1)));
}

export function deletePage(index: number) {
  const s = getState();
  if (s.pages.length <= 1) return s.toast('A document needs at least one page.', 'warning');
  apply(s.pages.filter((_, i) => i !== index), s.objects, Math.min(index, s.pages.length - 2));
}

export function movePage(from: number, to: number) {
  const s = getState();
  if (from === to || !s.pages[from] || to < 0 || to >= s.pages.length) return;
  const pages = [...s.pages];
  const [page] = pages.splice(from, 1);
  pages.splice(to, 0, page);
  apply(pages, s.objects, to);
}

/** Moves an edit from one orientation of its page to another. */
function rotateObject(o: EditorObject, m: Matrix, delta: number): EditorObject {
  if ('points' in o) {
    const points: number[] = [];
    for (let i = 0; i + 1 < o.points.length; i += 2) points.push(...applyMatrix(m, o.points[i], o.points[i + 1]));
    return { ...o, points } as EditorObject;
  }
  if (o.type === 'textedit' || o.type === 'celledit') return o;
  if (o.type === 'highlight') return rotateMark(o, m);
  if (!('rotation' in o)) {
    // Whiteout / redaction boxes stay upright rectangles.
    const [ax, ay] = applyMatrix(m, o.x, o.y);
    const [bx, by] = applyMatrix(m, o.x + o.width, o.y + o.height);
    return { ...o, x: Math.min(ax, bx), y: Math.min(ay, by), width: Math.abs(bx - ax), height: Math.abs(by - ay) };
  }
  const [x, y] = applyMatrix(m, o.x, o.y);
  return { ...o, x, y, rotation: (((o.rotation + delta) % 360) + 360) % 360 };
}

/** Rotates a page by a multiple of 90 degrees (clockwise for positive values). */
export function rotatePage(index: number, delta: number) {
  const s = getState();
  const old = s.pages[index];
  if (!old) return;
  const edits = s.objects.filter((o) => o.pageIndex === index && (o.type === 'textedit' || o.type === 'celledit')).length;
  if (
    edits &&
    !window.confirm(
      `This page has ${edits} change${edits > 1 ? 's' : ''} to its original text. They cannot be kept when the page is rotated and will be removed (Undo brings them back). Rotate anyway?`,
    )
  ) {
    return;
  }
  const next = makePageInfo(old, index, old.userRotation + delta);
  // Same point on the paper, old screen position -> new screen position.
  const m = mul(next.viewTransform, invert(old.viewTransform));
  const objects = s.objects
    .filter((o) => !(o.pageIndex === index && (o.type === 'textedit' || o.type === 'celledit')))
    .map((o) => (o.pageIndex === index ? rotateObject(o, m, next.rotation - old.rotation) : o));
  apply(s.pages.map((p, i) => (i === index ? next : p)), objects, index);
}

/** Inserts an empty page after `after`, with the size of that page. */
export function insertBlankPage(after: number) {
  const s = getState();
  const ref = s.pages[after] ?? s.pages[s.pages.length - 1];
  const page = makePageInfo(
    { id: `blank:${newId()}`, source: 'blank', srcIndex: 0, viewBox: [0, 0, ref?.width ?? 612, ref?.height ?? 792], userUnit: 1, baseRotation: 0 },
    after + 1,
  );
  const pages = [...s.pages];
  pages.splice(after + 1, 0, page);
  apply(pages, s.objects, after + 1);
}

/** Adds the pages of another PDF after `after`, asking which pages when `ask` is set. Returns how many were added. */
export async function insertPdfFile(file: File, after: number, ask = true): Promise<number> {
  const s = getState();
  const tooBig = sizeLimitProblem(file.name, file.size);
  if (tooBig) {
    s.toast(tooBig, 'error');
    return 0;
  }
  s.setLoading(`Adding ${file.name}…`);
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const problem = validatePdfFile(file.name, bytes);
    if (problem) throw new Error(problem);
    // It must be readable for display and rewritable for export.
    await PDFDocument.load(bytes, { updateMetadata: false }).catch((e) => {
      throw new Error(
        /encrypt/i.test(e?.message ?? '')
          ? `"${file.name}" is encrypted, so its pages cannot be added. Use an unprotected copy.`
          : `"${file.name}" has a structure that cannot be combined with this document.`,
      );
    });
    const id = `add-${newId()}`;
    const all = await readPages(await openSource(id, bytes), id);
    let added = all;
    if (all.length > 1 && ask) {
      getState().setLoading(null);
      const answer = await askText({
        title: 'Pages to add',
        message: `"${file.name}" has ${all.length} pages. Which ones do you want to add?`,
        label: 'Pages (for example 1-3, 5)',
        initial: `1-${all.length}`,
        okLabel: 'Add pages',
        validate: (v) => (parsePageRanges(v, all.length) ? null : `Enter page numbers between 1 and ${all.length}, for example 1-3, 5.`),
      });
      if (answer === null) return 0;
      // The same page may be asked for twice; each copy needs its own identity.
      const seen = new Map<string, number>();
      added = parsePageRanges(answer, all.length)!.map((i) => {
        const n = seen.get(all[i].id) ?? 0;
        seen.set(all[i].id, n + 1);
        return n ? { ...all[i], id: `${all[i].id}#${n}` } : all[i];
      });
    }
    const now = getState();
    now.addSource(id, file.name, bytes);
    const pages = [...now.pages];
    pages.splice(after + 1, 0, ...added);
    now.setLoading(null);
    apply(pages, now.objects, after + 1);
    if (ask) getState().toast(`Added ${added.length} page${added.length > 1 ? 's' : ''} from ${file.name}.`, 'success');
    return added.length;
  } catch (e: any) {
    getState().setLoading(null);
    getState().toast(e?.message ?? 'The PDF could not be added.', 'error');
    return 0;
  }
}

/** Adds every page of several PDFs, in the order given, after `after`. */
export async function insertPdfFiles(files: File[], after: number) {
  if (files.length === 1) return void (await insertPdfFile(files[0], after));
  let at = after;
  let pages = 0;
  let done = 0;
  for (const f of files) {
    const n = await insertPdfFile(f, at, false);
    if (n) done++;
    at += n;
    pages += n;
  }
  if (done) getState().toast(`Added ${pages} page${pages === 1 ? '' : 's'} from ${done} file${done === 1 ? '' : 's'}.`, 'success');
}

/** Inserts a copy of a page right after it, with a copy of everything that was added to it. */
export function duplicatePage(index: number) {
  const s = getState();
  const old = s.pages[index];
  if (!old) return;
  const copy = makePageInfo({ ...old, id: `${old.id.split('#')[0]}#${newId().slice(0, 8)}` }, index + 1, old.userRotation);
  const pages = [...s.pages];
  pages.splice(index + 1, 0, copy);
  const next = renumber(pages);
  // Changes to the page's own text point at paragraphs by page id: the copies point at the copy.
  const oldKey = `p${old.id}r`;
  const copies = s.objects
    .filter((o) => o.pageIndex === index)
    .map((o): EditorObject => {
      const c = { ...o, id: newId(), pageIndex: index + 1, groupId: undefined } as EditorObject;
      if (c.type === 'textedit' && c.paragraphId.startsWith(oldKey)) return { ...c, paragraphId: `p${copy.id}r${c.paragraphId.slice(oldKey.length)}` };
      if (c.type === 'field') return { ...c, name: `${c.name}_copy${newId().slice(0, 4)}` };
      if (c.type === 'link') return { ...c, sourceRef: undefined };
      return c;
    });
  s.commitDoc([...remap(s.objects, s.pages, next), ...copies], next);
  getState().goToPage(index + 1);
}
