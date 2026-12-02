/**
 * Government typing tests the practice pages are set up for. Speeds are those published in the
 * exam notices (SSC words a minute and key depressions an hour, at five key depressions a word).
 * How each exam counts mistakes is set in its own notice, so a practice result can only say
 * whether the speed is met.
 */
import type { Lang } from './content';
import type { Stats } from './engine';

export interface Exam {
  id: 'ssc-chsl' | 'ssc-dest' | 'rrb-ntpc';
  name: string;
  /** For headings: SSC CHSL. */
  short: string;
  minutes: number;
  langs: Lang[];
  /** Net words a minute needed, per language. */
  wpm?: Partial<Record<Lang, number>>;
  /** Key depressions an hour needed (data entry speed tests). */
  kdph?: number;
}

export const EXAMS: Exam[] = [
  { id: 'ssc-chsl', name: 'SSC CHSL typing test', short: 'SSC CHSL', minutes: 10, langs: ['en', 'hi'], wpm: { en: 35, hi: 30 } },
  { id: 'ssc-dest', name: 'SSC data entry speed test (DEST)', short: 'SSC DEST', minutes: 15, langs: ['en'], kdph: 8000 },
  { id: 'rrb-ntpc', name: 'RRB NTPC typing skill test', short: 'RRB NTPC', minutes: 10, langs: ['en', 'hi'], wpm: { en: 30, hi: 25 } },
];

export const examById = (id?: string) => EXAMS.find((e) => e.id === id);

/** Key depressions an hour, counting correct characters (five make a word). */
export const kdphOf = (cpm: number) => Math.round(cpm * 60);

const n = (x: number) => Math.round(x).toLocaleString('en-IN');

/** The speed the exam asks for, in its own unit and the other one. */
export function needText(exam: Exam, lang: Lang): string {
  if (exam.kdph) return `${n(exam.kdph)} key depressions an hour (about ${Math.round(exam.kdph / 300)} words a minute)`;
  const wpm = exam.wpm?.[lang] ?? 0;
  return `${wpm} words a minute (${n(wpm * 300)} key depressions an hour)`;
}

/** Whether a result meets the exam's speed, in the exam's own unit. */
export function examVerdict(exam: Exam, lang: Lang, s: Pick<Stats, 'netWpm' | 'cpm'>): { ok: boolean; offered: boolean; need: string; got: string } {
  const offered = exam.langs.includes(lang);
  const need = needText(exam, lang);
  if (exam.kdph) {
    const got = kdphOf(s.cpm);
    return { ok: offered && got >= exam.kdph, offered, need, got: `${n(got)} key depressions an hour` };
  }
  const wpm = exam.wpm?.[lang] ?? 0;
  return { ok: offered && s.netWpm >= wpm, offered, need, got: `${n(s.netWpm)} words a minute (${n(kdphOf(s.cpm))} key depressions an hour)` };
}
