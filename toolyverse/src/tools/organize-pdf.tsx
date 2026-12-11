'use client';

import { useEffect, useState } from 'react';
import { openPdf, renderPage } from '@/lib/pdf/render';
import { Bench, FileDrop, Notice, Spinner, baseName, download, type ToolProps } from './kit';
import { usePdfFile } from './usePdfFile';

type Mode = 'organize' | 'delete' | 'reorder' | 'extract';

/** A page of the new PDF: which page of the original it is, how far it is turned, and whether it is deleted. */
interface Item {
  src: number;
  turn: number;
  gone: boolean;
}

const HOW: Record<Mode, string> = {
  organize: 'Drag pages into a new order (or use the arrows under each page), click pages to select them, and delete or rotate them.',
  delete: 'Click the pages you want to remove, then press Delete selected. Deleted pages can be put back until you download.',
  reorder: 'Drag pages into the order you want. On a phone, use the arrows under each page.',
  extract: 'Click the pages you want to keep. They are saved as a new PDF in the order shown here.',
};

/** Page numbers as short ranges: 1, 2, 3, 7 → "1–3, 7". */
function ranges(pages: number[]): string {
  const out: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    let j = i;
    while (j + 1 < pages.length && pages[j + 1] === pages[j] + 1) j++;
    out.push(j > i + 1 ? `${pages[i]}–${pages[j]}` : j === i + 1 ? `${pages[i]}, ${pages[j]}` : `${pages[i]}`);
    i = j;
  }
  return out.join(', ');
}

