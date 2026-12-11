/**
 * The browser's side of counting tool use (see store.ts): a tool page says "view" once when it
 * opens, and "use" the first time it saves a file or copies a result. Nothing else is sent: no
 * cookie, no identifier, nothing from the files or what was typed.
 */

let page: { slug: string; at: number; used: boolean } | null = null;

function send(slug: string, kind: 'view' | 'use') {
  if (typeof navigator === 'undefined' || navigator.webdriver) return;
  const body = JSON.stringify({ slug, kind });
  try {
    if (navigator.sendBeacon?.('/api/usage', body)) return;
  } catch {
    // Fall back to fetch below.
  }
  void fetch('/api/usage', { method: 'POST', body, keepalive: true }).catch(() => {});
}

/** A tool page opened. React may mount it twice in a row; that is one visit. */
export function pageOpened(slug: string) {
  const now = Date.now();
  if (page?.slug === slug && now - page.at < 3000) return;
  page = { slug, at: now, used: false };
  send(slug, 'view');
}

/** The tool on the page saved a file or copied a result: one use per visit, however many files. */
export function toolUsed() {
  if (!page || page.used) return;
  page.used = true;
  send(page.slug, 'use');
}

/**
 * Counts a file saved from `doc` as a use. Tools save files through a link to a blob made in the
 * browser; a link to a file on the site (a sample in the help text) is not a use of the tool.
 */
export function watchDownloads(doc: Document) {
  const onClick = (e: Event) => {
    const a = (e.target as Element | null)?.closest?.('a[download]') as HTMLAnchorElement | null;
    if (a && /^(blob|data):/.test(a.getAttribute('href') ?? '')) toolUsed();
  };
  doc.addEventListener('click', onClick, true);
  return () => doc.removeEventListener('click', onClick, true);
}
