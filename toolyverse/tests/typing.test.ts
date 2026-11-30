import { describe, expect, it } from 'vitest';
import { LEVELS, keywordText, levelText, loadTexts, parseKeywords, testText, type Texts } from '../src/lib/typing/content';
import { compare, newMistakes, statsOf } from '../src/lib/typing/engine';
import { INSCRIPT, inscriptChar, phonetic } from '../src/lib/typing/layouts';
import { addSession, emptyProgress, mistyped, passes, recordKeywords, recordLevel, sessionOf, streakOf, summary, unlocked } from '../src/lib/typing/progress';

describe('comparing typed text', () => {
  it('counts correct characters, spaces included, and finds the cursor', () => {
    const c = compare('the cat sat', 'the ca');
    expect(c).toMatchObject({ typed: 6, correct: 6, incorrect: 0, wordsTyped: 1, cursor: { word: 1, char: 2 }, complete: false });
    expect(c.words[1].states).toEqual(['correct', 'correct', 'pending']);
  });

  it('keeps a mistake inside its own word', () => {
    // "th" is missing its "e": only that word suffers, "cat" is still right.
    const c = compare('the cat sat', 'th cat s');
    expect(c.words[0].states).toEqual(['correct', 'correct', 'missed']);
    expect(c.words[1].ok).toBe(true);
    expect(c).toMatchObject({ correct: 2 + 1 + 3 + 1 + 1, incorrect: 0, missed: 1 });
  });

  it('marks wrong and extra letters', () => {
    const c = compare('cat', 'cbtt');
    expect(c.words[0].states).toEqual(['correct', 'wrong', 'correct']);
    expect(c.words[0].extra).toEqual(['t']);
    expect(c).toMatchObject({ typed: 4, correct: 2, incorrect: 2 });
  });

  it('knows when the text is complete', () => {
    expect(compare('one two', 'one two').complete).toBe(true);
    expect(compare('one two', 'one tw').complete).toBe(false);
    expect(compare('one two', 'one two').wordsTyped).toBe(2);
  });

  it('compares Hindi after normalising, whatever the keyboard produced', () => {
    // ज़ as one code point (U+095B) and as ज + nukta are the same text.
    expect(compare('ज़रा', 'ज़रा').words[0].ok).toBe(true);
    const c = compare('नमस्ते भारत', 'नमस्ते भा');
    expect(c.words[0].ok).toBe(true);
    expect(c.correct).toBe(6 + 1 + 2);
  });
});

describe('speed and accuracy', () => {
  it('uses the standard formulas', () => {
    // 300 characters typed, 285 right, in one minute.
    const c = { typed: 300, correct: 285, incorrect: 15, wordsTyped: 55 } as ReturnType<typeof compare>;
    const s = statsOf(c, 60000, 18);
    expect(s.grossWpm).toBe(60);
    expect(s.netWpm).toBe(57);
    expect(s.cpm).toBe(285);
    expect(s.accuracy).toBe(95);
    expect(s).toMatchObject({ errors: 18, words: 55, seconds: 60 });
    // Half a minute doubles the rate.
    expect(statsOf(c, 30000, 0).netWpm).toBe(114);
  });

  it('counts each mistake once, even after a correction', () => {
    const t = 'cat dog';
    let typed = '';
    let errors = 0;
    const type = (next: string) => {
      errors += newMistakes(t, typed, next);
      typed = next;
    };
    type('c');
    type('cx'); // wrong
    type('c'); // backspace: not a new mistake
    type('ca');
    type('cat');
    type('cat ');
    type('cat d');
    expect(errors).toBe(1);
    expect(compare(t, typed).incorrect).toBe(0);
    // An IME committing a whole word at once: one wrong letter in it.
    expect(newMistakes('नमस्ते', '', 'नमसते')).toBeGreaterThanOrEqual(1);
  });
});

