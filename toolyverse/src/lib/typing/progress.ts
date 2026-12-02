/**
 * Typing progress, kept only in this browser (localStorage). Written once when a session ends,
 * never while typing; nothing is sent to a server. The summary functions are pure, for testing.
 */
import type { Lang, Level, LevelId } from './content';
import type { Stats, Tally } from './engine';

export interface Session {
  /** When it ended (ms since 1970). */
  at: number;
  lang: Lang;
  mode: 'test' | 'level' | 'keywords' | 'drill';
  level?: LevelId;
  seconds: number;
  grossWpm: number;
  netWpm: number;
  cpm: number;
  accuracy: number;
  errors: number;
  words: number;
}

export interface LevelRecord {
  passed: boolean;
  bestWpm: number;
  bestAccuracy: number;
}

export interface Progress {
  v: 1;
  sessions: Session[];
  levels: Record<Lang, Partial<Record<LevelId, LevelRecord>>>;
  /** Per keyword ("en:invoice"): times typed and times typed wrong. */
  keywords: Record<string, { tries: number; wrong: number }>;
  /** Per character ("en:q", "hi:ि"): times reached and times typed wrong. Added later, so it may be missing from old saves. */
  chars: Record<string, { tries: number; wrong: number }>;
}

const KEY = 'toolyverse:typing:v1';
const KEEP = 300;

export const emptyProgress = (): Progress => ({ v: 1, sessions: [], levels: { en: {}, hi: {} }, keywords: {}, chars: {} });

const isObject = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x);

export function loadProgress(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null') as Progress | null;
    if (p && p.v === 1 && Array.isArray(p.sessions))
      return { ...emptyProgress(), ...p, levels: { en: p.levels?.en ?? {}, hi: p.levels?.hi ?? {} }, keywords: isObject(p.keywords) ? p.keywords : {}, chars: isObject(p.chars) ? p.chars : {} };
  } catch {
    // Storage blocked or damaged: start afresh.
  }
  return emptyProgress();
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Private browsing or storage full: progress is simply not kept.
  }
}

export function clearProgress() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing kept anyway */
  }
}

// ---- A live store for React (useSyncExternalStore) ------------------------------------------------

const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Progress } | null = null;
/** Used when the browser will not store anything (private mode): progress lasts until the page closes. */
let memory: Progress | null = null;
const SERVER = emptyProgress();

/** The saved progress; the same object until it changes, as useSyncExternalStore needs. */
export function progressSnapshot(): Progress {
  if (memory) return memory;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return (memory = emptyProgress());
  }
  if (!cache || cache.raw !== raw) cache = { raw, value: raw ? loadProgress() : emptyProgress() };
  return cache.value;
}

/** What the server renders: nothing practised yet. */
export const serverProgress = () => SERVER;

