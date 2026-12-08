import { describe, expect, it, vi } from 'vitest';
import { LEVELS, drillText, keywordText, levelText, loadTexts, parseKeywords, testText, weakText, type Texts } from '../src/lib/typing/content';
import { compare, mistakesOf, newMistakes, statsOf, tallyOf } from '../src/lib/typing/engine';
import { examById, examVerdict, kdphOf, needText } from '../src/lib/typing/exams';
import { FINGERS, FINGER_OF, HOME_KEY, KEYBOARD, QWERTY, fingersFor, handShapes, keyFor, shiftFor } from '../src/lib/typing/fingers';
import { INSCRIPT, inscriptChar, phonetic } from '../src/lib/typing/layouts';
import { addSession, emptyProgress, loadProgress, mistyped, passes, recordChars, recordKeywords, recordLevel, sessionOf, showChar, streakOf, summary, unlocked, weakChars } from '../src/lib/typing/progress';
import { fromQuery, sharedOf, toQuery, whatText } from '../src/lib/typing/share';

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
      expect(t.drills.length).toBeGreaterThanOrEqual(4);
      expect(new Set(t.drills.map((d) => d.id)).size).toBe(t.drills.length);
      for (const d of t.drills) expect(d.words.length, d.id).toBeGreaterThanOrEqual(15);
    }
  });

  const all = (t: Texts) => [...t.easy, ...t.common, ...t.tricky, ...Object.values(t.keywords).flat(), ...t.daily, ...t.formal, ...t.paragraphs, ...t.professional, ...t.drills.flatMap((d) => d.words)];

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

  it('reads saves made before letters were counted', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
    store.set('toolyverse:typing:v1', JSON.stringify({ v: 1, sessions: [], levels: { en: {}, hi: {} }, keywords: { 'en:invoice': { tries: 2, wrong: 1 } } }));
    expect(loadProgress()).toMatchObject({ chars: {}, keywords: { 'en:invoice': { tries: 2, wrong: 1 } } });
    vi.unstubAllGlobals();
  });
});

describe('weak letters', () => {
  it('notes where mistakes were made, corrected or not', () => {
    const t = 'cat dog';
    let typed = '';
    const spots = new Set<string>();
    for (const next of ['c', 'cx', 'c', 'ca', 'cat', 'cat ', 'cat dp', 'cat d', 'cat do', 'cat dog']) {
      for (const s of mistakesOf(t, typed, next).spots) spots.add(s);
      typed = next;
    }
    expect([...spots].sort()).toEqual(['0:1', '1:1']);
    const tally = tallyOf(compare(t, typed), spots);
    expect(tally.a).toEqual({ tries: 1, wrong: 1 });
    expect(tally.o).toEqual({ tries: 1, wrong: 1 });
    expect(tally.c).toEqual({ tries: 1, wrong: 0 });
    // A letter typed past the end of a word is a mistake, but not on any letter of the text.
    expect(mistakesOf('cat', 'cat', 'catt')).toEqual({ count: 1, spots: [] });
  });

  it('counts letters left out of a finished word, and not those never reached', () => {
    const tally = tallyOf(compare('the cat sat', 'th ca'), []);
    expect(tally.e).toEqual({ tries: 1, wrong: 1 });
    expect(tally.t).toEqual({ tries: 1, wrong: 0 });
    expect(tally.s).toBeUndefined();
  });

  it('keeps per-letter counts and finds the weak ones', () => {
    let p = emptyProgress();
    p = recordChars(p, 'en', { a: { tries: 10, wrong: 0 }, A: { tries: 2, wrong: 2 }, e: { tries: 20, wrong: 4 }, z: { tries: 2, wrong: 2 }, ' ': { tries: 9, wrong: 3 }, q: { tries: 40, wrong: 1 } });
    expect(p.chars['en:a']).toEqual({ tries: 12, wrong: 2 });
    expect(p.chars['en: ']).toBeUndefined();
    // z: too few tries; q: one slip in forty.
    expect(weakChars(p, 'en').map((w) => w.char)).toEqual(['e', 'a']);
    p = recordChars(p, 'hi', { 'ि': { tries: 6, wrong: 3 } });
    expect(weakChars(p, 'hi')).toEqual([{ char: 'ि', tries: 6, wrong: 3, rate: 0.5 }]);
    expect(showChar('ि')).toBe('◌ि');
    expect(showChar('क')).toBe('क');
  });

  it('builds exercises from drills and from weak letters', async () => {
    const t = await loadTexts('en');
    expect(drillText(t.drills[0].words).split(' ').length).toBeGreaterThanOrEqual(40);
    const w = weakText(t, ['q', 'z']).split(' ');
    expect(w.length).toBeGreaterThanOrEqual(40);
    expect(w.every((x) => /[qz]/.test(x))).toBe(true);
    // A common letter does not crowd out a rarer one: both get words.
    const mixed = weakText(t, ['s', 'q'], 400).split(' ');
    expect(mixed.filter((x) => x.includes('q')).length).toBeGreaterThan(mixed.length / 4);
    expect(weakText(t, [])).toBe('');
    const h = await loadTexts('hi');
    expect(weakText(h, ['ृ']).split(' ').every((x) => x.includes('ृ'))).toBe(true);
  });
});

