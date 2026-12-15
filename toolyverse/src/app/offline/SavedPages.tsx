'use client';

import { useEffect, useState } from 'react';

/** Pages public/sw.js keeps (its caches are named tv-pages-<version>). */
async function savedPaths(): Promise<Set<string>> {
  if (!('caches' in window)) return new Set();
  const names = (await caches.keys()).filter((n) => n.startsWith('tv-pages-'));
  const keys = (await Promise.all(names.map(async (n) => (await caches.open(n)).keys()))).flat();
  return new Set(keys.map((r) => new URL(r.url).pathname));
}

/** The pages saved on this device, which open without internet. */
export function SavedPages({ pages }: { pages: [path: string, name: string][] }) {
  const [saved, setSaved] = useState<[string, string][] | null>(null);
  useEffect(() => {
    savedPaths()
      .then((paths) => setSaved(pages.filter(([p]) => paths.has(p))))
      .catch(() => setSaved([]));
  }, [pages]);

  if (!saved) return null;
  if (!saved.length) return <p>No pages are saved on this device yet. Pages you open while online are kept, and a tool you have used once works offline next time.</p>;
  return (
    <>
      <h2>Saved on this device</h2>
      <p>
        These pages open without internet. A tool you have used once on this device works offline too, files and all: some tools fetch their engine the first time
        they are used, and from then on it is kept here.
      </p>
      <ul>
        {saved.map(([path, name]) => (
          <li key={path}>
            {/* A plain link: the service worker answers it from the saved copy. */}
            <a href={path} className="inline-block py-2.5 lg:py-0">{name}</a>
          </li>
        ))}
      </ul>
    </>
  );
}
