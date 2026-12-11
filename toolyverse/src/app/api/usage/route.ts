import { db } from '@/lib/db';
import { toolBySlug } from '@/lib/tools/registry';
import { isBot, makeLimiter, readBeacon, recordUsage } from '@/lib/usage/store';

const allow = makeLimiter();

/** Beacons one address may send in a minute, and all addresses together (per server). */
const PER_ADDRESS = 60;
const IN_ALL = 3000;

/**
 * Counts a visit to a tool page, or a use of its tool (see src/lib/usage/store.ts). Nothing is kept
 * but the day's totals per page: no cookie is read or set, and the address is only used, in memory,
 * to turn away floods.
 */
export async function POST(req: Request) {
  const done = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  if (isBot(req.headers.get('user-agent') ?? '')) return done();
  const beacon = readBeacon(await req.text(), (slug) => toolBySlug.has(slug));
  if (!beacon) return new Response(null, { status: 400 });
  const who = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
  // Behind a proxy that does not pass the address on, only the overall limit applies.
  if ((who && !allow(who, PER_ADDRESS)) || !allow('*', IN_ALL)) return new Response(null, { status: 429 });
  try {
    await recordUsage(await db(), beacon.slug, beacon.kind);
  } catch (e) {
    // Counting must never get in the way of the site.
    console.warn('[usage] Not counted:', (e as Error).message);
  }
  return done();
}
