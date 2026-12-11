import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';

/**
 * The service worker (public/sw.js), run as it is against a fake network and fake caches: what it
 * saves, what it never touches, and what it answers with when there is no connection.
 */

const ORIGIN = 'https://toolyverse.test';
const code = fs.readFileSync(path.join(__dirname, '..', 'public', 'sw.js'), 'utf8');

type Init = { status?: number; headers?: Record<string, string> };
const basic = (body: string, init: Init = {}) => {
  const res = new Response(body, { status: init.status ?? 200, headers: { 'content-type': 'text/html; charset=utf-8', ...init.headers } });
  Object.defineProperty(res, 'type', { value: 'basic' });
  return res;
};

class FakeCache {
  entries = new Map<string, { body: ArrayBuffer; status: number; headers: [string, string][] }>();
  puts = 0;
  key = (r: string | { url: string }) => new URL(typeof r === 'string' ? r : r.url, ORIGIN).href;
  async match(r: string | { url: string }) {
    const e = this.entries.get(this.key(r));
    return e ? new Response(e.body.slice(0), { status: e.status, headers: e.headers }) : undefined;
  }
  async put(r: string | { url: string }, res: Response) {
    this.puts++;
    const k = this.key(r);
    this.entries.delete(k);
    this.entries.set(k, { body: await res.arrayBuffer(), status: res.status, headers: [...res.headers] });
  }
  async keys() {
    return [...this.entries.keys()].map((url) => ({ url }));
  }
  async delete(r: string | { url: string }) {
    return this.entries.delete(this.key(r));
  }
}

let site: Record<string, () => Response>;
let online: boolean;
let fetched: { url: string; credentials?: string }[];
let caches: Map<string, FakeCache>;
let handlers: Record<string, (e: unknown) => void>;
let quickTimers: boolean;

function start() {
  const storage = {
    open: async (name: string) => caches.get(name) ?? caches.set(name, new FakeCache()).get(name)!,
    keys: async () => [...caches.keys()],
    delete: async (name: string) => caches.delete(name),
  };
  const fetchFake = async (r: string | { url: string }, init?: { credentials?: string }) => {
    const url = new URL(typeof r === 'string' ? r : r.url, ORIGIN);
    fetched.push({ url: url.pathname + url.search, credentials: init?.credentials });
    if (!online) throw new TypeError('Failed to fetch');
    const make = site[url.pathname + url.search] ?? site[url.pathname];
    return make ? make() : basic('Not found', { status: 404 });
  };
  const self = {
    addEventListener: (type: string, fn: (e: unknown) => void) => (handlers[type] = fn),
    skipWaiting: () => {},
    clients: { claim: async () => {} },
    registration: { navigationPreload: { enable: async () => {} } },
    location: new URL(ORIGIN),
  };
  const timer = (fn: (v: unknown) => void, ms: number, v: unknown) => setTimeout(fn, quickTimers ? 0 : ms, v);
  vm.runInNewContext(code, { self, caches: storage, fetch: fetchFake, URL, Response, Headers, setTimeout: timer, console });
}

/** Sends one request through the worker: its answer (or null when it lets the browser handle it). */
async function request(url: string, opts: { navigate?: boolean; method?: string; headers?: Record<string, string>; settle?: boolean } = {}) {
  const waits: Promise<unknown>[] = [];
  // Set by the worker inside the call below (a cast, so TypeScript does not take it as always null).
  let answer = null as Promise<Response> | null;
  handlers.fetch({
    request: { url: new URL(url, ORIGIN).href, method: opts.method ?? 'GET', mode: opts.navigate ? 'navigate' : 'no-cors', cache: 'default', headers: new Headers(opts.headers) },
    preloadResponse: Promise.resolve(undefined),
    respondWith: (p: Promise<Response>) => (answer = p),
    waitUntil: (p: Promise<unknown>) => waits.push(p),
  });
  const res = answer ? await answer : null;
  // The worker's background saving, unless the test is about an answer that does not wait for it.
  if (opts.settle !== false) await Promise.all(waits);
  return res;
}
const page = (url: string, settle = true) => request(url, { navigate: true, settle });

async function lifecycle(type: 'install' | 'activate') {
  const waits: Promise<unknown>[] = [];
  handlers[type]({ waitUntil: (p: Promise<unknown>) => waits.push(p) });
  await Promise.all(waits);
}
const saved = (name: string) => [...(caches.get(name)?.entries.keys() ?? [])].map((u) => u.replace(ORIGIN, ''));

beforeEach(async () => {
  site = {
    '/offline': () => basic('<html><script src="/_next/static/chunks/offline-1.js"></script>You are offline</html>'),
    '/_next/static/chunks/offline-1.js': () => basic('js', { headers: { 'content-type': 'text/javascript' } }),
    '/merge-pdf': () => basic('<body>Merge PDF</body>'),
    '/admin': () => basic('<body data-tv-member="">Admin</body>'),
  };
  online = true;
  fetched = [];
  caches = new Map();
  handlers = {};
  quickTimers = false;
  start();
  await lifecycle('install');
  await lifecycle('activate');
});

