'use client';

import dynamic from 'next/dynamic';
import { useEffect, type ComponentType } from 'react';
import { pageOpened, watchDownloads } from '@/lib/usage/beacon';
import type { ToolProps } from './kit';

/**
 * Each tool's code is its own chunk, so a page downloads only the tool it shows. Tools are
 * server-rendered too (heavy libraries are imported inside event handlers), which gives search
 * engines and slow connections the real form instead of a spinner.
 */
const loading = () => <div className="h-[260px] border border-ink bg-card" aria-hidden="true" />;

const TOOLS: Record<string, ComponentType<ToolProps>> = {
  'pdf-editor': dynamic(() => import('./pdf-editor'), { loading }),
  'merge-pdf': dynamic(() => import('./merge-pdf'), { loading }),
  'split-pdf': dynamic(() => import('./split-pdf'), { loading }),
  'compress-pdf': dynamic(() => import('./compress-pdf'), { loading }),
  'rotate-pdf': dynamic(() => import('./rotate-pdf'), { loading }),
  'organize-pdf': dynamic(() => import('./organize-pdf'), { loading }),
  'jpg-to-pdf': dynamic(() => import('./jpg-to-pdf'), { loading }),
  'pdf-to-jpg': dynamic(() => import('./pdf-to-jpg'), { loading }),
  'protect-pdf': dynamic(() => import('./protect-pdf'), { loading }),
  'unlock-pdf': dynamic(() => import('./unlock-pdf'), { loading }),
  'pdf-to-word': dynamic(() => import('./pdf-to-word'), { loading }),
  'pdf-to-excel': dynamic(() => import('./pdf-to-excel'), { loading }),
  'word-to-excel': dynamic(() => import('./word-to-excel'), { loading }),
  'excel-to-pdf': dynamic(() => import('./excel-to-pdf'), { loading }),
  'word-to-pdf': dynamic(() => import('./word-to-pdf'), { loading }),
  'compress-image': dynamic(() => import('./compress-image'), { loading }),
  'resize-image': dynamic(() => import('./resize-image'), { loading }),
  'remove-background': dynamic(() => import('./remove-background'), { loading }),
  'crop-image': dynamic(() => import('./crop-image'), { loading }),
  'photo-with-name-and-date': dynamic(() => import('./photo-with-name-and-date'), { loading }),
  'signature-resizer': dynamic(() => import('./signature-resizer'), { loading }),
  'change-image-dpi': dynamic(() => import('./change-image-dpi'), { loading }),
  'increase-image-size-in-kb': dynamic(() => import('./increase-image-size-in-kb'), { loading }),
  'image-to-text': dynamic(() => import('./image-to-text'), { loading }),
  'qr-code-generator': dynamic(() => import('./qr-code-generator'), { loading }),
  'qr-code-scanner': dynamic(() => import('./qr-code-scanner'), { loading }),
  'typing-test': dynamic(() => import('./typing-test'), { loading }),
  'convert-image': dynamic(() => import('./convert-image'), { loading }),
  'gst-calculator': dynamic(() => import('./gst-calculator'), { loading }),
  'gst-late-fee-calculator': dynamic(() => import('./gst-late-fee-calculator'), { loading }),
  'gstin-validator': dynamic(() => import('./gstin-validator'), { loading }),
  'hsn-code-finder': dynamic(() => import('./hsn-code-finder'), { loading }),
  'gst-invoice-generator': dynamic(() => import('./gst-invoice-generator'), { loading }),
  'gstr1-to-excel': dynamic(() => import('./gstr1-to-excel'), { loading }),
  'gstr3b-to-excel': dynamic(() => import('./gstr3b-to-excel'), { loading }),
  'gstr1-vs-gstr3b': dynamic(() => import('./gstr1-vs-gstr3b'), { loading }),
  'gstr2b-merger': dynamic(() => import('./gstr2b-merger'), { loading }),
  'gstr2b-vs-purchase-register': dynamic(() => import('./gstr2b-vs-purchase-register'), { loading }),
  'tally-journal-entry-excel': dynamic(() => import('./tally-journal-entry-excel'), { loading }),
  'excel-to-tally-xml-converter': dynamic(() => import('./excel-to-tally-xml-converter'), { loading }),
  'tally-xml-to-excel-converter': dynamic(() => import('./tally-xml-to-excel-converter'), { loading }),
  'tally-xml-import': dynamic(() => import('./tally-xml-import'), { loading }),
  'tally-xml-export': dynamic(() => import('./tally-xml-export'), { loading }),
  'tally-xml-converter': dynamic(() => import('./tally-xml-converter'), { loading }),
  'tally-journal-entry-templates': dynamic(() => import('./tally-journal-entry-templates'), { loading }),
  'tally-xml-validator': dynamic(() => import('./tally-xml-validator'), { loading }),
  'bank-statement-to-tally': dynamic(() => import('./bank-statement-to-tally'), { loading }),
  'unit-converter': dynamic(() => import('./unit-converter'), { loading }),
  'number-to-words': dynamic(() => import('./number-to-words'), { loading }),
  'age-calculator': dynamic(() => import('./age-calculator'), { loading }),
  'case-converter': dynamic(() => import('./case-converter'), { loading }),
  'word-counter': dynamic(() => import('./word-counter'), { loading }),
};

/** `slug` is the tool to run; `page` the page it runs on, whose visits and uses are counted. */
export function ToolHost({ slug, page, focus, ...props }: ToolProps & { slug: string; page?: string; focus?: string }) {
  const Tool = TOOLS[slug];
  useEffect(() => {
    if (!page || !Tool) return;
    pageOpened(page);
    return watchDownloads(document);
  }, [page, Tool]);
  return Tool ? <Tool {...props} focus={focus} /> : null;
}