describe('exam formats', () => {
  it('checks the speed in the exam’s own unit', () => {
    const chsl = examById('ssc-chsl')!;
    expect(examVerdict(chsl, 'en', { netWpm: 35, cpm: 175 })).toMatchObject({ ok: true, offered: true });
    expect(examVerdict(chsl, 'en', { netWpm: 34.9, cpm: 174.5 }).ok).toBe(false);
    expect(examVerdict(chsl, 'hi', { netWpm: 30, cpm: 150 }).ok).toBe(true);
    expect(needText(chsl, 'en')).toBe('35 words a minute (10,500 key depressions an hour)');
    const dest = examById('ssc-dest')!;
    expect(kdphOf(134)).toBe(8040);
    expect(examVerdict(dest, 'en', { netWpm: 26.8, cpm: 134 }).ok).toBe(true);
    expect(examVerdict(dest, 'en', { netWpm: 26.6, cpm: 133 }).ok).toBe(false);
    expect(examVerdict(dest, 'hi', { netWpm: 40, cpm: 200 })).toMatchObject({ ok: false, offered: false });
    expect(needText(dest, 'en')).toBe('8,000 key depressions an hour (about 27 words a minute)');
    expect(examById('upsc')).toBeUndefined();
  });

  it('carries the exam and the exercise kind in a shared link', () => {
    const s = { grossWpm: 40, netWpm: 38, cpm: 190, accuracy: 97, correct: 1900, incorrect: 50, typed: 1950, words: 380, errors: 60, seconds: 600 };
    const q = (x: ReturnType<typeof sharedOf>) => Object.fromEntries(new URLSearchParams(toQuery(x)));
    const r = sharedOf('en', 'test', s, 'expert', 'ssc-chsl', '2026-12-02');
    expect(fromQuery(q(r))).toEqual(r);
    expect(whatText(r)).toBe('10-minute SSC CHSL English typing practice test');
    expect(fromQuery({ ...q(r), ex: 'upsc' })?.exam).toBeUndefined();
    // Only a test is in an exam's format.
    const d = sharedOf('hi', 'drill', { ...s, seconds: 45 }, undefined, 'ssc-chsl', '2026-12-02');
    expect(d.exam).toBeUndefined();
    expect(whatText(fromQuery(q(d))!)).toBe('Hindi typing exercise');
  });
});

describe('finger guide', () => {
  it('gives every key that types a character a finger, the same keys in English and Hindi', () => {
    expect(Object.keys(QWERTY).sort()).toEqual(Object.keys(INSCRIPT).sort());
    for (const code of Object.keys(QWERTY)) expect(FINGER_OF[code], code).toBeDefined();
    // Only the modifier keys no finger owns are left without one.
    const keys = KEYBOARD.flat().map(([c]) => c);
    expect(keys.filter((c) => !fingersFor(c).length).sort()).toEqual(['AltLeft', 'AltRight', 'ContextMenu', 'MetaLeft', 'MetaRight']);
    expect(KEYBOARD.map((row) => row.reduce((w, [, kw]) => w + kw, 0))).toEqual([15, 15, 15, 15, 15]);
  });

  it('rests each finger on its home key and the thumbs on the space bar', () => {
    for (const [f, code] of Object.entries(HOME_KEY)) expect(FINGER_OF[code!], code).toBe(f);
    expect(fingersFor('Space')).toEqual(['L1', 'R1']);
    // B belongs to the left hand, a common slip; 6 to the right index finger, as on the chart.
    expect(FINGER_OF.KeyB).toBe('L2');
    expect(FINGER_OF.Digit6).toBe('R2');
  });

  it('finds the key for a character, and the hand that holds Shift', () => {
    expect(keyFor('a', QWERTY)).toEqual({ code: 'KeyA', shift: false });
    expect(keyFor('A', QWERTY)).toEqual({ code: 'KeyA', shift: true });
    expect(keyFor(':', QWERTY)).toEqual({ code: 'Semicolon', shift: true });
    expect(keyFor(' ', INSCRIPT)).toEqual({ code: 'Space', shift: false });
    expect(keyFor('ि', INSCRIPT)).toEqual({ code: 'KeyF', shift: false });
    expect(keyFor('ख', INSCRIPT)).toEqual({ code: 'KeyK', shift: true });
    expect(keyFor('१', INSCRIPT)).toEqual({ code: 'Digit1', shift: false });
    expect(keyFor('€', QWERTY)).toBeUndefined();
    // Shift is held by the other hand.
    expect(shiftFor('KeyA')).toBe('ShiftRight');
    expect(shiftFor('KeyK')).toBe('ShiftLeft');
  });

  it('has a key for every character of the practice texts', async () => {
    for (const lang of ['en', 'hi'] as const) {
      const t = await loadTexts(lang);
      const text = [...t.easy, ...t.common, ...t.tricky, ...Object.values(t.keywords).flat(), ...t.daily, ...t.formal, ...t.paragraphs, ...t.professional, ...t.drills.flatMap((d) => d.words)].join(' ').normalize('NFC');
      // Hindi texts also hold Latin digits and punctuation, typed as on an English keyboard.
      const missing = [...new Set(text)].filter((ch) => !(keyFor(ch, lang === 'hi' ? INSCRIPT : QWERTY) ?? keyFor(ch, QWERTY)));
      expect(missing, lang).toEqual([]);
    }
  });

  it('draws two hands of five fingers, index fingers over F and J', () => {
    const h = handShapes(40, 0, 0, 2.7);
    expect(Object.keys(h.fingers).sort()).toEqual([...FINGERS].sort());
    for (const d of [...h.palms, ...Object.values(h.fingers)]) expect(d).toMatch(/^M[-\d. ]+[LC].*Z$/);
    expect(JSON.stringify(h)).not.toMatch(/NaN|Infinity/);
    // F is centred 5.25 keys from the left edge, J 8.25: the right hand mirrors the left.
    expect(Math.abs(h.nails.L2.cx - 5.25 * 40)).toBeLessThan(3);
    expect(Math.abs(h.nails.R2.cx - 8.25 * 40)).toBeLessThan(3);
  });
});
