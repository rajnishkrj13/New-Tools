/**
 * Touch typing: which finger presses each key, and the outline of two hands resting on the home
 * row, for drawing it. English (QWERTY) and Hindi (InScript) use the same keys, so the same
 * fingers: only the characters printed on the keys differ.
 *
 * No imports, so that the script drawing the printable finger charts can read this file as it is.
 */

/** L or R, then 1 (the thumb) to 5 (the little finger). */
export type Finger = 'L5' | 'L4' | 'L3' | 'L2' | 'L1' | 'R1' | 'R2' | 'R3' | 'R4' | 'R5';

export const FINGERS: Finger[] = ['L5', 'L4', 'L3', 'L2', 'L1', 'R1', 'R2', 'R3', 'R4', 'R5'];

export const FINGER_NAME: Record<Finger, string> = {
  L5: 'left little finger',
  L4: 'left ring finger',
  L3: 'left middle finger',
  L2: 'left index finger',
  L1: 'left thumb',
  R1: 'right thumb',
  R2: 'right index finger',
  R3: 'right middle finger',
  R4: 'right ring finger',
  R5: 'right little finger',
};

/** One colour per finger, the same on both hands, by number: thumb, index, middle, ring, little. */
const COLOURS = ['', '#7a7264', '#b06a1c', '#3f7d4f', '#3f6e98', '#7a4f93'];
export const colourOf = (f: Finger) => COLOURS[Number(f[1])];

/** The kinds of finger, little to thumb, for a colour key. */
export const FINGER_KINDS: { name: string; finger: Finger }[] = [
  { name: 'Little', finger: 'L5' },
  { name: 'Ring', finger: 'L4' },
  { name: 'Middle', finger: 'L3' },
  { name: 'Index', finger: 'L2' },
  { name: 'Thumbs', finger: 'L1' },
];

/** A standard (ANSI) keyboard, row by row: each key's code (KeyboardEvent.code) and width in keys. */
export const KEYBOARD: [code: string, width: number][][] = [
  [['Backquote', 1], ['Digit1', 1], ['Digit2', 1], ['Digit3', 1], ['Digit4', 1], ['Digit5', 1], ['Digit6', 1], ['Digit7', 1], ['Digit8', 1], ['Digit9', 1], ['Digit0', 1], ['Minus', 1], ['Equal', 1], ['Backspace', 2]],
  [['Tab', 1.5], ['KeyQ', 1], ['KeyW', 1], ['KeyE', 1], ['KeyR', 1], ['KeyT', 1], ['KeyY', 1], ['KeyU', 1], ['KeyI', 1], ['KeyO', 1], ['KeyP', 1], ['BracketLeft', 1], ['BracketRight', 1], ['Backslash', 1.5]],
  [['CapsLock', 1.75], ['KeyA', 1], ['KeyS', 1], ['KeyD', 1], ['KeyF', 1], ['KeyG', 1], ['KeyH', 1], ['KeyJ', 1], ['KeyK', 1], ['KeyL', 1], ['Semicolon', 1], ['Quote', 1], ['Enter', 2.25]],
  [['ShiftLeft', 2.25], ['KeyZ', 1], ['KeyX', 1], ['KeyC', 1], ['KeyV', 1], ['KeyB', 1], ['KeyN', 1], ['KeyM', 1], ['Comma', 1], ['Period', 1], ['Slash', 1], ['ShiftRight', 2.75]],
  [['ControlLeft', 1.25], ['MetaLeft', 1.25], ['AltLeft', 1.25], ['Space', 6.25], ['AltRight', 1.25], ['MetaRight', 1.25], ['ContextMenu', 1.25], ['ControlRight', 1.25]],
];

/** What is printed on the keys that do not type a character. */
export const KEY_NAME: Record<string, string> = {
  Backspace: 'Backspace',
  Tab: 'Tab',
  CapsLock: 'Caps Lock',
  Enter: 'Enter',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift',
  ControlLeft: 'Ctrl',
  ControlRight: 'Ctrl',
  MetaLeft: 'Win',
  MetaRight: 'Win',
  AltLeft: 'Alt',
  AltRight: 'Alt',
  ContextMenu: 'Menu',
  Space: 'Space',
};

