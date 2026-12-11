'use client';

import { useRef, useState, type ReactNode } from 'react';
import { toolUsed } from '@/lib/usage/beacon';
import { Notice } from './kit';

/**
 * A page laid out for printing, shown in a frame, with the button that prints it: the browser's
 * own print to PDF makes the file. Pages wider than the frame are zoomed out on screen only, so
 * the print keeps their size.
 */
export function PrintPreview({
  html,
  title,
  pages,
  onLayout,
  disabled,
  actions,
  note,
}: {
  html: string;
  title: string;
  /** CSS selector of the page boxes, which the preview shows whole. */
  pages: string;
  /** Called with the preview's document once it and its fonts have loaded; what it changes prints too. */
  onLayout?: (doc: Document) => void;
  disabled?: boolean;
  actions?: ReactNode;
  note?: ReactNode;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  // The page that has been laid out and fitted: printing waits for it.
  const [ready, setReady] = useState<string | null>(null);

  const fit = async () => {
    const f = frame.current;
    const doc = f?.contentDocument;
    if (!f || !doc?.head) return;
    await doc.fonts?.ready;
    onLayout?.(doc);
    const widths = [...doc.querySelectorAll(pages)].map((el) => el.getBoundingClientRect().width);
    const zoom = widths.length ? Math.min(1, f.clientWidth / (Math.max(...widths) + 64)) : 1;
    if (zoom < 1) {
      // Scaled as drawn rather than zoomed: text laid out at a zoomed size can wrap differently,
      // and the preview keeps the lines and pages of the print.
      const z = zoom.toFixed(3);
      const style = doc.createElement('style');
      style.textContent = `@media screen { html { overflow-x: hidden; } body { position: absolute; top: 0; left: 0; width: calc(100% / ${z}); transform: scale(${z}); transform-origin: 0 0; } }`;
      doc.head.append(style);
    }
    setReady(html);
  };

  const print = () => {
    const w = frame.current?.contentWindow;
    if (!w) return;
    toolUsed();
    w.focus();
    w.print();
  };

  return (
    <>
      <iframe ref={frame} title={`Preview of ${title}`} srcDoc={html} onLoad={() => void fit()} className="h-[65vh] w-full border border-rule bg-white" />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn" disabled={disabled || ready !== html} onClick={print}>
          Save as PDF
        </button>
        {actions}
      </div>
      <Notice>
        In the print window, choose <strong>Save as PDF</strong> as the printer (on Windows also <strong>Microsoft Print to PDF</strong>), then save.
        {note ? <> {note}</> : null}
      </Notice>
    </>
  );
}
