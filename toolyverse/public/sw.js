/*
 * Toolyverse service worker: the site installs as an app, and pages that have been opened once
 * keep working without internet (every tool runs in the browser, so a saved page is a working tool).
 *
 *  - Pages: from the network first, so they are always current. The copy saved on this device is
 *    used when there is no connection, or when the network takes longer than SLOW_MS and a copy
 *    exists. A page showing a signed-in person (their name is in the header) is never saved as it
 *    is: the signed-out version of that page is saved instead.
 *  - /_next/static/ and the PDF editor's /assets/: built files whose names change with every build.
 *    Saved the first time they are used, then served from the device.
 *  - The site's other files (the OCR engine and languages, the PDF editor, pdf.js, pictures, fonts):
 *    from the network first. Saved the first time they are used, so the big ones take space only
 *    once someone uses them, and written again only when they change.
 *  - Never handled: /api, /admin, /login, /signup, /account, other sites, and anything but GET.
 *
 * Changing VERSION throws away everything saved by earlier versions.
 */
const VERSION = 'v1';
const PAGES = `tv-pages-${VERSION}`;
const STATIC = `tv-static-${VERSION}`;
const FILES = `tv-files-${VERSION}`;
const LIMIT = { [PAGES]: 200, [STATIC]: 600, [FILES]: 400 };
const OFFLINE = '/offline';
const SLOW_MS = 4000;
/** A member's page is saved again (signed out) at most this often. */
const RESAVE_MS = 24 * 60 * 60 * 1000;
const NEVER = /^\/(api|admin|login|signup|account)(\/|$)/;
const BUILT = /^\/(_next\/static|pdf-editor\/app\/assets)\//;
const FILE = /\.(js|mjs|css|wasm|json|webmanifest|png|jpe?g|gif|webp|avif|svg|ico|ttf|otf|woff2?|gz|traineddata|bcmap|pfb|onnx)$/i;
/**
 * The attribute src/app/layout.tsx puts on <body> when someone is signed in. Only the tag itself
 * counts: the page data React embeds further down may mention the attribute's name.
 */
const MEMBER = /<body\b[^>]*\sdata-tv-member[\s=>]/i;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(saveOfflinePage().catch(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = Object.keys(LIMIT);
      for (const name of await caches.keys()) if (name.startsWith('tv-') && !keep.includes(name)) await caches.delete(name);
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') return event.respondWith(page(event, url));
  if (NEVER.test(url.pathname) || url.pathname === '/sw.js' || request.headers.has('range')) return;
  if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') return;
  if (BUILT.test(url.pathname)) return event.respondWith(cacheFirst(event, STATIC));
  // Other /_next/ addresses (page data for in-app navigation, development files) go straight through.
  if (url.pathname.startsWith('/_next/')) return;
  if (FILE.test(url.pathname)) return event.respondWith(networkFirst(event, FILES));
});

/** The address a page is saved under, or null for pages that are not saved. */
function pageKey(url) {
  if (NEVER.test(url.pathname)) return null;
  // The same page with ?something may differ; only plain pages are saved (and the editor's frame,
  // a fixed file opened with settings in its address).
  if (url.search && !url.pathname.endsWith('.html')) return null;
  return url.origin + url.pathname;
}

async function page(event, url) {
  const key = pageKey(url);
  let saving = null;
  const network = Promise.resolve(event.preloadResponse)
    .then((preloaded) => preloaded || fetch(event.request))
    .then((res) => {
      if (key && isHtml(res)) saving = savePage(key, res.clone());
      return res;
    });
  event.waitUntil(network.then(() => saving).catch(() => {}));
  if (!key) return network.catch(() => offline(url));

  const saved = caches.open(PAGES).then((cache) => cache.match(key));
  try {
    const first = await Promise.race([network, new Promise((resolve) => setTimeout(resolve, SLOW_MS, 'slow'))]);
    // A server that is down behind its proxy answers 502 or 503: the saved copy is better than that.
    if (first !== 'slow') return first.status >= 500 ? (await saved) || first : first;
    return (await saved) || (await network);
  } catch {
    return (await saved) || offline(url);
  }
}

const isHtml = (res) => res.ok && res.type === 'basic' && /text\/html/i.test(res.headers.get('content-type') || '');

async function savePage(key, res) {
  let html = await res.text();
  const pages = await caches.open(PAGES);
  if (MEMBER.test(html)) {
    // Someone is signed in: save the page as a signed-out visitor sees it, now and then.
    const old = await pages.match(key);
    if (old && Date.now() - Date.parse(old.headers.get('x-tv-saved') || '') < RESAVE_MS) return;
    const anon = await fetch(key, { credentials: 'omit' });
    if (!isHtml(anon)) return;
    html = await anon.text();
    if (MEMBER.test(html)) return;
  }
  await pages.put(key, htmlResponse(html));
  await trim(pages, LIMIT[PAGES]);
}

function htmlResponse(html) {
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Tv-Saved': new Date().toISOString() } });
}

/** The page "You are offline", and the built files it needs, saved when the worker installs. */
async function saveOfflinePage() {
  const res = await fetch(OFFLINE, { credentials: 'omit', cache: 'no-store' });
  if (!isHtml(res)) return;
  const html = await res.text();
  const built = await caches.open(STATIC);
  const files = [...new Set(html.match(/\/_next\/static\/[^"'\s)<>\\]+/g) || [])];
  await Promise.all(
    files.map(async (file) => {
      if (await built.match(file)) return;
      const r = await fetch(file).catch(() => null);
      if (r && r.ok) await built.put(file, r);
    }),
  );
  await (await caches.open(PAGES)).put(new URL(OFFLINE, self.location.origin).href, htmlResponse(html));
}

async function offline(url) {
  const pages = await caches.open(PAGES);
  return (
    (await pages.match(url.origin + url.pathname)) ||
    (await pages.match(new URL(OFFLINE, self.location.origin).href)) ||
    new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Offline</title><p>You are offline. Connect to the internet and try again.</p>', {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  );
}

async function cacheFirst(event, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(event.request, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(event.request);
  if (res.status === 200 && res.type === 'basic') event.waitUntil(cache.put(event.request, res.clone()).then(() => trim(cache, LIMIT[name])).catch(() => {}));
  return res;
}

async function networkFirst(event, name) {
  const cache = await caches.open(name);
  let res;
  try {
    res = await fetch(event.request);
  } catch (error) {
    const hit = await cache.match(event.request, { ignoreVary: true });
    if (hit) return hit;
    throw error;
  }
  if (res.status === 200 && res.type === 'basic') {
    // Big files (OCR languages, the editor's fonts) are written again only when they changed.
    const old = await cache.match(event.request, { ignoreVary: true });
    if (!old || !sameFile(old, res)) event.waitUntil(cache.put(event.request, res.clone()).then(() => trim(cache, LIMIT[name])).catch(() => {}));
  }
  return res;
}

function sameFile(a, b) {
  const tags = ['etag', 'last-modified'];
  return tags.some((h) => a.headers.get(h)) && [...tags, 'content-length'].every((h) => a.headers.get(h) === b.headers.get(h));
}

/** Keeps the most recently saved `max` entries. */
async function trim(cache, max) {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - max))) await cache.delete(key);
}
