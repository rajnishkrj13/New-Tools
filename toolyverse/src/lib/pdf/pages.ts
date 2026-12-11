import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNull, PDFRef, PDFStream, degrees, type PDFObject } from 'pdf-lib';

/** A page of the new PDF: which page of the original (counted from 0), and how far to turn it. */
export interface PagePick {
  index: number;
  /** Degrees clockwise, added to the turn the page already has. */
  turn?: number;
}

const N = (name: string) => PDFName.of(name);

/**
 * A new PDF made of some pages of `src`, in the order given and turned as asked.
 *
 * A plain page copy (pdf-lib's copyPages) also copies everything a kept page refers to: the
 * page a link leads to (a contents page links to every chapter), the pages a form field's
 * other boxes sit on, the next page of an article thread. Those copies are not in the page
 * list, so no viewer shows them, but they are in the file, and a page someone deleted for
 * privacy could be read straight out of it. So references that only lead to other pages are
 * cut before copying; afterwards, links are pointed at the kept copy of their page (or dropped
 * when their page was left out), and whatever nothing uses any more is left out of the file.
 *
 * `src` is changed (those references are cut), so pass a document loaded for this purpose.
 * Bookmarks and the form itself are not carried over; fields keep their drawn appearance.
 */
export async function pickPages(src: PDFDocument, picks: PagePick[]): Promise<PDFDocument> {
  const pages = src.getPages();
  for (const i of new Set(picks.map((p) => p.index))) {
    const node = pages[i].node;
    node.delete(N('B')); // article beads: a thread runs on through other pages
    const annots = node.lookupMaybe(N('Annots'), PDFArray);
    for (let j = 0; annots && j < annots.size(); j++) {
      const a = annots.lookupMaybe(j, PDFDict);
      if (!a) continue;
      a.delete(N('P')); // the page the annotation is on: optional
      a.delete(N('IRT')); // the comment this one replies to, which may be on another page
      // A form field's box points to its field, and the field to its boxes on other pages.
      if (a.get(N('Subtype')) === N('Widget')) a.delete(N('Parent'));
    }
  }

  const out = await PDFDocument.create({ updateMetadata: false });
  const copies = await out.copyPages(
    src,
    picks.map((p) => p.index),
  );
  copies.forEach((page, j) => {
    const turn = picks[j].turn ?? 0;
    if (turn) page.setRotation(degrees((((page.getRotation().angle + turn) % 360) + 360) % 360));
    out.addPage(page);
  });
  const title = src.getTitle();
  if (title) out.setTitle(title);
  const author = src.getAuthor();
  if (author) out.setAuthor(author);

  // Pages copied only because something still points at them (a link's destination): the kept
  // copy of the same page shares its content streams; a page that was left out has none.
  const ctx = out.context;
  const kept = out.getPages();
  const inList = new Set(kept.map((p) => p.ref));
  const contentOf = (d: PDFDict) => d.get(N('Contents'))?.toString();
  const byContent = new Map<string, PDFRef>();
  for (const p of kept) {
    const c = contentOf(p.node);
    if (c && !byContent.has(c)) byContent.set(c, p.ref);
  }
  const stray = new Map<PDFRef, PDFObject>();
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (inList.has(ref) || !(obj instanceof PDFDict) || obj.get(N('Type')) !== N('Page')) continue;
    const c = contentOf(obj);
    stray.set(ref, (c && byContent.get(c)) || PDFNull);
  }
  if (stray.size) {
    for (const [, obj] of ctx.enumerateIndirectObjects()) swapRefs(obj, stray);
    // Links whose page was left out lead nowhere now: remove them.
    for (const p of kept) {
      const annots = p.node.lookupMaybe(N('Annots'), PDFArray);
      if (!annots) continue;
      const live = annots.asArray().filter((a) => !leadsNowhere(ctx.lookup(a)));
      if (live.length < annots.size()) p.node.set(N('Annots'), ctx.obj(live));
    }
  }

  // Leave out of the file everything the document no longer uses.
  const used = new Set<PDFRef>();
  const todo: (PDFObject | undefined)[] = [ctx.trailerInfo.Root, ctx.trailerInfo.Info];
  while (todo.length) {
    const x = todo.pop();
    if (x instanceof PDFRef) {
      if (used.has(x)) continue;
      used.add(x);
      todo.push(ctx.lookup(x));
    } else if (x instanceof PDFStream) todo.push(x.dict);
    else if (x instanceof PDFDict) for (const [, v] of x.entries()) todo.push(v);
    else if (x instanceof PDFArray) todo.push(...x.asArray());
  }
  for (const [ref] of ctx.enumerateIndirectObjects()) if (!used.has(ref)) ctx.delete(ref);
  return out;
}

/** Replaces references to the pages in `swap`, anywhere inside one object. */
function swapRefs(obj: PDFObject, swap: Map<PDFRef, PDFObject>) {
  const todo: PDFObject[] = [obj];
  while (todo.length) {
    const x = todo.pop()!;
    if (x instanceof PDFStream) todo.push(x.dict);
    else if (x instanceof PDFDict) {
      for (const [k, v] of x.entries()) {
        if (v instanceof PDFRef) {
          const to = swap.get(v);
          if (to) x.set(k, to);
        } else todo.push(v);
      }
    } else if (x instanceof PDFArray) {
      for (let i = 0; i < x.size(); i++) {
        const v = x.get(i);
        if (v instanceof PDFRef) {
          const to = swap.get(v);
          if (to) x.set(i, to);
        } else todo.push(v);
      }
    }
  }
}

/** A link to a page that is not in the document any more. */
function leadsNowhere(a: PDFObject | undefined) {
  if (!(a instanceof PDFDict) || a.get(N('Subtype')) !== N('Link')) return false;
  const dest = a.lookup(N('Dest')) ?? a.lookupMaybe(N('A'), PDFDict)?.lookup(N('D'));
  return dest instanceof PDFArray && dest.get(0) === PDFNull;
}
