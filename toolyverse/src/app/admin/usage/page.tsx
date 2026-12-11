import Link from 'next/link';
import { requireArea } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { TOOLS, toolBySlug, toolPath } from '@/lib/tools/registry';
import { daysBefore, usageByPage, usageDay } from '@/lib/usage/store';

const PERIODS = [7, 30, 90];
const pct = (uses: number, views: number) => (views ? `${Math.round((uses / views) * 100)}%` : '—');
const num = (n: number) => n.toLocaleString('en-IN');

export default async function AdminUsage({ searchParams }: PageProps<'/admin/usage'>) {
  await requireArea('overview');
  const sp = await searchParams;
  const days = PERIODS.includes(Number(sp.days)) ? Number(sp.days) : 30;
  const byTool = sp.by === 'tool';
  const today = usageDay();
  const since = daysBefore(today, days - 1);
  const counted = await usageByPage(await db(), since, today);

  // By tool, the pages made for one search count towards the tool they open.
  const rows = new Map<string, { slug: string; views: number; uses: number; pages: number }>();
  for (const c of counted) {
    const page = toolBySlug.get(c.slug);
    if (!page) continue;
    const slug = byTool ? (page.opens ?? page.slug) : page.slug;
    const r = rows.get(slug) ?? { slug, views: 0, uses: 0, pages: 0 };
    r.views += c.views;
    r.uses += c.uses;
    r.pages++;
    rows.set(slug, r);
  }
  const list = [...rows.values()].sort((a, b) => b.uses - a.uses || b.views - a.views || a.slug.localeCompare(b.slug));
  const views = list.reduce((n, r) => n + r.views, 0);
  const uses = list.reduce((n, r) => n + r.uses, 0);
  const unvisited = TOOLS.filter((t) => !counted.some((c) => c.slug === t.slug));
  const link = (p: Record<string, string | number>) => `/admin/usage?${new URLSearchParams({ days: String(days), ...(byTool ? { by: 'tool' } : {}), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) })}`;
  const stats: [string, string][] = [
    ['Visits to tool pages', num(views)],
    ['Visits that used the tool', num(uses)],
    ['Used on', pct(uses, views)],
    ['Pages visited', `${num(counted.filter((c) => toolBySlug.has(c.slug)).length)} / ${TOOLS.length}`],
  ];

  return (
    <div>
      <h1 className="display text-[2.4rem]">Tool usage</h1>
      <p className="mt-2 max-w-[70ch] text-ink-2">
        How often each tool page was opened, and how often the tool was used on it: a file saved or a result copied, counted once per visit. Days run in Indian time; the last {days} days run
        from {since} to {today}.
      </p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem]">
        <span className="flex gap-2">
          {PERIODS.map((p) => (
            <Link key={p} href={link({ days: p })} aria-current={p === days ? 'page' : undefined} className={`border px-2.5 py-1 ${p === days ? 'border-ink bg-ink text-paper' : 'border-rule'}`}>
              {p} days
            </Link>
          ))}
        </span>
        <span className="flex gap-2">
          <Link href={`/admin/usage?days=${days}`} aria-current={!byTool ? 'page' : undefined} className={`border px-2.5 py-1 ${!byTool ? 'border-ink bg-ink text-paper' : 'border-rule'}`}>
            By page
          </Link>
          <Link href={`/admin/usage?days=${days}&by=tool`} aria-current={byTool ? 'page' : undefined} className={`border px-2.5 py-1 ${byTool ? 'border-ink bg-ink text-paper' : 'border-rule'}`}>
            By tool
          </Link>
        </span>
      </div>

      <dl className="mt-5 grid grid-cols-2 border-l border-t border-ink sm:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="border-b border-r border-ink bg-card px-4 py-3">
            <dt className="label">{k}</dt>
            <dd className="display mt-1 text-[1.8rem] tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      {list.length ? (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-[0.93rem]">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="label py-2 pr-3 font-normal">{byTool ? 'Tool' : 'Page'}</th>
                <th className="label py-2 pr-3 text-right font-normal">Visits</th>
                <th className="label py-2 pr-3 text-right font-normal">Used</th>
                <th className="label py-2 pr-3 text-right font-normal">Used on</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const t = toolBySlug.get(r.slug)!;
                const runs = !byTool && t.opens ? toolBySlug.get(t.opens) : undefined;
                return (
                  <tr key={r.slug} className="border-b border-rule">
                    <td className="py-2 pr-3">
                      <Link href={toolPath(t)} className="font-medium underline-offset-2 hover:underline">
                        {t.name}
                      </Link>
                      <span className="ml-2 text-[0.8rem] text-ink-3">
                        /{t.slug}
                        {runs ? ` · opens ${runs.name}` : ''}
                        {byTool && r.pages > 1 ? ` · ${r.pages} pages` : ''}
                      </span>
                    </td>
                    <td className="pr-3 text-right font-mono tabular-nums">{num(r.views)}</td>
                    <td className="pr-3 text-right font-mono tabular-nums">{num(r.uses)}</td>
                    <td className="pr-3 text-right font-mono tabular-nums">{pct(r.uses, r.views)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-6 border border-rule bg-card p-4 text-ink-2">No visits to tool pages in these {days} days yet.</p>
      )}

      {unvisited.length > 0 && list.length > 0 && (
        <details className="mt-6 border border-rule px-3 py-2">
          <summary className="cursor-pointer font-medium">
            {unvisited.length} page{unvisited.length === 1 ? '' : 's'} with no visits in these {days} days
          </summary>
          <ul className="mt-2 columns-1 gap-6 text-[0.9rem] sm:columns-2">
            {unvisited.map((t) => (
              <li key={t.slug}>
                <Link href={toolPath(t)} className="underline-offset-2 hover:underline">
                  {t.name}
                </Link>{' '}
                <span className="text-ink-3">/{t.slug}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="mt-6 max-w-[70ch] text-[0.85rem] text-ink-3">
        Counted without cookies and without anything about who: only each page’s totals for the day are kept. Search engines and other robots are not counted, and a visit
        counts once however many files it saves.
      </p>
    </div>
  );
}
