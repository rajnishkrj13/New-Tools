/**
 * Typing test arithmetic. Pure functions: no DOM, no timers, no network.
 *
 * Text is compared word by word (split on spaces), so a skipped or extra letter only affects its
 * own word instead of everything after it. Both sides are normalised to Unicode NFC, so Hindi typed
 * with any keyboard compares equal (ज़ as one code point or as ज + nukta). A "character" is a
 * Unicode code point: for Hindi that is a consonant, a vowel sign, a halant or a nukta, much as
 * each is one key on an InScript keyboard. Spaces between words count as characters.
 */

export type CharState = 'correct' | 'wrong' | 'pending' | 'missed';

export interface WordResult {
  target: string[];
  typed: string[];
  /** One state per target character. */
  states: CharState[];
  /** Characters typed beyond the end of the target word. */
  extra: string[];
  /** A space has been typed after it. */
  done: boolean;
  /** Typed exactly. */
  ok: boolean;
}

export interface Compared {
  words: WordResult[];
  /** The word being typed and the position in it. */
  cursor: { word: number; char: number };
  /** Characters typed (including spaces), and how many of them are right. */
  typed: number;
  correct: number;
  incorrect: number;
  /** Characters of finished words that were never typed. */
  missed: number;
  /** Words finished (a space typed after them) and how many exactly right. */
  wordsTyped: number;
  wordsCorrect: number;
  /** Every target word has been typed in full. */
  complete: boolean;
}

export const norm = (s: string) => s.normalize('NFC');
const cp = (s: string) => Array.from(s);

/** Target text cleaned for typing: one space between words, no line breaks. */
export const cleanText = (s: string) => norm(s).replace(/\s+/g, ' ').trim();

export function compare(target: string, typedText: string): Compared {
  const tw = cleanText(target).split(' ');
  const yw = norm(typedText).split(' ');
  const out: Compared = { words: [], cursor: { word: 0, char: 0 }, typed: 0, correct: 0, incorrect: 0, missed: 0, wordsTyped: 0, wordsCorrect: 0, complete: false };
  tw.forEach((w, i) => {
    const target = cp(w);
    const reached = i < yw.length;
    const typed = reached ? cp(yw[i]) : [];
    const done = i < yw.length - 1;
    const states: CharState[] = target.map((ch, j) => (j < typed.length ? (typed[j] === ch ? 'correct' : 'wrong') : done ? 'missed' : 'pending'));
    const extra = typed.slice(target.length);
    const right = states.filter((s) => s === 'correct').length;
    const wrongIn = states.filter((s) => s === 'wrong').length;
    out.typed += typed.length + (done ? 1 : 0);
    out.correct += right + (done ? 1 : 0);
    out.incorrect += wrongIn + extra.length;
    if (done) {
      out.missed += Math.max(0, target.length - typed.length);
      out.wordsTyped++;
    }
    const ok = typed.length === target.length && wrongIn === 0;
    if (done && ok) out.wordsCorrect++;
    out.words.push({ target, typed, states, extra, done, ok });
  });
  // Words typed past the end of the text are all wrong.
  for (const w of yw.slice(tw.length)) {
    const n = cp(w).length;
    out.typed += n + 1;
    out.incorrect += n + 1;
  }
  const last = Math.min(yw.length, tw.length) - 1;
  out.cursor = { word: Math.max(0, last), char: last >= 0 ? out.words[last].typed.length : 0 };
  const lastWord = out.words[tw.length - 1];
  out.complete = yw.length >= tw.length && !!lastWord && lastWord.typed.length >= lastWord.target.length;
  if (out.complete) {
    // The final word counts as finished once it is typed in full, without a trailing space.
    out.wordsTyped += lastWord.done ? 0 : 1;
    if (!lastWord.done && lastWord.ok) out.wordsCorrect++;
  }
  return out;
}

export interface Stats {
  /** All characters typed ÷ 5 ÷ minutes. */
  grossWpm: number;
  /** Correct characters ÷ 5 ÷ minutes. */
  netWpm: number;
  /** Correct characters per minute. */
  cpm: number;
  /** Correct characters ÷ characters typed × 100. */
  accuracy: number;
  correct: number;
  incorrect: number;
  typed: number;
  words: number;
  /** Mistakes made, including those corrected with backspace. */
  errors: number;
  seconds: number;
}

export function statsOf(c: Compared, ms: number, errors: number): Stats {
  const minutes = ms / 60000;
  const per = (n: number) => (minutes > 0 ? n / minutes : 0);
  return {
    grossWpm: per(c.typed / 5),
    netWpm: per(c.correct / 5),
    cpm: per(c.correct),
    accuracy: c.typed ? (c.correct / c.typed) * 100 : 100,
    correct: c.correct,
    incorrect: c.incorrect,
    typed: c.typed,
    words: c.wordsTyped,
    errors,
    seconds: ms / 1000,
  };
}

export interface Mistakes {
  count: number;
  /** "word:position" of each mistake made inside a word of the text (not past its end). */
  spots: string[];
}

/**
 * Mistakes made by one change of the typed text: each character added at a place where it does
 * not match the target counts once, even if it is corrected later. Deleting never counts.
 */
export function mistakesOf(target: string, before: string, after: string): Mistakes {
  const a = norm(before);
  const b = norm(after);
  if (b.length <= a.length || !b.startsWith(a)) {
    // Not a plain addition (a correction, or an IME replacing letters): count the changed tail only.
    let k = 0;
    while (k < a.length && k < b.length && a[k] === b[k]) k++;
    if (b.length <= k) return { count: 0, spots: [] };
    return mistakesIn(target, b, k);
  }
  return mistakesIn(target, b, a.length);
}

export const newMistakes = (target: string, before: string, after: string) => mistakesOf(target, before, after).count;

function mistakesIn(target: string, typed: string, from: number): Mistakes {
  const tw = cleanText(target).split(' ');
  let n = 0;
  const spots: string[] = [];
  let word = 0;
  let pos = 0;
  const chars = cp(typed);
  // Walk the typed text, tracking the word and position of each character.
  let offset = 0;
  for (const ch of chars) {
    const start = offset;
    offset += ch.length;
    if (ch === ' ') {
      // A space ends the word; it is only a mistake after words typed past the end of the text.
      if (start >= from && word >= tw.length) n++;
      word++;
      pos = 0;
      continue;
    }
    if (start >= from) {
      const t = tw[word] ? cp(tw[word]) : [];
      if (pos >= t.length || t[pos] !== ch) {
        n++;
        if (pos < t.length) spots.push(`${word}:${pos}`);
      }
    }
    pos++;
  }
  return { count: n, spots };
}

/** Per character of the text: how often it was reached, and how often typed wrong. */
export type Tally = Record<string, { tries: number; wrong: number }>;

/**
 * Each character of the text that was reached counts as a try; it counts as wrong if it is wrong or
 * skipped in the end, or was mistyped on the way (`spots` from mistakesOf, corrected or not).
 */
export function tallyOf(c: Compared, spots: Iterable<string>): Tally {
  const slipped = new Set(spots);
  const out: Tally = {};
  c.words.forEach((w, i) => {
    const reached = Math.min(w.target.length, w.done ? w.target.length : w.typed.length);
    for (let j = 0; j < reached; j++) {
      const t = (out[w.target[j]] ??= { tries: 0, wrong: 0 });
      t.tries++;
      if (w.states[j] !== 'correct' || slipped.has(`${i}:${j}`)) t.wrong++;
    }
  });
  return out;
}

/** Rounded for display. */
export const r0 = (n: number) => Math.round(n);
export const r1 = (n: number) => Math.round(n * 10) / 10;
