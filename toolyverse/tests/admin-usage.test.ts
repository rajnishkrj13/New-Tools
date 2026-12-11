import path from 'path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as schema from '../src/lib/db/schema';
import type { Db } from '../src/lib/db';
import { toolBySlug } from '../src/lib/tools/registry';
import { daysBefore, recordUsage, usageDay } from '../src/lib/usage/store';

/** The admin page "Tool usage", rendered with a real (in-memory) database behind it. */

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/lib/db', () => ({ db: async () => state.db }));
vi.mock('@/lib/auth/session', () => ({ requireArea: async () => ({ viewer: { id: 'a', role: 'superadmin', name: 'Admin' }, perms: {} }) }));

// A landing page that opens another tool, to see pages counted towards their tool.
const landing = [...toolBySlug.values()].find((t) => t.opens === 'pdf-editor')!;

beforeAll(async () => {
  const d = drizzle({ client: new PGlite(), schema });
  await migrate(d, { migrationsFolder: path.join(__dirname, '..', 'drizzle') });
  state.db = d;
  const today = usageDay();
  const db = d as unknown as Db;
  for (let i = 0; i < 5; i++) await recordUsage(db, 'merge-pdf', 'view', today);
  for (let i = 0; i < 2; i++) await recordUsage(db, 'merge-pdf', 'use', today);
  for (let i = 0; i < 3; i++) await recordUsage(db, 'pdf-editor', 'view', daysBefore(today, 2));
  await recordUsage(db, 'pdf-editor', 'use', daysBefore(today, 2));
  for (let i = 0; i < 4; i++) await recordUsage(db, landing.slug, 'view', today);
  await recordUsage(db, landing.slug, 'use', today);
  // Older than 30 days, and a page that no longer exists: neither is shown.
  await recordUsage(db, 'split-pdf', 'view', daysBefore(today, 40));
  await recordUsage(db, 'retired-tool', 'view', today);
}, 60000);

async function render(params: Record<string, string>) {
  const { default: AdminUsage } = await import('../src/app/admin/usage/page');
  const page = await AdminUsage({ searchParams: Promise.resolve(params), params: Promise.resolve({}) } as never);
  const html = renderToStaticMarkup(page);
  const rows = [...html.matchAll(/<tr class="border-b border-rule">([\s\S]*?)<\/tr>/g)].map((m) =>
    [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1].replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").trim()),
  );
  const stats = Object.fromEntries([...html.matchAll(/<dt class="label">([^<]+)<\/dt><dd[^>]*>([^<]+)<\/dd>/g)].map((m) => [m[1], m[2]]));
  return { html, rows, stats };
}

describe('admin: tool usage', () => {
  it('lists each page with its visits and uses, most used first', async () => {
    const { rows, stats } = await render({});
    expect(rows.map((r) => r.slice(1))).toEqual([
      ['5', '2', '40%'],
      ['4', '1', '25%'],
      ['3', '1', '33%'],
    ]);
    expect(rows[0][0]).toContain('/merge-pdf');
    expect(rows[1][0]).toContain(`/${landing.slug} · opens PDF Editor`);
    expect(stats).toMatchObject({ 'Visits to tool pages': '12', 'Visits that used the tool': '4', 'Used on': '33%' });
    expect(stats['Pages visited']).toMatch(/^3 \/ \d+$/);
  });

  it('adds landing pages to the tool they open', async () => {
    const { rows } = await render({ by: 'tool' });
    // Equal uses: more visits first.
    expect(rows.map((r) => r.slice(1))).toEqual([
      ['7', '2', '29%'],
      ['5', '2', '40%'],
    ]);
    expect(rows[0][0]).toContain('/pdf-editor · 2 pages');
  });

  it('shows the chosen period only', async () => {
    const week = await render({ days: '7' });
    expect(week.rows).toHaveLength(3);
    const day = await render({ days: '1' });
    // Not one of the offered periods: 30 days.
    expect(day.html).toContain('the last 30 days');
    const unvisited = week.html.match(/(\d+) pages with no visits in these 7 days/);
    expect(Number(unvisited?.[1])).toBe(toolBySlug.size - 3);
  });
});