export default function OrganizePdf(props: ToolProps) {
  const mode: Mode = props.preset?.mode === 'delete' || props.preset?.mode === 'reorder' || props.preset?.mode === 'extract' ? props.preset.mode : 'organize';
  const pdf = usePdfFile();
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [seen, setSeen] = useState<Uint8Array | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState('');
  // Thumbnails are drawn in the background; the PDF can be saved before they are all done.
  const [drawing, setDrawing] = useState(false);

  // A new file starts in its own order, nothing turned, deleted or selected.
  if (pdf.bytes !== seen) {
    setSeen(pdf.bytes);
    setItems(Array.from({ length: pdf.pages }, (_, src) => ({ src, turn: 0, gone: false })));
    setPicked(new Set());
  }

  useEffect(() => {
    if (!pdf.bytes) return;
    let cancelled = false;
    const urls: string[] = [];
    (async () => {
      setDrawing(true);
      const doc = await openPdf(pdf.bytes!);
      // Smaller pictures for long files, so every page can be shown.
      const scale = doc.numPages > 300 ? 0.12 : doc.numPages > 100 ? 0.18 : 0.25;
      for (let i = 0; i < doc.numPages && !cancelled; i++) {
        const c = await renderPage(doc, i, scale);
        urls.push(c.toDataURL('image/jpeg', 0.7));
        // Fewer updates for long files: every page at first, then every tenth.
        if (!cancelled && (i < 24 || i % 10 === 9 || i === doc.numPages - 1)) setThumbs([...urls]);
      }
      await doc.destroy();
      if (!cancelled) setDrawing(false);
    })().catch((e) => !cancelled && (pdf.setError((e as Error).message), setDrawing(false)));
    return () => {
      cancelled = true;
    };
  }, [pdf.bytes]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!pdf.file || !pdf.bytes)
    return (
      <>
        <FileDrop accept="application/pdf,.pdf" onFiles={(f) => (setThumbs([]), pdf.open(f[0]))} props={props} label="Choose a PDF" />
        {pdf.error && <Notice tone="bad">{pdf.error}</Notice>}
      </>
    );

  const kept = items.filter((it) => !it.gone);
  const keptPicked = kept.filter((it) => picked.has(it.src));
  const changed = items.some((it, i) => it.src !== i || it.turn || it.gone);
  const goneCount = items.length - kept.length;
  // Where each page ends up in the new PDF (deleted pages do not count; 0 for a deleted page).
  const placesIn = (list: Item[]) => {
    let n = 0;
    return list.map((it) => (it.gone ? 0 : ++n));
  };
  const places = placesIn(items);

  const moveTo = (from: number, to: number) => {
    if (from === to || to < 0 || to >= items.length) return;
    const next = [...items];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    setItems(next);
    setSaid(`Page ${it.src + 1} is now page ${placesIn(next)[to]} of the new PDF.`);
  };
  const update = (pos: number, patch: Partial<Item>) => setItems((list) => list.map((it, j) => (j === pos ? { ...it, ...patch } : it)));
  const toggle = (src: number) =>
    setPicked((was) => {
      const next = new Set(was);
      if (next.has(src)) next.delete(src);
      else next.add(src);
      return next;
    });
  const deletePicked = () => {
    setItems(items.map((it) => (picked.has(it.src) ? { ...it, gone: true } : it)));
    setSaid(`${picked.size} page${picked.size === 1 ? '' : 's'} deleted.`);
    setPicked(new Set());
  };
  const turnPicked = () => setItems(items.map((it) => (picked.has(it.src) ? { ...it, turn: (it.turn + 90) % 360 } : it)));

  const save = async (only: 'all' | 'picked') => {
    const keep = only === 'picked' ? keptPicked : kept;
    if (!keep.length) return;
    setBusy('Saving…');
    try {
      const [{ PDFDocument }, { pickPages }] = await Promise.all([import('pdf-lib'), import('@/lib/pdf/pages')]);
      const src = await PDFDocument.load(pdf.bytes!, { updateMetadata: false });
      const out = await pickPages(
        src,
        keep.map((k) => ({ index: k.src, turn: k.turn })),
      );
      download(await out.save(), `${baseName(pdf.file!.name)}-${only === 'picked' ? 'selected-pages' : 'organized'}.pdf`, 'application/pdf');
    } catch (e) {
      pdf.setError((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const extract = mode === 'extract';
  return (
    <Bench>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="label">
          {pdf.file.name} · {pdf.pages} page{pdf.pages === 1 ? '' : 's'}
          {changed ? ` → ${kept.length} page${kept.length === 1 ? '' : 's'}` : ''}
        </p>
        <button type="button" className="btn btn-ghost !min-h-9 text-sm" onClick={() => (pdf.reset(), setThumbs([]))}>
          Another PDF
        </button>
      </div>
      <p className="mt-3 text-[0.92rem] text-ink-2">{HOW[mode]}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <button type="button" className="btn btn-ghost !min-h-9" onClick={() => setPicked(picked.size === kept.length ? new Set() : new Set(kept.map((it) => it.src)))}>
          {picked.size && picked.size === kept.length ? 'Select none' : 'Select all'}
        </button>
        {!extract && (
          <button type="button" className="btn btn-ghost !min-h-9" disabled={!picked.size} onClick={deletePicked}>
            Delete selected{picked.size ? ` (${picked.size})` : ''}
          </button>
        )}
        <button type="button" className="btn btn-ghost !min-h-9" disabled={!picked.size} onClick={turnPicked}>
          ↻ Rotate selected
        </button>
        <button type="button" className="btn btn-ghost !min-h-9" onClick={() => (setItems([...items].reverse()), setSaid('Page order reversed.'))}>
          Reverse order
        </button>
        {changed && (
          <button type="button" className="btn btn-ghost !min-h-9" onClick={() => (setItems(items.map((it) => ({ ...it, turn: 0, gone: false })).sort((a, b) => a.src - b.src)), setPicked(new Set()), setSaid('Back to the original pages.'))}>
            Undo all changes
          </button>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>

      <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-4">
        {items.map((it, pos) => {
          const place = places[pos];
          const on = picked.has(it.src);
          return (
            <li
              key={it.src}
              draggable={!it.gone}
              onDragStart={(e) => {
                setDrag(pos);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(pos));
              }}
              onDragOver={(e) => {
                if (drag === null) return;
                e.preventDefault();
                if (over !== pos) setOver(pos);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (drag !== null) moveTo(drag, pos);
                setDrag(null);
                setOver(null);
              }}
              onDragEnd={() => (setDrag(null), setOver(null))}
              className={`flex flex-col items-center gap-1.5 border p-1.5 ${over === pos && drag !== pos ? 'border-ink border-dashed' : on ? 'border-ink' : 'border-transparent'} ${drag === pos ? 'opacity-50' : ''}`}
            >
              {/* A checkbox drawn as the page: a <div>, because Firefox will not start a drag on a <button>. */}
              <div
                role="checkbox"
                tabIndex={it.gone ? -1 : 0}
                aria-checked={on}
                aria-disabled={it.gone}
                aria-label={`Page ${it.src + 1}${it.gone ? ', deleted' : ''}`}
                onClick={() => !it.gone && toggle(it.src)}
                onKeyDown={(e) => {
                  if (it.gone || (e.key !== ' ' && e.key !== 'Enter')) return;
                  e.preventDefault();
                  toggle(it.src);
                }}
                className={`relative flex h-[150px] w-full items-center justify-center outline-offset-2 ${it.gone ? '' : 'cursor-pointer'} ${on ? 'bg-[color-mix(in_srgb,var(--ink)_10%,transparent)]' : 'bg-paper-2'}`}
              >
                {thumbs[it.src] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumbs[it.src]} alt="" draggable={false} className={`max-h-[138px] max-w-[106px] border border-rule-2 shadow-sm transition-transform ${it.gone ? 'opacity-25' : ''}`} style={{ transform: `rotate(${it.turn}deg)` }} />
                ) : (
                  <span className="text-[0.8rem] text-ink-3">…</span>
                )}
                {on && (
                  <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center bg-ink text-[0.75rem] text-paper" aria-hidden="true">
                    ✓
                  </span>
                )}
                {it.gone && <span className="absolute bg-paper px-1.5 py-0.5 text-[0.75rem] font-semibold text-bad">Deleted</span>}
              </div>
              <span className="label">
                {place && place !== it.src + 1 ? `${place} · was ${it.src + 1}` : `Page ${it.src + 1}`}
              </span>
              <div className="flex items-center gap-0.5">
                <button type="button" className="btn btn-ghost !min-h-8 !px-2" aria-label={`Move page ${it.src + 1} back`} disabled={it.gone || pos === 0} onClick={() => moveTo(pos, pos - 1)}>
                  ←
                </button>
                <button type="button" className="btn btn-ghost !min-h-8 !px-2" aria-label={`Turn page ${it.src + 1}`} disabled={it.gone} onClick={() => update(pos, { turn: (it.turn + 90) % 360 })}>
                  ↻
                </button>
                {!extract && (
                  <button
                    type="button"
                    className="btn btn-ghost !min-h-8 !px-2"
                    aria-label={it.gone ? `Put page ${it.src + 1} back` : `Delete page ${it.src + 1}`}
                    onClick={() => {
                      update(pos, { gone: !it.gone });
                      if (!it.gone && on) toggle(it.src);
                    }}
                  >
                    {it.gone ? '↩' : '✕'}
                  </button>
                )}
                <button type="button" className="btn btn-ghost !min-h-8 !px-2" aria-label={`Move page ${it.src + 1} forward`} disabled={it.gone || pos === items.length - 1} onClick={() => moveTo(pos, pos + 1)}>
                  →
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {extract ? (
          <>
            <button type="button" className="btn" disabled={!!busy || !keptPicked.length} onClick={() => save('picked')}>
              {keptPicked.length ? `Download the ${keptPicked.length} selected page${keptPicked.length === 1 ? '' : 's'}` : 'Select pages to download'}
            </button>
            <button type="button" className="btn btn-ghost" disabled={!!busy || !kept.length || !changed} onClick={() => save('all')}>
              Download all pages as arranged
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn" disabled={!!busy || !kept.length || !changed} onClick={() => save('all')}>
              Download PDF ({kept.length} page{kept.length === 1 ? '' : 's'})
            </button>
            {picked.size > 0 && (
              <button type="button" className="btn btn-ghost" disabled={!!busy || !keptPicked.length} onClick={() => save('picked')}>
                Only the {keptPicked.length} selected
              </button>
            )}
          </>
        )}
      </div>
      {extract && keptPicked.length > 0 && <p className="mt-2 text-[0.85rem] text-ink-3">{keptPicked.length === 1 ? 'Page' : 'Pages'} {ranges(keptPicked.map((it) => it.src + 1))} of the original.</p>}
      {!extract && goneCount > 0 && (
        <p className="mt-2 text-[0.85rem] text-ink-3">
          {goneCount} page{goneCount === 1 ? '' : 's'} deleted: {ranges(items.filter((it) => it.gone).map((it) => it.src + 1).sort((a, b) => a - b))}.
        </p>
      )}
      {!kept.length && <Notice tone="warn">Every page is deleted. Put at least one back to download a PDF.</Notice>}
      {(busy || drawing) && <Spinner text={busy || 'Drawing pages…'} />}
      {pdf.error && <Notice tone="bad">{pdf.error}</Notice>}
    </Bench>
  );
}