describe('Hindi keyboards', () => {
  const keys = (seq: [string, boolean?][]) => seq.map(([code, shift]) => inscriptChar(code, !!shift)).join('');

  it('InScript types by key position', () => {
    expect(keys([['KeyV'], ['KeyC'], ['KeyM'], ['KeyD'], ['KeyL'], ['KeyS']])).toBe('नमस्ते');
    expect(keys([['KeyY', true], ['KeyE'], ['KeyJ'], ['KeyL']])).toBe('भारत');
    expect(keys([['KeyU'], ['KeyF'], ['KeyX'], ['KeyO'], ['KeyR']])).toBe('हिंदी');
    expect(keys([['Digit5', true], ['KeyE'], ['KeyV']])).toBe('ज्ञान');
    expect(keys([['KeyN'], ['BracketLeft'], ['BracketRight'], ['KeyE']])).toBe('लड़ा'.normalize('NFC'));
    expect(inscriptChar('Period', true)).toBe('।');
    expect(inscriptChar('KeyQ', false)).toBe('ौ');
    // Every key gives something different with and without Shift.
    expect(Object.values(INSCRIPT).every(([a, b]) => a && b && a !== b)).toBe(true);
  });

  it('phonetic typing joins consonants and adds vowel signs', () => {
    const cases: [string, string][] = [
      ['namaste', 'नमस्ते'],
      ['bhaarat', 'भारत'],
      ['kyaa', 'क्या'],
      ['hiMdii', 'हिंदी'],
      ['kRRiShi', 'कृषि'],
      ['GYaan', 'ज्ञान'],
      ['laRakaa', 'लड़का'],
      ['laRkaa', 'लड़्का'],
      ['paRhanaa', 'पढ़ना'],
      ['dharma', 'धर्म'],
      ['xetra', 'क्षेत्र'],
      ['RRitu', 'ऋतु'],
      ['maiM ghar jaa rahaa huu.N.', 'मैं घर जा रहा हूँ।'],
      ['aap kaise haiM?', 'आप कैसे हैं?'],
    ];
    for (const [latin, hindi] of cases) expect(phonetic(latin), latin).toBe(hindi.normalize('NFC'));
  });
});

describe('practice texts', () => {
  const sets: Texts[] = [];
  it('loads both languages', async () => {
    sets.push(await loadTexts('en'), await loadTexts('hi'));
    for (const t of sets) {
      expect(t.easy.length).toBeGreaterThan(80);
      expect(t.common.length).toBeGreaterThan(100);
      expect(t.daily.length).toBeGreaterThanOrEqual(25);
      expect(t.formal.length).toBeGreaterThanOrEqual(20);
      expect(t.paragraphs.length).toBeGreaterThanOrEqual(8);
      expect(t.professional.length).toBeGreaterThanOrEqual(4);
      expect(Object.keys(t.keywords).length).toBeGreaterThanOrEqual(5);
    }
  });

  const all = (t: Texts) => [...t.easy, ...t.common, ...t.tricky, ...Object.values(t.keywords).flat(), ...t.daily, ...t.formal, ...t.paragraphs, ...t.professional];

  it('English uses only keys on a standard keyboard', () => {
    const bad = all(sets[0]).filter((s) => /[^\x20-\x7e]/.test(s));
    expect(bad).toEqual([]);
  });

  it('Hindi is normalised Devanagari that InScript and the phonetic scheme can both type', () => {
    const hindi = all(sets[1]);
    expect(hindi.filter((s) => s !== s.normalize('NFC'))).toEqual([]);
    expect(hindi.filter((s) => /[A-Za-z0-9०-९]/.test(s))).toEqual([]);
    // Characters InScript can type, and characters the phonetic scheme produces.
    const inscript = new Set(Object.values(INSCRIPT).flat().join('').normalize('NFC'));
    const phon = new Set(
      phonetic('a aa i ii u uu RRi e ai o au k kh g gh ch chh j jh T Th D Dh N t th d dh n p ph b bh m y r l v sh Sh s h x GY R Rh ka kaa ki kii ku kuu kRRi ke kai ko kau kk M .N H .').normalize('NFC'),
    );
    const chars = new Set([...hindi.join(' ')].filter((c) => !' ,?।'.includes(c)));
    expect([...chars].filter((c) => !inscript.has(c))).toEqual([]);
    expect([...chars].filter((c) => !phon.has(c))).toEqual([]);
  });

  it('builds a text for every level, long enough for a timed test', () => {
    for (const t of sets)
      for (const l of LEVELS) {
        expect(levelText(t, l.id).split(' ').length, `${t.lang} ${l.id}`).toBeGreaterThan(20);
        expect(testText(t, l.id, 2).split(' ').length).toBeGreaterThanOrEqual(240);
      }
  });

  it('builds keyword exercises', () => {
    const kw = parseKeywords('invoice, payment\nledger invoice');
    expect(kw).toEqual(['invoice', 'payment', 'ledger']);
    expect(keywordText(kw, 'repeat', 2).split(' ')).toHaveLength(6);
    expect(keywordText(kw, 'repeat', 2)).toMatch(/(\w+) \1/);
    expect(keywordText(kw, 'shuffle', 3).split(' ').sort()).toEqual([...kw, ...kw, ...kw].sort());
    expect(keywordText(kw, 'combine', 1).split(' ').every((w) => kw.includes(w))).toBe(true);
  });
});

