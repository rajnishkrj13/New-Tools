import path from 'path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import * as schema from '../src/lib/db/schema';
import type { Db } from '../src/lib/db';
import { daysBefore, isBot, makeLimiter, readBeacon, recordUsage, usageByDay, usageByPage, usageDay } from '../src/lib/usage/store';

/** Tool usage for the admin panel: daily totals per page, and nothing else. */

describe('counting tool use', () => {
  let d: Db;
  beforeAll(async () => {
    // The real migrations, on the same Postgres engine the site uses in development.
    const db = drizzle({ client: new PGlite(), schema });
    await migrate(db, { migrationsFolder: path.join(__dirname, '..', 'drizzle') });
    d = db as unknown as Db;
  }, 60000);

  it('adds up visits and uses per page and per day', async () => {
    for (const [slug, kind, day] of [
      ['merge-pdf', 'view', '2026-12-09'],
      ['merge-pdf', 'view', '2026-12-09'],
      ['merge-pdf', 'use', '2026-12-09'],
      ['merge-pdf', 'view', '2026-12-10'],
      ['split-pdf', 'view', '2026-12-10'],
      ['split-pdf', 'view', '2026-12-01'],
    ] as const)
      await recordUsage(d, slug, kind, day);
    const pages = await usageByPage(d, '2026-12-04', '2026-12-10');
    expect(pages.sort((a, b) => a.slug.localeCompare(b.slug))).toEqual([
      { slug: 'merge-pdf', views: 3, uses: 1 },
      { slug: 'split-pdf', views: 1, uses: 0 },
    ]);
    expect(await usageByDay(d, '2026-12-09', '2026-12-10')).toEqual([
      { day: '2026-12-09', views: 2, uses: 1 },
      { day: '2026-12-10', views: 2, uses: 0 },
    ]);
    expect(await usageByPage(d, '2026-11-01', '2026-11-30')).toEqual([]);
    // One row per page and day, holding only the counts.
    const rows = await d.select().from(schema.toolUsage);
    expect(rows).toHaveLength(4);
    expect(Object.keys(rows[0]).sort()).toEqual(['day', 'slug', 'uses', 'views']);
  });
});

describe('what is counted', () => {
  it('counts days in Indian time', () => {
    expect(usageDay(new Date('2026-12-09T18:00:00Z'))).toBe('2026-12-09');
    expect(usageDay(new Date('2026-12-09T19:00:00Z'))).toBe('2026-12-10');
    expect(daysBefore('2026-03-01', 1)).toBe('2026-02-28');
    expect(daysBefore('2026-12-10', 29)).toBe('2026-11-11');
  });

  it('takes only a known page and a visit or a use', () => {
    const known = (s: string) => s === 'merge-pdf';
    expect(readBeacon('{"slug":"merge-pdf","kind":"view"}', known)).toEqual({ slug: 'merge-pdf', kind: 'view' });
    expect(readBeacon('{"slug":"merge-pdf","kind":"use","who":"x"}', known)).toEqual({ slug: 'merge-pdf', kind: 'use' });
    expect(readBeacon('{"slug":"nope","kind":"view"}', known)).toBeNull();
    expect(readBeacon('{"slug":"merge-pdf","kind":"click"}', known)).toBeNull();
    expect(readBeacon('merge-pdf', known)).toBeNull();
    expect(readBeacon(`{"slug":"merge-pdf","kind":"view","x":"${'a'.repeat(400)}"}`, known)).toBeNull();
  });

  it('leaves robots out', () => {
    expect(isBot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true);
    expect(isBot('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0 Safari/537.36')).toBe(true);
    expect(isBot('')).toBe(true);
    expect(isBot('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36')).toBe(false);
  });

  it('turns away a flood from one address for a minute', () => {
    const allow = makeLimiter(60_000);
    expect([1, 2, 3].map(() => allow('a', 3, 1000))).toEqual([true, true, true]);
    expect(allow('a', 3, 2000)).toBe(false);
    expect(allow('b', 3, 2000)).toBe(true);
    expect(allow('a', 3, 61_001)).toBe(true);
  });
});
