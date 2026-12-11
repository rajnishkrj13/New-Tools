/**
 * Searching the official HSN (goods) and SAC (services) list, as built by scripts/build-hsn.mjs
 * into public/data/hsn-sac.json. Descriptions are kept as the list writes them; "~" separates the
 * levels some of them repeat (chapter~heading~item).
 */

export interface HsnData {
  /** The date the GST portal last changed the list (YYYY-MM-DD). */
  asOf?: string;
  goods: [code: string, text: string][];
  services: [code: string, text: string][];
}

export type HsnKind = 'goods' | 'services';

export interface HsnEntry {
  code: string;
  kind: HsnKind;
  /** The entry's own words: the last level of its description. */
  own: string;
  /** The whole description as the list writes it. */
  text: string;
}

interface Indexed extends HsnEntry {
  ownWords: string[];
  allWords: string[];
  /** How many words that say something the entry's own description has (at least 1). */
  ownCount: number;
}

export interface HsnIndex {
  entries: Indexed[];
  byCode: Map<string, Indexed>;
  /** Codes with other codes under them, as kind:code. */
  withUnder: Set<string>;
}

export interface HsnResult {
  entry: HsnEntry;
  /** Chapter, heading and sub-heading above it, broadest first. */
  parents: HsnEntry[];
  /** Whether the list has codes under this one. */
  under: boolean;
}

export interface HsnSearch {
  results: HsnResult[];
  total: number;
  /** The code shown, when it is not what was typed: 0402 for 402, or the nearest code above one the list does not have. */
  searched?: string;
  /** Another reading of a code typed without its leading zero: 0401 for 401. */
  alsoTry?: string;
  /** No entry has all the words: these have some of them. */
  partial?: boolean;
}

/** Words that tell nothing about the item. */
const STOP = new Set(['a', 'an', 'and', 'the', 'of', 'for', 'in', 'on', 'or', 'to', 'with', 'by', 'other', 'than', 'hsn', 'sac', 'code', 'gst', 'rate', 'number']);