export function subscribeProgress(fn: () => void) {
  listeners.add(fn);
  // Another tab of the site saved a session.
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

export function updateProgress(change: (p: Progress) => Progress) {
  const next = change(progressSnapshot());
  if (memory) memory = next;
  else {
    saveProgress(next);
    try {
      if (localStorage.getItem(KEY) === null) memory = next;
    } catch {
      memory = next;
    }
  }
  listeners.forEach((l) => l());
}

export function resetProgress() {
  clearProgress();
  memory = memory ? emptyProgress() : null;
  cache = null;
  listeners.forEach((l) => l());
}

export const sessionOf = (lang: Lang, mode: Session['mode'], s: Stats, level?: LevelId, at = Date.now()): Session => ({
  at,
  lang,
  mode,
  ...(level ? { level } : {}),
  seconds: Math.round(s.seconds),
  grossWpm: Math.round(s.grossWpm * 10) / 10,
  netWpm: Math.round(s.netWpm * 10) / 10,
  cpm: Math.round(s.cpm),
  accuracy: Math.round(s.accuracy * 10) / 10,
  errors: s.errors,
  words: s.words,
});

export const addSession = (p: Progress, s: Session): Progress => ({ ...p, sessions: [...p.sessions, s].slice(-KEEP) });

/** Whether a run passes the level: net WPM and accuracy at or above its targets. */
export const passes = (level: Level, lang: Lang, s: Pick<Stats, 'netWpm' | 'accuracy'>) => s.netWpm >= level.wpm[lang] && s.accuracy >= level.accuracy;

export function recordLevel(p: Progress, lang: Lang, level: Level, s: Pick<Stats, 'netWpm' | 'accuracy'>): Progress {
  const old = p.levels[lang][level.id];
  const rec: LevelRecord = {
    passed: !!old?.passed || passes(level, lang, s),
    bestWpm: Math.max(old?.bestWpm ?? 0, Math.round(s.netWpm * 10) / 10),
    bestAccuracy: Math.max(old?.bestAccuracy ?? 0, Math.round(s.accuracy * 10) / 10),
  };
  return { ...p, levels: { ...p.levels, [lang]: { ...p.levels[lang], [level.id]: rec } } };
}

/** The first level is always open; each next one opens when the one before it is passed. */
export function unlocked(p: Progress, lang: Lang, levels: Level[], id: LevelId): boolean {
  const i = levels.findIndex((l) => l.id === id);
  return i <= 0 || !!p.levels[lang][levels[i - 1].id]?.passed;
}

export function recordKeywords(p: Progress, lang: Lang, results: { word: string; ok: boolean }[]): Progress {
  const keywords = { ...p.keywords };
  for (const r of results) {
    const k = `${lang}:${lang === 'en' ? r.word.toLowerCase() : r.word}`;
    const old = keywords[k] ?? { tries: 0, wrong: 0 };
    keywords[k] = { tries: old.tries + 1, wrong: old.wrong + (r.ok ? 0 : 1) };
  }
  return { ...p, keywords };
}

/** English letters are counted without case: a slip on A or a is the same finger. Spaces are not counted. */
const charKey = (lang: Lang, ch: string) => `${lang}:${lang === 'en' ? ch.toLowerCase() : ch}`;

export function recordChars(p: Progress, lang: Lang, tally: Tally): Progress {
  const chars = { ...p.chars };
  for (const [ch, t] of Object.entries(tally)) {
    if (!t.tries || !ch.trim()) continue;
    const k = charKey(lang, ch);
    const old = chars[k] ?? { tries: 0, wrong: 0 };
    chars[k] = { tries: old.tries + t.tries, wrong: old.wrong + Math.min(t.wrong, t.tries) };
  }
  return { ...p, chars };
}

/**
 * The characters typed wrong most often for their use: at least 5 tries, 2 mistakes and a 3% miss
 * rate, so one slip on a rare letter does not count. Worst first.
 */
export function weakChars(p: Progress, lang: Lang, n = 6) {
  return Object.entries(p.chars)
    .filter(([k, v]) => k.startsWith(`${lang}:`) && v.tries >= 5 && v.wrong >= 2 && v.wrong / v.tries >= 0.03)
    .map(([k, v]) => ({ char: k.slice(lang.length + 1), ...v, rate: v.wrong / v.tries }))
    .sort((a, b) => b.rate - a.rate || b.wrong - a.wrong)
    .slice(0, n);
}

/** A character as shown on its own: a vowel sign or other mark is drawn on a dotted circle (◌ि). */
export const showChar = (ch: string) => (/^\p{M}/u.test(ch) ? `◌${ch}` : ch);

/** Words typed wrong most often (at least twice tried), worst first. */
export function mistyped(p: Progress, lang: Lang, n = 10) {
  return Object.entries(p.keywords)
    .filter(([k, v]) => k.startsWith(`${lang}:`) && v.wrong > 0 && v.tries >= 2)
    .map(([k, v]) => ({ word: k.slice(lang.length + 1), ...v, rate: v.wrong / v.tries }))
    .sort((a, b) => b.wrong - a.wrong || b.rate - a.rate)
    .slice(0, n);
}

const dayOf = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

/** Days in a row with practice, counting back from today (or from yesterday, if today has none yet). */
export function streakOf(sessions: Session[], now = Date.now()): number {
  const days = new Set(sessions.map((s) => dayOf(s.at)));
  const DAY = 86400000;
  let t = now;
  if (!days.has(dayOf(t))) t -= DAY;
  let n = 0;
  while (days.has(dayOf(t))) {
    n++;
    t -= DAY;
  }
  return n;
}

export function summary(p: Progress, levels: Level[], now = Date.now()) {
  const s = p.sessions;
  const avg = (f: (x: Session) => number, list = s) => (list.length ? list.reduce((t, x) => t + f(x), 0) / list.length : 0);
  const byLang = (lang: Lang) => {
    const list = s.filter((x) => x.lang === lang);
    return {
      sessions: list.length,
      avgWpm: avg((x) => x.netWpm, list),
      bestWpm: list.reduce((m, x) => Math.max(m, x.netWpm), 0),
      passed: levels.filter((l) => p.levels[lang][l.id]?.passed).map((l) => l.id),
    };
  };
  return {
    sessions: s.length,
    totalSeconds: s.reduce((t, x) => t + x.seconds, 0),
    avgWpm: avg((x) => x.netWpm),
    bestWpm: s.reduce((m, x) => Math.max(m, x.netWpm), 0),
    avgAccuracy: avg((x) => x.accuracy),
    streak: streakOf(s, now),
    en: byLang('en'),
    hi: byLang('hi'),
    recent: [...s].reverse().slice(0, 12),
  };
}