/** Each finger's keys: a slanting column each, with the index fingers taking two. */
const COLUMNS: [Finger, string][] = [
  ['L5', 'Backquote Digit1 Tab KeyQ CapsLock KeyA ShiftLeft KeyZ ControlLeft'],
  ['L4', 'Digit2 KeyW KeyS KeyX'],
  ['L3', 'Digit3 KeyE KeyD KeyC'],
  ['L2', 'Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB'],
  ['R2', 'Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM'],
  ['R3', 'Digit8 KeyI KeyK Comma'],
  ['R4', 'Digit9 KeyO KeyL Period'],
  ['R5', 'Digit0 Minus Equal Backspace KeyP BracketLeft BracketRight Backslash Semicolon Quote Enter Slash ShiftRight ControlRight'],
];

/** The finger that presses each key. The space bar is either thumb, so it is not here: see fingersFor. */
export const FINGER_OF: Record<string, Finger> = Object.fromEntries(COLUMNS.flatMap(([f, codes]) => codes.split(' ').map((c) => [c, f])));

/** The home key of each finger: where it rests between keys. */
export const HOME_KEY: Partial<Record<Finger, string>> = { L5: 'KeyA', L4: 'KeyS', L3: 'KeyD', L2: 'KeyF', R2: 'KeyJ', R3: 'KeyK', R4: 'KeyL', R5: 'Semicolon' };

/** The fingers for a key: one, or both thumbs for the space bar. */
export const fingersFor = (code: string): Finger[] => (code === 'Space' ? ['L1', 'R1'] : FINGER_OF[code] ? [FINGER_OF[code]] : []);

/** Shift is held by the little finger of the other hand, so the hand that types the key stays free. */
export const shiftFor = (code: string): 'ShiftLeft' | 'ShiftRight' => (FINGER_OF[code]?.startsWith('L') ? 'ShiftRight' : 'ShiftLeft');

/** The US (QWERTY) keyboard that Indian computers use too: [without Shift, with Shift] by key code. */
export const QWERTY: Record<string, [string, string]> = {
  Backquote: ['`', '~'],
  Digit1: ['1', '!'],
  Digit2: ['2', '@'],
  Digit3: ['3', '#'],
  Digit4: ['4', '$'],
  Digit5: ['5', '%'],
  Digit6: ['6', '^'],
  Digit7: ['7', '&'],
  Digit8: ['8', '*'],
  Digit9: ['9', '('],
  Digit0: ['0', ')'],
  Minus: ['-', '_'],
  Equal: ['=', '+'],
  BracketLeft: ['[', '{'],
  BracketRight: [']', '}'],
  Backslash: ['\\', '|'],
  Semicolon: [';', ':'],
  Quote: ["'", '"'],
  Comma: [',', '<'],
  Period: ['.', '>'],
  Slash: ['/', '?'],
  ...Object.fromEntries([...'QWERTYUIOPASDFGHJKLZXCVBNM'].map((c) => [`Key${c}`, [c.toLowerCase(), c] as [string, string]])),
};

export interface KeyPress {
  code: string;
  shift: boolean;
}

const reversed = new WeakMap<object, Map<string, KeyPress>>();

/** The key that types a character in a layout, and whether Shift is held; undefined if the layout has no such key. */
export function keyFor(ch: string, layout: Record<string, [string, string]>): KeyPress | undefined {
  if (ch === ' ') return { code: 'Space', shift: false };
  let m = reversed.get(layout);
  if (!m) {
    m = new Map();
    const keys = Object.entries(layout);
    // A character on two keys is typed without Shift where it can be.
    for (const [code, [plain]] of keys) if (!m.has(plain)) m.set(plain, { code, shift: false });
    for (const [code, [, shifted]] of keys) if (!m.has(shifted)) m.set(shifted, { code, shift: true });
    reversed.set(layout, m);
  }
  return m.get(ch);
}

// ---- The hands ----------------------------------------------------------------------------------------

/** A point in key widths from the top left of the keyboard, which is 15 keys wide and 5 rows deep. */
export type Pt = [number, number];

interface FingerShape {
  /** The centre of the rounded fingertip. */
  tip: Pt;
  /** Where the finger leaves the palm. */
  base: Pt;
  /** Widths at the tip and at the base. */
  width: [number, number];
}

/**
 * The left hand resting on the home row, seen from above: fingertips on A S D F (in the lower half
 * of each key, so its letter stays readable), the thumb on the space bar, the wrist below the
 * keyboard. The right hand is its mirror image about the middle of F and J.
 */
