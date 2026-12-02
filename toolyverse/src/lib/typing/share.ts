/**
 * Shared results travel in the link itself (/typing-test-result?…): no account, no database.
 * Anyone can edit a link, so a shared result is what the person typed in their own browser, not a
 * verified score; the result page says so.
 */
import { levelById, type Lang, type LevelId } from './content';
import type { Stats } from './engine';
import { examById, type Exam } from './exams';

export type Kind = 'test' | 'level' | 'keywords' | 'drill';
const KINDS: Kind[] = ['test', 'level', 'keywords', 'drill'];

export interface SharedResult {
  lang: Lang;
  kind: Kind;
  netWpm: number;
  grossWpm: number;
  accuracy: number;
  cpm: number;
  errors: number;
  words: number;
  seconds: number;
  /** YYYY-MM-DD */
  date: string;
  level?: LevelId;
  /** A test taken in an exam's format. */
  exam?: Exam['id'];
}

export const RESULT_PATH = '/typing-test-result';

const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function sharedOf(lang: Lang, kind: Kind, s: Stats, level?: LevelId, exam?: Exam['id'], date = today()): SharedResult {
  return {
    lang,
    kind,
    netWpm: Math.round(s.netWpm),
    grossWpm: Math.round(s.grossWpm),
    accuracy: Math.round(s.accuracy * 10) / 10,
    cpm: Math.round(s.cpm),
    errors: s.errors,
    words: s.words,
    seconds: Math.round(s.seconds),
    date,
    ...(level ? { level } : {}),
    ...(exam && kind === 'test' ? { exam } : {}),
  };
}

export function toQuery(r: SharedResult): string {
  const q = new URLSearchParams({
    l: r.lang,
    k: r.kind,
    net: String(r.netWpm),
    gross: String(r.grossWpm),
    acc: String(r.accuracy),
    cpm: String(r.cpm),
    err: String(r.errors),
    w: String(r.words),
    s: String(r.seconds),
    d: r.date,
  });
  if (r.level) q.set('lv', r.level);
  if (r.exam) q.set('ex', r.exam);
  return q.toString();
}

type Query = Record<string, string | string[] | undefined>;

/** A result from a link, or null when the link is incomplete or impossible. */
export function fromQuery(q: Query): SharedResult | null {
  const one = (k: string) => {
    const v = q[k];
    return typeof v === 'string' ? v : undefined;
  };
  const num = (k: string, min: number, max: number) => {
    const v = Number(one(k));
    return Number.isFinite(v) && v >= min && v <= max ? v : null;
  };
  const lang = one('l');
  const kind = one('k');
  const date = one('d') ?? '';
  const net = num('net', 0, 250);
  const gross = num('gross', 0, 300);
  const acc = num('acc', 0, 100);
  const cpm = num('cpm', 0, 1500);
  const err = num('err', 0, 100000);
  const words = num('w', 0, 100000);
  const secs = num('s', 1, 3600);
  if ((lang !== 'en' && lang !== 'hi') || !KINDS.includes(kind as Kind)) return null;
  if (net == null || gross == null || acc == null || cpm == null || err == null || words == null || secs == null || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (net > gross + 0.5) return null;
  const level = levelById(one('lv') ?? '')?.id;
  const exam = kind === 'test' ? examById(one('ex'))?.id : undefined;
  return {
    lang,
    kind: kind as Kind,
    netWpm: Math.round(net),
    grossWpm: Math.round(gross),
    accuracy: acc,
    cpm: Math.round(cpm),
    errors: Math.round(err),
    words: Math.round(words),
    seconds: Math.round(secs),
    date,
    ...(level ? { level } : {}),
    ...(exam ? { exam } : {}),
  };
}

export const langName = (l: Lang) => (l === 'en' ? 'English' : 'Hindi');

/** "1-minute", "90-second". */
export const durationText = (seconds: number) => (seconds % 60 === 0 ? `${seconds / 60}-minute` : `${seconds}-second`);

export function whatText(r: SharedResult): string {
  const exam = examById(r.exam);
  if (r.kind === 'test') return exam ? `${durationText(r.seconds)} ${exam.short} ${langName(r.lang)} typing practice test` : `${durationText(r.seconds)} ${langName(r.lang)} typing test`;
  if (r.kind === 'level') return `${langName(r.lang)} typing practice${r.level ? ` (${levelById(r.level)!.name} level)` : ''}`;
  if (r.kind === 'drill') return `${langName(r.lang)} typing exercise`;
  return `${langName(r.lang)} keyword typing practice`;
}

/** The sentence people share. */
export const shareText = (r: SharedResult) => `I typed ${r.netWpm} WPM with ${r.accuracy}% accuracy in a ${whatText(r)} on Toolyverse.`;
