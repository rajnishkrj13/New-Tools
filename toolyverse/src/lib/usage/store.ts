import { and, gte, lte, sql } from 'drizzle-orm';
import type { Db } from '@/lib/db';
import { toolUsage } from '@/lib/db/schema';

/**
 * Tool usage, counted without cookies and without anything about who: each tool page adds one to
 * its views for the day when it opens, and one to its uses the first time it saves a file or copies
 * a result. Only the day's totals per page are kept.
 */

export type UsageKind = 'view' | 'use';

/** A day as YYYY-MM-DD, in Indian time: the day a count goes to. */
export function usageDay(at = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
}

/** The day `n` days before `day`. */
export function daysBefore(day: string, n: number): string {
  const t = new Date(`${day}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() - n);
  return t.toISOString().slice(0, 10);
}

/** What a beacon says, if it names a page that exists and something that is counted; null otherwise. */
export function readBeacon(text: string, known: (slug: string) => boolean): { slug: string; kind: UsageKind } | null {
  if (text.length > 300) return null;
  try {
    const v = JSON.parse(text) as { slug?: unknown; kind?: unknown };
    if (typeof v?.slug === 'string' && known(v.slug) && (v.kind === 'view' || v.kind === 'use')) return { slug: v.slug, kind: v.kind };
  } catch {
    // Not JSON: not a beacon.
  }
  return null;
}

/** Search engines, page checkers and scripts open pages too; they are not visitors. */
export const isBot = (userAgent: string) =>
  !userAgent ||
  /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|monitor|inspectiontool|googleother|mediapartners|phantomjs|puppeteer|playwright|selenium|python|curl|wget|java\/|okhttp|go-http|node-fetch|undici|axios|scrapy/i.test(
    userAgent,
  );

/**
 * Allows at most `max` beacons a minute from one address, so that nobody can inflate the counts
 * by sending thousands. Addresses are held in memory for that minute only, never stored.
 */
export function makeLimiter(windowMs = 60_000) {
  const seen = new Map<string, { n: number; until: number }>();
  return (who: string, max: number, now = Date.now()) => {
    if (seen.size > 5000) for (const [k, v] of seen) if (v.until <= now) seen.delete(k);
    const s = seen.get(who);
    if (!s || s.until <= now) {
      seen.set(who, { n: 1, until: now + windowMs });
      return true;
    }
    s.n++;
    return s.n <= max;
  };
}

/** Adds one view or one use to a page's count for the day. */
export async function recordUsage(d: Db, slug: string, kind: UsageKind, day = usageDay()) {
  const views = kind === 'view' ? 1 : 0;
  const uses = kind === 'use' ? 1 : 0;
  await d
    .insert(toolUsage)
    .values({ day, slug, views, uses })
    .onConflictDoUpdate({ target: [toolUsage.day, toolUsage.slug], set: { views: sql`${toolUsage.views} + ${views}`, uses: sql`${toolUsage.uses} + ${uses}` } });
}

const totals = { views: sql<number>`coalesce(sum(${toolUsage.views}), 0)::int`, uses: sql<number>`coalesce(sum(${toolUsage.uses}), 0)::int` };

/** Views and uses per page, from `since` to `until` (both days included). */
export function usageByPage(d: Db, since: string, until = usageDay()) {
  return d
    .select({ slug: toolUsage.slug, ...totals })
    .from(toolUsage)
    .where(and(gte(toolUsage.day, since), lte(toolUsage.day, until)))
    .groupBy(toolUsage.slug);
}

/** Views and uses of all pages together, per day, from `since` to `until`. */
export function usageByDay(d: Db, since: string, until = usageDay()) {
  return d
    .select({ day: toolUsage.day, ...totals })
    .from(toolUsage)
    .where(and(gte(toolUsage.day, since), lte(toolUsage.day, until)))
    .groupBy(toolUsage.day)
    .orderBy(toolUsage.day);
}