const LEFT: { fingers: Record<'L5' | 'L4' | 'L3' | 'L2' | 'L1', FingerShape>; palm: Pt[] } = {
  fingers: {
    L5: { tip: [2.25, 2.91], base: [2.56, 4.85], width: [0.52, 0.6] },
    L4: { tip: [3.25, 2.94], base: [3.38, 5.0], width: [0.6, 0.68] },
    L3: { tip: [4.25, 2.96], base: [4.27, 5.05], width: [0.62, 0.7] },
    L2: { tip: [5.25, 2.96], base: [5.12, 5.0], width: [0.62, 0.7] },
    L1: { tip: [5.98, 4.62], base: [5.52, 5.95], width: [0.6, 0.78] },
  },
  palm: [
    [2.26, 4.8],
    [2.38, 5.65],
    [2.68, 6.5],
    [3.02, 7.25],
    [3.06, 9.4],
    [4.98, 9.4],
    [5.0, 7.35],
    [5.45, 6.78],
    [5.84, 6.08],
    [5.74, 5.45],
    [5.5, 5.05],
    [4.9, 4.86],
    [3.9, 4.8],
    [2.95, 4.72],
  ],
};

/** F (5.25) and J (8.25) lie either side of 6.75: the right hand mirrors the left about it. */
const MIRROR = 13.5;

/** The ellipse of a fingernail, drawn on the back of the fingertip. */
export interface Nail {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** Degrees, for rotate(). */
  angle: number;
}

export interface Hands {
  palms: [left: string, right: string];
  fingers: Record<Finger, string>;
  nails: Record<Finger, Nail>;
}

const fmt = (n: number) => String(Math.round(n * 100) / 100);
const pt = (p: Pt) => `${fmt(p[0])} ${fmt(p[1])}`;

/** A closed, smooth outline through the points (Catmull-Rom). */
function smooth(points: Pt[]): string {
  const n = points.length;
  const p = (i: number) => points[(i + n) % n];
  let d = `M${pt(p(0))}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    d += `C${pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${pt(p2)}`;
  }
  return `${d}Z`;
}

/** A finger: straight sides narrowing to a round tip. */
function fingerPath(tip: Pt, base: Pt, [wt, wb]: [number, number]): string {
  const len = Math.hypot(tip[0] - base[0], tip[1] - base[1]);
  const d: Pt = [(tip[0] - base[0]) / len, (tip[1] - base[1]) / len];
  const n: Pt = [-d[1], d[0]];
  const r = wt / 2;
  const k = 0.5523 * r;
  const at = (o: Pt, a: number, v: Pt): Pt => [o[0] + a * v[0], o[1] + a * v[1]];
  const s1 = at(base, wb / 2, n);
  const s2 = at(tip, r, n);
  const top = at(tip, r, d);
  const s3 = at(tip, -r, n);
  const s4 = at(base, -wb / 2, n);
  return `M${pt(s1)}L${pt(s2)}C${pt(at(s2, k, d))} ${pt(at(top, k, n))} ${pt(top)}C${pt(at(top, -k, n))} ${pt(at(s3, k, d))} ${pt(s3)}L${pt(s4)}Z`;
}

function nailOf(tip: Pt, base: Pt, wt: number): Nail {
  const len = Math.hypot(tip[0] - base[0], tip[1] - base[1]);
  const d: Pt = [(tip[0] - base[0]) / len, (tip[1] - base[1]) / len];
  return { cx: tip[0] + d[0] * wt * 0.06, cy: tip[1] + d[1] * wt * 0.06, rx: wt * 0.29, ry: wt * 0.36, angle: (Math.atan2(d[1], d[0]) * 180) / Math.PI + 90 };
}

/**
 * Both hands, in drawing units: `unit` per key width, the keyboard's top left at (x0, y0), and the
 * hands moved down by `dy` key widths (0 rests them on the home row).
 */
export function handShapes(unit: number, x0 = 0, y0 = 0, dy = 0): Hands {
  const place = (p: Pt, mirror: boolean): Pt => [x0 + (mirror ? MIRROR - p[0] : p[0]) * unit, y0 + (p[1] + dy) * unit];
  const fingers = {} as Record<Finger, string>;
  const nails = {} as Record<Finger, Nail>;
  for (const [f, s] of Object.entries(LEFT.fingers) as ['L5' | 'L4' | 'L3' | 'L2' | 'L1', FingerShape][]) {
    for (const mirror of [false, true]) {
      const id = (mirror ? `R${f[1]}` : f) as Finger;
      const tip = place(s.tip, mirror);
      const base = place(s.base, mirror);
      const w: [number, number] = [s.width[0] * unit, s.width[1] * unit];
      fingers[id] = fingerPath(tip, base, w);
      nails[id] = nailOf(tip, base, w[0]);
    }
  }
  return { palms: [smooth(LEFT.palm.map((p) => place(p, false))), smooth(LEFT.palm.map((p) => place(p, true)))], fingers, nails };
}