describe('service worker', () => {
  it('saves the offline page and the files it needs when it installs', () => {
    expect(saved('tv-pages-v1')).toEqual(['/offline']);
    expect(saved('tv-static-v1')).toEqual(['/_next/static/chunks/offline-1.js']);
    expect(fetched.find((f) => f.url === '/offline')?.credentials).toBe('omit');
  });

  it('takes pages from the network, and the saved copy when offline', async () => {
    expect(await (await page('/merge-pdf'))!.text()).toBe('<body>Merge PDF</body>');
    expect(saved('tv-pages-v1')).toContain('/merge-pdf');
    site['/merge-pdf'] = () => basic('<body>Merge PDF, new</body>');
    expect(await (await page('/merge-pdf'))!.text()).toBe('<body>Merge PDF, new</body>');
    online = false;
    expect(await (await page('/merge-pdf'))!.text()).toBe('<body>Merge PDF, new</body>');
    // A page never saved: the offline page, at the address asked for.
    expect(await (await page('/split-pdf'))!.text()).toContain('You are offline');
  });

  it('uses the saved copy when the network is slow or the server is down', async () => {
    await page('/merge-pdf');
    site['/merge-pdf'] = () => basic('Bad gateway', { status: 502 });
    expect(await (await page('/merge-pdf'))!.text()).toBe('<body>Merge PDF</body>');
    quickTimers = true;
    site['/merge-pdf'] = () => new Promise<Response>(() => {}) as unknown as Response;
    const res = await Promise.race([page('/merge-pdf', false), new Promise((r) => setTimeout(r, 500, 'waited'))]);
    expect(res).not.toBe('waited');
    expect(await (res as Response).text()).toBe('<body>Merge PDF</body>');
  });

  it('saves a signed-in page only as a signed-out visitor sees it', async () => {
    site['/merge-pdf'] = () => basic('<body data-tv-member="">Merge PDF · Asha</body>');
    let anon = 0;
    const plain = site['/merge-pdf'];
    site['/merge-pdf'] = () => (fetched.at(-1)?.credentials === 'omit' ? (anon++, basic('<body>Merge PDF · Log in</body>')) : plain());
    expect(await (await page('/merge-pdf'))!.text()).toContain('Asha');
    expect(anon).toBe(1);
    online = false;
    expect(await (await page('/merge-pdf'))!.text()).toBe('<body>Merge PDF · Log in</body>');
    // Not fetched again for every page view: once a day is enough.
    online = true;
    await page('/merge-pdf');
    expect(anon).toBe(1);
  });

  it('goes by the <body> tag, not by page data that mentions the attribute', async () => {
    const html = '<body class="flex">Merge PDF<script>self.__next_f.push([1,"{\\"data-tv-member\\":\\"$undefined\\"}"])</script></body>';
    site['/merge-pdf'] = () => basic(html);
    await page('/merge-pdf');
    expect(fetched.filter((f) => f.credentials === 'omit' && f.url === '/merge-pdf')).toHaveLength(0);
    online = false;
    expect(await (await page('/merge-pdf'))!.text()).toBe(html);
  });

  it('never touches the API, admin, sign-in or account pages', async () => {
    site['/api/usage'] = () => basic('{}');
    expect(await request('/api/usage')).toBeNull();
    expect(await request('/api/usage', { method: 'POST' })).toBeNull();
    for (const p of ['/admin', '/admin/usage', '/login', '/signup', '/account']) await page(p);
    expect(saved('tv-pages-v1')).toEqual(['/offline']);
    online = false;
    expect(await (await page('/admin'))!.text()).toContain('You are offline');
  });

  it('does not save one page several times under different addresses', async () => {
    await page('/merge-pdf');
    await page('/merge-pdf?from=home');
    expect(saved('tv-pages-v1')).toEqual(['/offline', '/merge-pdf']);
    online = false;
    expect(await (await page('/merge-pdf?from=home'))!.text()).toBe('<body>Merge PDF</body>');
    // The PDF editor's frame is one file opened with settings in its address.
    online = true;
    site['/pdf-editor/app/index.html'] = () => basic('<body>Editor</body>');
    await page('/pdf-editor/app/index.html?embed=1&focus=sign');
    online = false;
    expect(await (await page('/pdf-editor/app/index.html?embed=1'))!.text()).toBe('<body>Editor</body>');
  });

  it('serves built files from the device once saved', async () => {
    site['/_next/static/chunks/a1.js'] = () => basic('one', { headers: { 'content-type': 'text/javascript' } });
    expect(await (await request('/_next/static/chunks/a1.js'))!.text()).toBe('one');
    site['/_next/static/chunks/a1.js'] = () => basic('two', { headers: { 'content-type': 'text/javascript' } });
    expect(await (await request('/_next/static/chunks/a1.js'))!.text()).toBe('one');
    expect(fetched.filter((f) => f.url === '/_next/static/chunks/a1.js')).toHaveLength(1);
    // Page data for in-app navigation is never saved.
    expect(await request('/merge-pdf?_rsc=abc', { headers: { RSC: '1' } })).toBeNull();
  });

  it('saves big files on first use and writes them again only when they change', async () => {
    const file = '/ocr/lang/eng.traineddata.gz';
    let tag = '"a"';
    site[file] = () => basic('model', { headers: { 'content-type': 'application/gzip', etag: tag } });
    await request(file);
    await request(file);
    const files = caches.get('tv-files-v1')!;
    expect(files.puts).toBe(1);
    tag = '"b"';
    await request(file);
    expect(files.puts).toBe(2);
    online = false;
    expect(await (await request(file))!.text()).toBe('model');
    // Files offered for download, and ranges of a file, go straight through.
    expect(await request('/downloads/sample.xlsx')).toBeNull();
    expect(await request(file, { headers: { range: 'bytes=0-10' } })).toBeNull();
  });

  it('throws away what older versions saved, and nothing else', async () => {
    caches.set('tv-pages-v0', new FakeCache());
    caches.set('someone-else', new FakeCache());
    await lifecycle('activate');
    expect([...caches.keys()].sort()).toEqual(['someone-else', 'tv-files-v1', 'tv-pages-v1', 'tv-static-v1'].filter((n) => caches.has(n)).sort());
    expect(caches.has('tv-pages-v0')).toBe(false);
    expect(caches.has('someone-else')).toBe(true);
  });
});
