/**
 * Levels and the texts typed at each. The texts live in ./data and are loaded only for the language
 * being practised (a dynamic import, so the page itself stays small).
 */

export type Lang = 'en' | 'hi';
export type LevelId = 'beginner' | 'basic' | 'intermediate' | 'advanced' | 'expert' | 'professional';

export interface Level {
  id: LevelId;
  name: string;
  /** What is typed at this level. */
  what: Record<Lang, string>;
  /** Net WPM and accuracy needed to pass. Hindi targets are about 70% of English, as in government typing tests (25 vs 35 WPM). */
  wpm: Record<Lang, number>;
  accuracy: number;
}

export const LEVELS: Level[] = [
  { id: 'beginner', name: 'Beginner', what: { en: 'Short common words, no capitals or punctuation', hi: 'छोटे, आम शब्द' }, wpm: { en: 15, hi: 10 }, accuracy: 90 },
  { id: 'basic', name: 'Basic', what: { en: 'Common words of every length', hi: 'हर लंबाई के आम शब्द' }, wpm: { en: 25, hi: 17 }, accuracy: 92 },
  { id: 'intermediate', name: 'Intermediate', what: { en: 'Everyday sentences with capitals and full stops', hi: 'रोज़ के छोटे वाक्य, पूर्ण विराम के साथ' }, wpm: { en: 32, hi: 22 }, accuracy: 94 },
  { id: 'advanced', name: 'Advanced', what: { en: 'Office and business sentences with commas and numbers', hi: 'कार्यालय और पत्र के वाक्य' }, wpm: { en: 40, hi: 28 }, accuracy: 95 },
  { id: 'expert', name: 'Expert', what: { en: 'Full paragraphs on everyday topics', hi: 'पूरे अनुच्छेद' }, wpm: { en: 50, hi: 35 }, accuracy: 96 },
  { id: 'professional', name: 'Professional', what: { en: 'Long accounting and office passages', hi: 'लंबे कार्यालयी अनुच्छेद' }, wpm: { en: 60, hi: 42 }, accuracy: 97 },
];

export const levelById = (id: string) => LEVELS.find((l) => l.id === id);

export interface Drill {
  id: string;
  name: string;
  what: string;
  words: string[];
}

export interface Texts {
  lang: Lang;
  easy: string[];
  common: string[];
  /** English: words people often misspell. */
  tricky: string[];
  keywords: Record<string, string[]>;
  daily: string[];
  formal: string[];
  paragraphs: string[];
  professional: string[];
  drills: Drill[];
}

const words = (s: string) => s.split(/\s+/).filter(Boolean);

/** The texts for one language, loaded on first use. */
export async function loadTexts(lang: Lang): Promise<Texts> {
  if (lang === 'en') {
    const d = await import('./data/en');
    return { lang, easy: words(d.EASY), common: words(d.COMMON), tricky: words(d.MISSPELLED), keywords: d.KEYWORDS, daily: d.DAILY, formal: [...d.EMAIL, ...d.BUSINESS], paragraphs: d.PARAGRAPHS, professional: d.PROFESSIONAL, drills: d.DRILLS };
  }
  const d = await import('./data/hi');
  return { lang, easy: words(d.EASY), common: words(d.COMMON), tricky: [], keywords: d.KEYWORDS, daily: d.DAILY, formal: d.FORMAL, paragraphs: d.PARAGRAPHS, professional: d.PROFESSIONAL, drills: d.DRILLS };
}

/** A shuffled copy (Fisher–Yates). */
export function shuffle<T>(a: T[], rnd = Math.random): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Items drawn in shuffled rounds until there are at least `n` words. */
function fill(pool: string[], n: number, rnd: () => number): string {
  const out: string[] = [];
  let count = 0;
  while (count < n && pool.length) {
    for (const item of shuffle(pool, rnd)) {
      out.push(item);
      count += words(item).length;
      if (count >= n) break;
    }
  }
  return out.join(' ');
}

/** The text for a level. `minWords` makes it long enough for a timed test. */
export function levelText(t: Texts, level: LevelId, minWords = 0, rnd = Math.random): string {
  switch (level) {
    case 'beginner':
      return fill(t.easy, Math.max(minWords, 25), rnd);
    case 'basic':
      return fill([...t.common, ...t.easy.filter((w) => w.length > 2), ...t.tricky], Math.max(minWords, 35), rnd);
    case 'intermediate':
      return fill(t.daily, Math.max(minWords, 40), rnd);
    case 'advanced':
      return fill([...t.formal, ...t.daily.slice(0, 6)], Math.max(minWords, 45), rnd);
    case 'expert':
      return fill(t.paragraphs, Math.max(minWords, 60), rnd);
    case 'professional':
      return fill(t.professional, Math.max(minWords, 80), rnd);
  }
}

/** Enough text for a timed test: 160 words a minute, more than even very fast typists reach. */
export const testText = (t: Texts, level: LevelId, minutes: number, rnd = Math.random) => levelText(t, level, Math.ceil(minutes * 160), rnd);

export type KeywordMode = 'shuffle' | 'repeat' | 'combine';

/**
 * A keyword exercise: each keyword `times` times in shuffled order, each repeated `times` in a row,
 * or random pairs and triples of the keywords.
 */
export function keywordText(list: string[], mode: KeywordMode, times: number, rnd = Math.random): string {
  const kw = [...new Set(list.map((w) => w.trim()).filter(Boolean))];
  if (!kw.length) return '';
  const n = Math.max(1, Math.min(10, Math.round(times)));
  if (mode === 'repeat') return shuffle(kw, rnd).flatMap((w) => Array(n).fill(w)).join(' ');
  if (mode === 'combine') {
    const groups: string[] = [];
    for (let i = 0; i < kw.length * n; i++) {
      const size = kw.length < 3 ? kw.length : 2 + Math.floor(rnd() * 2);
      groups.push(shuffle(kw, rnd).slice(0, size).join(' '));
    }
    return groups.join(' ');
  }
  return shuffle(kw.flatMap((w) => Array(n).fill(w)), rnd).join(' ');
}

/** Keywords typed by the user: separated by spaces, commas or new lines. */
export const parseKeywords = (s: string) => [...new Set(s.split(/[\s,;]+/).map((w) => w.trim()).filter(Boolean))].slice(0, 200);

/** A drill: its words in shuffled rounds, about 40 words. */
export const drillText = (words: string[], minWords = 40, rnd = Math.random) => fill(words, minWords, rnd);

/**
 * Practice on the letters typed wrong most often: from all the word lists, each letter gets an
 * equal share of the words that contain it (those with it most often first), so a letter found in
 * fewer words is not crowded out. Shuffled rounds of about 40 words.
 */
export function weakText(t: Texts, letters: string[], minWords = 40, rnd = Math.random): string {
  if (!letters.length) return '';
  const pool = [...new Set([...t.drills.flatMap((d) => d.words), ...t.easy, ...t.common, ...t.tricky, ...Object.values(t.keywords).flat()])];
  const times = (w: string, l: string) => w.split(l).length - 1;
  const share = Math.max(6, Math.ceil(60 / letters.length));
  const hits = [...new Set(letters.flatMap((l) => pool.filter((w) => times(w, l) > 0).sort((a, b) => times(b, l) - times(a, l)).slice(0, share)))];
  return hits.length ? fill(hits, minWords, rnd) : '';
}
