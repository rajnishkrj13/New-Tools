/**
 * Hindi input built into the typing tool, for a physical keyboard:
 *
 * - InScript: the standard Indian layout (BIS IS 13194; Windows "Hindi Traditional"). Each key gives
 *   one Unicode character, by its position (KeyboardEvent.code), so it works whatever the computer's
 *   own layout is. Conjuncts form from consonant + halant (D key) + consonant, as on Windows.
 * - Phonetic: Roman letters turned into Devanagari as you type, in an ITRANS-like scheme (below).
 *
 * Remington (GAIL) is not built in: it is a typewriter layout with many special rules, and a partial
 * copy would teach wrong habits. People who use it can type with their own Remington IME.
 */

/** [without Shift, with Shift] for each key, by KeyboardEvent.code. */
export const INSCRIPT: Record<string, [string, string]> = {
  Backquote: ['ॊ', 'ऒ'],
  Digit1: ['१', 'ऍ'],
  Digit2: ['२', 'ॅ'],
  Digit3: ['३', '्र'],
  Digit4: ['४', 'र्'],
  Digit5: ['५', 'ज्ञ'],
  Digit6: ['६', 'त्र'],
  Digit7: ['७', 'क्ष'],
  Digit8: ['८', 'श्र'],
  Digit9: ['९', '('],
  Digit0: ['०', ')'],
  Minus: ['-', 'ः'],
  Equal: ['ृ', 'ऋ'],
  KeyQ: ['ौ', 'औ'],
  KeyW: ['ै', 'ऐ'],
  KeyE: ['ा', 'आ'],
  KeyR: ['ी', 'ई'],
  KeyT: ['ू', 'ऊ'],
  KeyY: ['ब', 'भ'],
  KeyU: ['ह', 'ङ'],
  KeyI: ['ग', 'घ'],
  KeyO: ['द', 'ध'],
  KeyP: ['ज', 'झ'],
  BracketLeft: ['ड', 'ढ'],
  BracketRight: ['़', 'ञ'],
  Backslash: ['ॉ', 'ऑ'],
  KeyA: ['ो', 'ओ'],
  KeyS: ['े', 'ए'],
  KeyD: ['्', 'अ'],
  KeyF: ['ि', 'इ'],
  KeyG: ['ु', 'उ'],
  KeyH: ['प', 'फ'],
  KeyJ: ['र', 'ऱ'],
  KeyK: ['क', 'ख'],
  KeyL: ['त', 'थ'],
  Semicolon: ['च', 'छ'],
  Quote: ['ट', 'ठ'],
  KeyZ: ['ॆ', 'ऎ'],
  KeyX: ['ं', 'ँ'],
  KeyC: ['म', 'ण'],
  KeyV: ['न', 'ऩ'],
  KeyB: ['व', 'ऴ'],
  KeyN: ['ल', 'ळ'],
  KeyM: ['स', 'श'],
  Comma: [',', 'ष'],
  Period: ['.', '।'],
  Slash: ['य', 'य़'],
};

/** The keys, row by row, for drawing the layout. */
export const INSCRIPT_ROWS: string[][] = [
  ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'],
  ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight', 'Backslash'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'],
  ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
];

/** The Roman key printed on each key cap. */
export const KEY_CAP: Record<string, string> = {
  Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
  ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`Digit${i}`, String(i)])),
  ...Object.fromEntries('QWERTYUIOPASDFGHJKLZXCVBNM'.split('').map((c) => [`Key${c}`, c])),
};

/** The character an InScript key gives, or null when the key is not part of the layout. */
export function inscriptChar(code: string, shift: boolean): string | null {
  const k = INSCRIPT[code];
  return k ? k[shift ? 1 : 0] : null;
}

/** How to type each Devanagari character on InScript (key cap, with Shift or not), for hints. */
export const INSCRIPT_KEY_FOR: Record<string, string> = Object.fromEntries(
  Object.entries(INSCRIPT).flatMap(([code, [plain, shifted]]) => [
    [plain, KEY_CAP[code]],
    [shifted, `Shift+${KEY_CAP[code]}`],
  ]),
);

// ---- Phonetic ------------------------------------------------------------------------------------

