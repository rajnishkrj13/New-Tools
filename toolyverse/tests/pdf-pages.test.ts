import { describe, expect, it } from 'vitest';
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, degrees, type PDFPage } from 'pdf-lib';
import { pickPages } from '@/lib/pdf/pages';

/**
 * Organize, Delete, Extract and Split PDF: the new file holds the chosen pages and nothing of
 * the others, even when a kept page links to one that was left out.
 */

const N = PDFName.of;
const latin1 = (b: Uint8Array) => Buffer.from(b).toString('latin1');

/** Three pages whose content says SECRET-PAGE-n; page 1 is a contents page linking to 2 and 3, with a form field whose second box is on page 2. */
async function sample() {
  const doc = await PDFDocument.create();
  const pages = [1, 2, 3].map(() => doc.addPage([200, 200]));
  const ctx = doc.context;
  pages.forEach((p, i) => p.node.set(N('Contents'), ctx.register(ctx.stream(`BT /F1 12 Tf 10 10 Td (SECRET-PAGE-${i + 1}) Tj ET`))));
  const link = (to: PDFPage) => ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Link', Rect: [0, 0, 50, 20], Dest: [to.ref, 'Fit'] }));
  const look = (text: string) => ctx.register(ctx.stream(`BT /F1 9 Tf 2 2 Td (${text}) Tj ET`, { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 80, 14] }));
  const field = ctx.nextRef();
  const box = (page: PDFPage, text: string) => ctx.register(ctx.obj({ Type: 'Annot', Subtype: 'Widget', Rect: [100, 100, 180, 114], Parent: field, P: page.ref, AP: { N: look(text) } }));
  const box1 = box(pages[0], 'FIELD-ON-PAGE-1');
  const box2 = box(pages[1], 'FIELD-ON-PAGE-2');
  ctx.assign(field, ctx.obj({ FT: 'Tx', T: 'Account', Kids: [box1, box2] }));
  pages[0].node.set(N('Annots'), ctx.obj([link(pages[1]), link(pages[2]), box1]));
  pages[1].node.set(N('Annots'), ctx.obj([box2]));
  doc.catalog.set(N('AcroForm'), ctx.obj({ Fields: [field] }));
  return doc.save();
}

async function pick(picks: Parameters<typeof pickPages>[1]) {
  const out = await pickPages(await PDFDocument.load(await sample()), picks);
  const bytes = await out.save({ useObjectStreams: false });
  return { bytes, text: latin1(bytes), doc: await PDFDocument.load(bytes) };
}

const contentOf = (page: PDFPage) => latin1((page.node.lookup(N('Contents')) as PDFRawStream).getContents());
const annotsOf = (page: PDFPage) => page.node.lookupMaybe(N('Annots'), PDFArray)?.asArray().map((a) => page.doc.context.lookup(a, PDFDict)) ?? [];

describe('choosing pages of a PDF', () => {
  it('leaves a deleted page out of the file, even when a kept page links to it', async () => {
    const { text, doc } = await pick([{ index: 0 }, { index: 2 }]);
    expect(doc.getPageCount()).toBe(2);
    expect(text).toContain('SECRET-PAGE-1');
    expect(text).toContain('SECRET-PAGE-3');
    expect(text).not.toContain('SECRET-PAGE-2');
    expect(text).not.toContain('FIELD-ON-PAGE-2');
    const pageObjects = doc.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFDict && o.get(N('Type')) === N('Page'));
    expect(pageObjects.length).toBe(2);
  });

  it('points links at the kept page they lead to, and removes links to deleted pages', async () => {
    const { doc } = await pick([{ index: 0 }, { index: 2 }]);
    const [first, second] = doc.getPages();
    const links = annotsOf(first).filter((a) => a.get(N('Subtype')) === N('Link'));
    expect(links.length).toBe(1);
    expect(links[0].lookup(N('Dest'), PDFArray).get(0)).toBe(second.ref);
  });

  it('keeps how a form field looks on a kept page', async () => {
    const { text, doc } = await pick([{ index: 0 }]);
    const widget = annotsOf(doc.getPages()[0]).find((a) => a.get(N('Subtype')) === N('Widget'))!;
    expect(widget.get(N('AP'))).toBeDefined();
    expect(text).toContain('FIELD-ON-PAGE-1');
    expect(text).not.toContain('FIELD-ON-PAGE-2');
    expect(text).not.toContain('SECRET-PAGE-2');
  });

  it('puts pages in the order given and turns them as asked', async () => {
    const { doc } = await pick([{ index: 2, turn: 90 }, { index: 0 }, { index: 1, turn: -90 }]);
    const pages = doc.getPages();
    expect(pages.map((p) => contentOf(p).match(/SECRET-PAGE-\d/)![0])).toEqual(['SECRET-PAGE-3', 'SECRET-PAGE-1', 'SECRET-PAGE-2']);
    expect(pages.map((p) => p.getRotation().angle)).toEqual([90, 0, 270]);
    // Every page is kept, so both contents links still lead to their pages.
    const links = annotsOf(pages[1]).filter((a) => a.get(N('Subtype')) === N('Link'));
    expect(links.map((l) => l.lookup(N('Dest'), PDFArray).get(0))).toEqual([pages[2].ref, pages[0].ref]);
  });

  it('adds a turn to the one a page already has', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([200, 100]).setRotation(degrees(270));
    const out = await pickPages(await PDFDocument.load(await doc.save()), [{ index: 0, turn: 180 }]);
    expect(out.getPages()[0].getRotation().angle).toBe(90);
  });
});