describe('progress', () => {
  const stats = (netWpm: number, accuracy: number) => ({ grossWpm: netWpm + 2, netWpm, cpm: netWpm * 5, accuracy, correct: 0, incorrect: 0, typed: 0, words: 20, errors: 1, seconds: 60 });
  it('passes and unlocks levels in order', () => {
    const [b, basic] = LEVELS;
    let p = emptyProgress();
    expect(unlocked(p, 'en', LEVELS, 'basic')).toBe(false);
    expect(passes(b, 'en', { netWpm: 14, accuracy: 99 })).toBe(false);
    p = recordLevel(p, 'en', b, { netWpm: 20, accuracy: 95 });
    expect(unlocked(p, 'en', LEVELS, 'basic')).toBe(true);
    expect(unlocked(p, 'hi', LEVELS, 'basic')).toBe(false);
    // A worse later run keeps the pass and the best figures.
    p = recordLevel(p, 'en', b, { netWpm: 10, accuracy: 80 });
    expect(p.levels.en.beginner).toEqual({ passed: true, bestWpm: 20, bestAccuracy: 95 });
    expect(unlocked(p, 'en', LEVELS, basic.id)).toBe(true);
  });

  it('summarises sessions and counts the daily streak', () => {
    const DAY = 86400000;
    const now = new Date(2026, 10, 30, 18).getTime();
    let p = emptyProgress();
    for (const [days, wpm] of [[0, 40], [1, 30], [2, 50], [4, 20]] as const) p = addSession(p, sessionOf('en', 'test', stats(wpm, 95), undefined, now - days * DAY));
    p = addSession(p, sessionOf('hi', 'test', stats(20, 90), undefined, now));
    const s = summary(p, LEVELS, now);
    expect(s).toMatchObject({ sessions: 5, totalSeconds: 300, bestWpm: 50, streak: 3 });
    expect(s.avgWpm).toBe(32);
    expect(s.en.sessions).toBe(4);
    expect(s.hi.bestWpm).toBe(20);
    expect(streakOf(p.sessions, now + DAY)).toBe(3);
    expect(streakOf(p.sessions, now + 2 * DAY)).toBe(0);
  });

  it('finds the keywords typed wrong most often', () => {
    let p = emptyProgress();
    p = recordKeywords(p, 'en', [{ word: 'Invoice', ok: false }, { word: 'ledger', ok: true }, { word: 'invoice', ok: false }, { word: 'ledger', ok: false }, { word: 'ledger', ok: true }]);
    expect(mistyped(p, 'en')).toEqual([
      { word: 'invoice', tries: 2, wrong: 2, rate: 1 },
      { word: 'ledger', tries: 3, wrong: 1, rate: 1 / 3 },
    ]);
    expect(mistyped(p, 'hi')).toEqual([]);
  });
});