/**
 * The phonetic scheme. Vowels after a consonant become vowel signs; "a" after a consonant is its
 * own sound (nothing is added); two consonants in a row join with a halant, so "namaste" gives
 * नमस्ते and "kyaa" gives क्या. A consonant at the end of a word has no halant: "bhaarat" is भारत.
 */
export const PHONETIC_VOWELS: Record<string, [string, string]> = {
  // [on its own, after a consonant]
  a: ['अ', ''],
  aa: ['आ', 'ा'],
  A: ['आ', 'ा'],
  i: ['इ', 'ि'],
  ii: ['ई', 'ी'],
  ee: ['ई', 'ी'],
  I: ['ई', 'ी'],
  u: ['उ', 'ु'],
  uu: ['ऊ', 'ू'],
  oo: ['ऊ', 'ू'],
  U: ['ऊ', 'ू'],
  RRi: ['ऋ', 'ृ'],
  e: ['ए', 'े'],
  ai: ['ऐ', 'ै'],
  o: ['ओ', 'ो'],
  au: ['औ', 'ौ'],
};

export const PHONETIC_CONSONANTS: Record<string, string> = {
  k: 'क', kh: 'ख', g: 'ग', gh: 'घ',
  ch: 'च', c: 'च', chh: 'छ', Ch: 'छ', j: 'ज', jh: 'झ',
  T: 'ट', Th: 'ठ', D: 'ड', Dh: 'ढ', N: 'ण',
  t: 'त', th: 'थ', d: 'द', dh: 'ध', n: 'न',
  p: 'प', ph: 'फ', b: 'ब', bh: 'भ', m: 'म',
  y: 'य', r: 'र', l: 'ल', v: 'व', w: 'व',
  sh: 'श', Sh: 'ष', s: 'स', h: 'ह',
  ksh: 'क्ष', x: 'क्ष', GY: 'ज्ञ', jny: 'ज्ञ',
  // With a nukta: the sounds of Urdu and English loanwords, and ड़ / ढ़.
  z: 'ज़', f: 'फ़', R: 'ड़', Rh: 'ढ़',
};

/** Signs that follow a vowel. */
export const PHONETIC_SIGNS: Record<string, string> = {
  M: 'ं', // anusvara: हिंदी = hiMdii
  '.N': 'ँ', // chandrabindu: हाँ = haa.N
  H: 'ः', // visarga
};

const PUNCT: Record<string, string> = { '.': '।', '|': '।' };

const TOKENS = [...Object.keys(PHONETIC_VOWELS), ...Object.keys(PHONETIC_CONSONANTS), ...Object.keys(PHONETIC_SIGNS)].sort((a, b) => b.length - a.length);

/** Roman letters to Devanagari, by the phonetic scheme above. */
export function phonetic(latin: string): string {
  let out = '';
  let afterConsonant = false;
  let i = 0;
  while (i < latin.length) {
    let tok = TOKENS.find((t) => latin.startsWith(t, i));
    // Capitals with no meaning of their own are read as small letters ("B" = "b").
    if (!tok && /[A-Z]/.test(latin[i])) {
      const lower = latin[i].toLowerCase() + latin.slice(i + 1);
      const t = TOKENS.find((x) => lower.startsWith(x) && x.length === 1);
      if (t) {
        latin = latin.slice(0, i) + lower;
        tok = t;
      }
    }
    if (!tok) {
      const ch = latin[i];
      out += PUNCT[ch] ?? ch;
      afterConsonant = false;
      i++;
      continue;
    }
    if (tok in PHONETIC_CONSONANTS) {
      if (afterConsonant) out += '्';
      out += PHONETIC_CONSONANTS[tok];
      afterConsonant = true;
    } else if (tok in PHONETIC_VOWELS) {
      const [own, sign] = PHONETIC_VOWELS[tok];
      out += afterConsonant ? sign : own;
      afterConsonant = false;
    } else {
      out += PHONETIC_SIGNS[tok];
      afterConsonant = false;
    }
    i += tok.length;
  }
  return out.normalize('NFC');
}

/** Typing methods for Hindi. "own" is whatever keyboard the device has (Gboard, Windows Hindi, Google Input Tools). */
export type HindiInput = 'own' | 'inscript' | 'phonetic';