/** One form for singular and plural: batteries → battery, boxes → box, tiles → tile. */
function singular(w: string): string {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && /(ches|shes|sses|xes|zes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}

const rawWords = (s: string) => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const words = (s: string) => rawWords(s).map(singular);

export function makeIndex(data: HsnData): HsnIndex {
  const entries: Indexed[] = [];
  const none = '(no description in the official list)';
  for (const [kind, list] of [['goods', data.goods], ['services', data.services]] as const)
    for (const [code, text] of list) {
      const own = text.split('~').at(-1) || text;
      const ownWords = words(own);
      entries.push({
        code,
        kind,
        own: own || none,
        text: text || none,
        ownWords,
        allWords: words(text),
        ownCount: Math.max(1, ownWords.filter((w) => !STOP.has(w)).length),
      });
    }
  const withUnder = new Set<string>();
  for (const e of entries) for (let n = 2; n < e.code.length; n += 2) withUnder.add(`${e.kind}:${e.code.slice(0, n)}`);
  return { entries, byCode: new Map(entries.map((e) => [`${e.kind}:${e.code}`, e])), withUnder };
}

/**
 * Everyday names for things the list words differently. Each maps to the list's own words, so
 * the results still come from the official descriptions.
 */
const SAME_AS: Record<string, string[]> = {
  laptop: ['portable automatic data processing'],
  computer: ['automatic data processing machines'],
  mobile: ['smartphones', 'telephones for cellular'],
  phone: ['smartphones', 'telephone sets'],
  cellphone: ['smartphones'],
  tv: ['television'],
  ac: ['air conditioning machines'],
  fridge: ['refrigerators'],
  cctv: ['television cameras'],
  led: ['light emitting diode'],
  bulb: ['lamps'],
  solar: ['photovoltaic'],
  paneer: ['fresh cheese'],
  medicine: ['medicaments'],
  shoe: ['footwear'],
  chappal: ['footwear'],
  sandal: ['footwear'],
  car: ['motor cars'],
  bike: ['motorcycles'],
  scooter: ['motorcycles'],
  cycle: ['bicycles'],
  battery: ['accumulators', 'batteries'],
  tyre: ['pneumatic tyres'],
  atta: ['wheat or meslin flour'],
  maida: ['wheat or meslin flour'],
  dal: ['leguminous vegetables'],
  pulse: ['leguminous vegetables'],
  rent: ['rental'],
  renting: ['rental'],
  ca: ['accounting'],
  chartered: ['accounting'],
  accountant: ['accounting'],
  advocate: ['legal'],
  lawyer: ['legal'],
};

/**
 * How well one form matches a list of words: 3 the same word, 2 the start of a longer one, and a
 * little more among the first three words, which name what the entry is ("AIR CONDITIONING
 * MACHINES" rather than "heat pumps other than air conditioning machines").
 */
function wordScore(list: string[], forms: string[]): number {
  let best = 0;
  for (let i = 0; i < list.length; i++) {
    const early = i < 3 ? 0.3 : 0;
    for (const f of forms) {
      if (list[i] === f) return 3 + early;
      if (f.length >= 3 && list[i].startsWith(f)) best = Math.max(best, 2 + early);
    }
  }
  return best;
}

function phraseScore(list: string[], phrase: string): number {
  const parts = words(phrase).filter((p) => !STOP.has(p));
  let total = 0;
  for (const p of parts) {
    const s = wordScore(list, [p]);
    if (!s) return 0;
    total += s;
  }
  return total / parts.length;
}

interface Token {
  forms: string[];
  phrases: string[];
}

function token(raw: string): Token {
  const one = singular(raw);
  const forms = [one];
  if (raw.length > 5 && raw.endsWith('ing')) forms.push(raw.slice(0, -3));
  return { forms, phrases: SAME_AS[raw] ?? SAME_AS[one] ?? [] };
}

/**
 * Where a query word matches: about 3 in the entry's own words (a little more for an everyday
 * name, since that is what the word usually means), 1 only in the words of its parents, 0 nowhere.
 */
function matchScore(e: Indexed, t: Token): number {
  let own = wordScore(e.ownWords, t.forms);
  // An entry that names the thing again and again is about it: "PORTLAND CEMENT, ALUMINOUS CEMENT, SLAG CEMENT".
  if (own) {
    const times = e.ownWords.filter((w) => t.forms.some((f) => w === f || (f.length >= 3 && w.startsWith(f)))).length;
    own += Math.min(0.3, 0.1 * (times - 1));
  }
  for (const p of t.phrases) {
    const s = phraseScore(e.ownWords, p);
    if (s) own = Math.max(own, s + 0.25);
  }
  if (own) return own;
  return wordScore(e.allWords, t.forms) || t.phrases.some((p) => phraseScore(e.allWords, p)) ? 1 : 0;
}

export function parentsOf(index: HsnIndex, e: HsnEntry): HsnEntry[] {
  const out: HsnEntry[] = [];
  for (let n = 2; n < e.code.length; n += 2) {
    const p = index.byCode.get(`${e.kind}:${e.code.slice(0, n)}`);
    if (p) out.push(p);
  }
  return out;
}

export interface SearchOptions {
  kind?: HsnKind | 'all';
  limit?: number;
}

const byCode = (a: Indexed, b: Indexed) => (a.code < b.code ? -1 : a.code > b.code ? 1 : a.kind < b.kind ? -1 : 1);

function searchCode(pool: Indexed[], digits: string): Pick<HsnSearch, 'searched' | 'alsoTry'> & { found: Indexed[] } {
  const under = (code: string) => pool.filter((e) => e.code.startsWith(code)).sort(byCode);
  const exact = (code: string) => pool.filter((e) => e.code === code);
  // Codes of chapters 1 to 9 start with 0, which spreadsheets drop: 402 is 0402.
  const padded = digits.length % 2 ? '0' + digits : null;
  let found = digits.length >= 2 ? under(digits) : [];
  if (found.length) return { found, alsoTry: padded && exact(padded).length ? padded : undefined };
  const code = padded ?? digits;
  found = under(code);
  // A longer code than the list has (an invoice may show 8 digits where the list stops at 6): the nearest code above it.
  for (let n = code.length - 2; !found.length && n >= 2; n -= 2) found = exact(code.slice(0, n));
  return { found, searched: found.length && found[0].code !== digits ? found[0].code : undefined };
}

/**
 * Finds codes by number (a code or the start of one: 8471, 9954, 402) or by words (laptop,
 * legal services). Returns the matches, best first, and how many there were in all.
 */
export function searchHsn(index: HsnIndex, query: string, { kind = 'all', limit = 50 }: SearchOptions = {}): HsnSearch {
  const pool = kind === 'all' ? index.entries : index.entries.filter((e) => e.kind === kind);
  const take = (found: Indexed[]) => found.slice(0, limit).map((e) => ({ entry: e, parents: parentsOf(index, e), under: index.withUnder.has(`${e.kind}:${e.code}`) }));

  const digits = query.replace(/[\s.-]/g, '');
  if (/^\d{1,12}$/.test(digits)) {
    const { found, ...rest } = searchCode(pool, digits);
    return { results: take(found), total: found.length, ...rest };
  }

  const tokens = rawWords(query)
    .filter((w) => !STOP.has(w) && !STOP.has(singular(w)))
    .map(token);
  if (!tokens.length) return { results: [], total: 0 };
  const rank = (needAll: boolean) => {
    const scored: { e: Indexed; score: number; hits: number }[] = [];
    for (const e of pool) {
      let score = 0;
      let hits = 0;
      for (const t of tokens) {
        const s = matchScore(e, t);
        if (!s && needAll) {
          hits = 0;
          break;
        }
        if (s) hits++;
        score += s;
      }
      if (!hits) continue;
      // Of equal matches, the entry that is mostly about these words ("Portland cement" before a
      // long list that mentions cement), and a 4-digit heading before the items under it.
      score += (0.5 * hits) / Math.max(tokens.length, e.ownCount) + (e.code.length === 4 ? 0.3 : 0);
      scored.push({ e, score, hits });
    }
    return scored.sort((a, b) => b.hits - a.hits || b.score - a.score || a.e.code.length - b.e.code.length || byCode(a.e, b.e)).map((s) => s.e);
  };
  let found = rank(true);
  let partial = false;
  if (!found.length && tokens.length > 1) {
    found = rank(false);
    partial = found.length > 0;
  }
  return { results: take(found), total: found.length, ...(partial ? { partial } : {}) };
}

/** What a code of this length is called. */
export function levelOf(e: Pick<HsnEntry, 'code' | 'kind'>): string {
  if (e.kind === 'services') return e.code.length === 2 ? 'All services' : e.code.length === 4 ? 'Service heading' : 'Service code (SAC)';
  return ({ 2: 'Chapter', 4: 'Heading (4 digits)', 6: 'Sub-heading (6 digits)', 8: 'Tariff item (8 digits)' } as Record<number, string>)[e.code.length] ?? 'Code';
}
