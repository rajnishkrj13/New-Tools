'use client';

import { memo } from 'react';
import { FINGERS, FINGER_NAME, HOME_KEY, KEYBOARD, KEY_NAME, QWERTY, colourOf, fingersFor, handShapes, keyFor, shiftFor, type Finger } from '@/lib/typing/fingers';
import { INSCRIPT, KEY_CAP } from '@/lib/typing/layouts';
import { showChar } from '@/lib/typing/progress';

export type Layout = 'qwerty' | 'inscript';

/** Drawing units per key width. */
const U = 40;
const GAP = 4;
/** The hands sit below the keyboard, each fingertip just under its home key, so no key is hidden. */
const DY = 2.7;
const HEIGHT = 8.3 * U;
const HANDS = handShapes(U, 0, 0, DY);
const HOMES = new Set(Object.values(HOME_KEY));

/** Every key with its row and its left edge, in key widths. */
const KEYS = KEYBOARD.flatMap((row, r) => {
  let x = 0;
  return row.map(([code, w]) => {
    const k = { code, r, x, w };
    x += w;
    return k;
  });
});

const tint = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, var(--card))`;

/**
 * The keyboard with each key in the colour of the finger that types it, and two hands under it
 * with the finger for the next character lit up (and the little finger holding Shift, when needed).
 */
export const FingerKeyboard = memo(function FingerKeyboard({ layout, next }: { layout: Layout; next: string | null }) {
  const hindi = layout === 'inscript';
  // Hindi text can hold Latin digits and punctuation: those are typed as on an English keyboard.
  const press = next ? (keyFor(next, hindi ? INSCRIPT : QWERTY) ?? keyFor(next, QWERTY)) : undefined;
  const fingers = press ? fingersFor(press.code) : [];
  const shift = press?.shift ? shiftFor(press.code) : undefined;
  const shiftFinger: Finger | undefined = shift === 'ShiftLeft' ? 'L5' : shift === 'ShiftRight' ? 'R5' : undefined;
  const lit = new Set<Finger>(shiftFinger ? [...fingers, shiftFinger] : fingers);
  const target = new Set([press?.code, shift].filter(Boolean));

  let hint = '';
  if (press && next) {
    const cap = press.code === 'Space' ? 'Space' : KEY_CAP[press.code];
    // The character itself, when the key cap does not already show it: ि on F, : on ;.
    const same = press.code === 'Space' || (hindi ? next === cap : next.toUpperCase() === cap);
    const shown = same ? '' : ` (${showChar(next)})`;
    const who = press.code === 'Space' ? 'either thumb' : FINGER_NAME[fingers[0]];
    hint = `Next key: ${press.shift ? 'Shift + ' : ''}${cap}${shown} · ${who}${shiftFinger ? ` · hold Shift with the ${FINGER_NAME[shiftFinger]}` : ''}`;
  }

  return (
    <figure className="mt-4 max-w-[680px]">
      <p className="min-h-[1.5em] text-[0.92rem]">{hint}</p>
      <svg viewBox={`0 0 ${15 * U} ${HEIGHT}`} className="mt-1 block h-auto w-full" aria-hidden="true">
        {KEYS.map(({ code, r, x, w }) => {
          const f = fingersFor(code)[0];
          const c = f ? colourOf(f) : 'var(--ink-3)';
          const on = target.has(code);
          const kx = x * U + GAP / 2;
          const ky = r * U + GAP / 2;
          const kw = w * U - GAP;
          const kh = U - GAP;
          const cx = kx + kw / 2;
          const name = KEY_NAME[code];
          const [plain, shifted] = (hindi ? INSCRIPT[code] : QWERTY[code]) ?? ['', ''];
          const letter = !hindi && code.startsWith('Key');
          return (
            <g key={code}>
              <rect
                x={kx}
                y={ky}
                width={kw}
                height={kh}
                rx={5}
                style={{ fill: on ? tint(c, 55) : tint(c, f ? 20 : 6), stroke: on ? 'var(--signal)' : tint(c, HOMES.has(code) ? 90 : 50) }}
                strokeWidth={on ? 2.6 : HOMES.has(code) ? 1.8 : 1}
              />
              {name ? (
                <text x={code === 'Space' ? 6.75 * U : cx} y={ky + kh / 2 + 3.5} textAnchor="middle" fontSize={10} style={{ fill: 'var(--ink-3)' }}>
                  {name}
                </text>
              ) : hindi ? (
                <>
                  <text x={kx + 4} y={ky + 10} fontSize={8} className="font-mono" style={{ fill: 'var(--ink-3)' }}>
                    {KEY_CAP[code]}
                  </text>
                  <text x={kx + kw - 4} y={ky + 13} textAnchor="end" fontSize={10.5} style={{ fill: on && press?.shift ? 'var(--signal)' : 'var(--typing)' }}>
                    {shifted}
                  </text>
                  <text x={cx} y={ky + kh - 7} textAnchor="middle" fontSize={16} style={{ fill: on && !press?.shift ? 'var(--signal)' : 'var(--ink)' }}>
                    {plain}
                  </text>
                </>
              ) : (
                <>
                  <text x={cx} y={ky + kh / 2 + 5.5} textAnchor="middle" fontSize={15} fontWeight={600} style={{ fill: on ? 'var(--signal)' : 'var(--ink)' }}>
                    {letter ? shifted : plain}
                  </text>
                  {!letter && (
                    <text x={kx + kw - 4} y={ky + 11} textAnchor="end" fontSize={9} style={{ fill: 'var(--ink-3)' }}>
                      {shifted}
                    </text>
                  )}
                </>
              )}
            </g>
          );
        })}
        <g style={{ fill: 'var(--ink-3)', stroke: 'var(--ink-3)' }} strokeWidth={2.4} strokeLinejoin="round">
          {[...HANDS.palms, ...FINGERS.map((f) => HANDS.fingers[f])].map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        {HANDS.palms.map((d, i) => (
          <path key={i} d={d} style={{ fill: 'var(--card)' }} />
        ))}
        {FINGERS.map((f) => {
          const c = colourOf(f);
          const n = HANDS.nails[f];
          const on = lit.has(f);
          return (
            <g key={f}>
              <path d={HANDS.fingers[f]} style={{ fill: on ? c : tint(c, 28) }} />
              <ellipse cx={n.cx} cy={n.cy} rx={n.rx} ry={n.ry} transform={`rotate(${n.angle.toFixed(1)} ${n.cx} ${n.cy})`} style={{ fill: tint(c, on ? 30 : 8) }} />
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-[0.8rem] text-ink-3">
        Each key is in the colour of the finger that types it. Rest your fingers on the home row ({hindi ? 'ो े ् ि and र क त च' : 'A S D F and J K L ;'}) and return there after every key.
        {hindi && ' InScript: the lower letter without Shift, the upper with Shift. A conjunct is a consonant, the halant (्, the D key) and the next consonant.'}
      </figcaption>
    </figure>
  );
});
