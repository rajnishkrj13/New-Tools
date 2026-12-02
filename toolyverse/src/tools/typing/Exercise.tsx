'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Lang, LevelId } from '@/lib/typing/content';
import { compare, mistakesOf, statsOf, tallyOf, type CharState, type Compared, type Stats, type Tally, type WordResult } from '@/lib/typing/engine';
import type { Exam } from '@/lib/typing/exams';
import { INSCRIPT, INSCRIPT_ROWS, KEY_CAP, inscriptChar, phonetic, type HindiInput } from '@/lib/typing/layouts';

export interface Run {
  id: number;
  kind: 'test' | 'level' | 'keywords' | 'drill';
  target: string;
  /** Time limit in seconds, for a test; practice runs end when the text is typed. */
  seconds: number | null;
  lang: Lang;
  input: HindiInput;
  /** The level practised, or the difficulty of a test's text. */
  level?: LevelId;
  /** A test taken in an exam's format. */
  exam?: Exam['id'];
  /** The exercise practised, by name. */
  drill?: string;
}

type Status = 'ready' | 'running' | 'paused' | 'done';

// ---- Grouping letters for display -------------------------------------------------------------------

/** Devanagari vowel signs, nukta, halant and the anusvara family: they belong to the letter before. */
const MARK = /[ऀ-ःऺ-ॏ॑-ॗॢॣ]/;
const HALANT = '्';

/**
 * Indices of the characters drawn together. Hindi is drawn in whole syllables (a consonant with its
 * vowel sign, or a conjunct), so that colouring one part never breaks how the letters join.
 */
function groupsOf(chars: string[], lang: Lang): number[][] {
  if (lang === 'en') return chars.map((_, i) => [i]);
  const out: number[][] = [];
  chars.forEach((ch, i) => {
    if (out.length && (MARK.test(ch) || chars[i - 1] === HALANT)) out[out.length - 1].push(i);
    else out.push([i]);
  });
  return out;
}

function groupState(states: CharState[]): CharState | 'partial' {
  if (states.some((s) => s === 'wrong')) return 'wrong';
  if (states.every((s) => s === 'correct')) return 'correct';
  if (states.some((s) => s === 'missed')) return 'missed';
  return states.some((s) => s === 'correct') ? 'partial' : 'pending';
}

const TONE: Record<CharState | 'partial', string> = {
  correct: 'text-ok',
  wrong: 'text-bad bg-[color-mix(in_srgb,var(--bad)_14%,transparent)]',
  missed: 'text-bad underline decoration-dotted underline-offset-4',
  partial: 'text-ink',
  pending: 'text-ink-3',
};

/** One word of the passage; drawn again only when what was typed in it changes. */
const Word = memo(
  function Word({ w, lang, current, at }: { w: WordResult; typedKey: string; lang: Lang; current: boolean; at: number }) {
    const groups = groupsOf(w.target, lang);
    const end = current && at >= w.target.length;
    return (
      <span data-current={current || undefined}>
        {groups.map((g, gi) => {
          const st = groupState(g.map((j) => w.states[j]));
          const here = current && at >= g[0] && at <= g[g.length - 1];
          return (
            <span key={gi} className={`${TONE[st]} ${here ? 'rounded-[2px] bg-[color-mix(in_srgb,var(--signal)_18%,transparent)] shadow-[inset_0_-2px_0_var(--signal)]' : ''}`}>
              {g.map((j) => w.target[j]).join('')}
            </span>
          );
        })}
        {w.extra.length > 0 && <span className="text-bad line-through decoration-1">{w.extra.join('')}</span>}
        <span className={end ? 'shadow-[inset_0_-2px_0_var(--signal)]' : ''}> </span>
      </span>
    );
  },
  (a, b) => a.typedKey === b.typedKey && a.current === b.current && a.at === b.at && a.w.done === b.w.done && a.lang === b.lang,
);

// ---- The exercise ---------------------------------------------------------------------------------------

/** Time spent typing: what was spent before the last pause, plus the time since. */
const elapsedOf = (c: { start: number | null; spent: number }) => c.spent + (c.start != null ? performance.now() - c.start : 0);

const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function Exercise({ run, onDone, onNewText, onSettings }: { run: Run; onDone: (stats: Stats, cmp: Compared, tally: Tally) => void; onNewText: () => void; onSettings: () => void }) {
  const [typed, setTyped] = useState('');
  /** Phonetic keyboard: the Roman letters typed so far. */
  const [latin, setLatin] = useState('');
  const [errors, setErrors] = useState(0);
  const [status, setStatus] = useState<Status>('ready');
  const [ms, setMs] = useState(0);
  const [restarts, setRestarts] = useState(0);
  const [showKeys, setShowKeys] = useState(run.input === 'inscript');
  /** The device sends text without key positions (phone keyboards): the built-in layouts cannot work, so its own keyboard is used. */
  const [native, setNative] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef<{ start: number | null; spent: number }>({ start: null, spent: 0 });
  const committed = useRef('');
  /** The mistake count for the clock, which runs outside React's render. */
  const errorsRef = useRef(0);
  /** Where mistakes were made ("word:position"), corrected or not: they show which letters are weak. */
  const slips = useRef(new Set<string>());
  /** Set once the run is over: two events for one key (an IME's compositionend and input) must not end it twice. */
  const ended = useRef(false);
  const limitMs = run.seconds ? run.seconds * 1000 : null;
  const cmp = useMemo(() => compare(run.target, typed), [run.target, typed]);
  const live = statsOf(cmp, ms, errors);
  const hindi = run.lang === 'hi';
  const method = hindi && !native ? run.input : 'own';

  const finish = useCallback(
    (text: string, errs: number) => {
      if (ended.current) return;
      ended.current = true;
      const c = clock.current;
      let spent = elapsedOf(c);
      if (limitMs) spent = Math.min(spent, limitMs);
      c.spent = spent;
      c.start = null;
      setMs(spent);
      setStatus('done');
      const final = compare(run.target, text);
      onDone(statsOf(final, spent, errs), final, tallyOf(final, slips.current));
    },
    [limitMs, onDone, run.target],
  );

  // The clock: a few times a second while running; a test ends when its time is up.
  useEffect(() => {
    if (status !== 'running') return;
    const id = setInterval(() => {
      const now = elapsedOf(clock.current);
      if (limitMs && now >= limitMs) finish(committed.current, errorsRef.current);
      else setMs(now);
    }, 100);
    return () => clearInterval(id);
  }, [status, limitMs, finish]);

  // Ask before leaving the page in the middle of a test.
  useEffect(() => {
    if (status !== 'running' && status !== 'paused') return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [status]);

  useEffect(() => {
    area.current?.focus({ preventScroll: true });
  }, [restarts]);

  // Keep the word being typed on the second line of the passage.
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('[data-current]');
    const b = box.current;
    if (!el || !b) return;
    const line = parseFloat(getComputedStyle(b).lineHeight) || 36;
    const top = el.offsetTop - b.offsetTop;
    if (top > b.scrollTop + line * 1.5 || top < b.scrollTop) b.scrollTo({ top: Math.max(0, top - line), behavior: 'smooth' });
  }, [cmp.cursor.word]);

  /** The mistakes made since the text last counted, noting where they are. */
  const count = (next: string) => {
    const m = mistakesOf(run.target, committed.current, next);
    for (const s of m.spots) slips.current.add(s);
    return m.count;
  };

  /** A new version of the typed text. `settled` is false while an IME is still composing a word. */
  const apply = (next: string, settled = true) => {
    if (ended.current || status === 'done' || status === 'paused') return;
    const clean = next.replace(/[\r\n\t]+/g, ' ');
    if (status === 'ready') {
      clock.current = { start: performance.now(), spent: 0 };
      setStatus('running');
    }
    let errs = errors;
    if (settled) {
      errs += count(clean);
      committed.current = clean;
      errorsRef.current = errs;
      setErrors(errs);
    }
    setTyped(clean);
    // The end of the text ends a practice run, and a test too if someone types all of it.
    if (settled && compare(run.target, clean).complete) finish(clean, errs);
  };

  /** Phonetic: mistakes are counted when a word is finished, as the letters change while it is spelt. */
  const applyLatin = (nextLatin: string) => {
    if (ended.current || status === 'done' || status === 'paused') return;
    const next = phonetic(nextLatin);
    const wordDone = nextLatin.length > latin.length && nextLatin.endsWith(' ');
    setLatin(nextLatin);
    if (wordDone) apply(next, true);
    else {
      // Still spelling a word: show it, count its mistakes when the space comes.
      if (status === 'ready') {
        clock.current = { start: performance.now(), spent: 0 };
        setStatus('running');
      }
      setTyped(next);
      if (compare(run.target, next).complete) {
        const errs = errors + count(next);
        committed.current = next;
        errorsRef.current = errs;
        setErrors(errs);
        finish(next, errs);
      }
    }
  };

  const pause = () => {
    if (status === 'running') {
      clock.current.spent = elapsedOf(clock.current);
      clock.current.start = null;
      setMs(clock.current.spent);
      setStatus('paused');
    } else if (status === 'paused') {
      clock.current.start = performance.now();
      setStatus('running');
      requestAnimationFrame(() => area.current?.focus());
    }
  };

  const restart = () => {
    clock.current = { start: null, spent: 0 };
    committed.current = '';
    errorsRef.current = 0;
    slips.current = new Set();
    ended.current = false;
    setTyped('');
    setLatin('');
    setErrors(0);
    setMs(0);
    setStatus('ready');
    setRestarts((n) => n + 1);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      pause();
      return;
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      restart();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || status === 'done' || status === 'paused') return;
    if (method === 'inscript') {
      // The box ignores ordinary typing here, so every key that types is handled.
      const ch = e.key === ' ' ? ' ' : inscriptChar(e.code, e.shiftKey);
      if (e.key === 'Backspace') {
        e.preventDefault();
        apply(Array.from(typed).slice(0, -1).join(''));
      } else if (ch) {
        e.preventDefault();
        apply(typed + ch);
      } else if (e.key.length === 1) e.preventDefault();
    } else if (method === 'phonetic') {
      if (e.key === 'Backspace') {
        e.preventDefault();
        applyLatin(latin.slice(0, -1));
      } else if (e.key.length === 1) {
        e.preventDefault();
        applyLatin(latin + e.key);
      }
    }
  };

  const remaining = limitMs ? Math.max(0, (limitMs - ms) / 1000) : null;
  const pct = limitMs ? Math.min(100, (ms / limitMs) * 100) : (cmp.wordsTyped / Math.max(1, cmp.words.length)) * 100;
  const next = nextChar(cmp);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="label" role="status">
          {status === 'ready' && (hindi ? 'Start typing in the box below: the timer starts with your first letter.' : 'Start typing in the box below: the timer starts with your first key.')}
          {status === 'running' && (limitMs ? 'Typing… Esc pauses' : 'Typing… the run ends when the text is done. Esc pauses')}
          {status === 'paused' && 'Paused. Press Esc or Resume to carry on.'}
          {status === 'done' && 'Finished'}
        </p>
        <p className="display text-[2rem] tabular-nums leading-none" aria-label={remaining != null ? 'Time left' : 'Time'}>
          {fmtTime(remaining ?? ms / 1000)}
        </p>
      </div>
      <div className="mt-2 h-1 bg-paper-2" aria-hidden="true">
        <div className="h-1 bg-signal transition-[width] duration-200" style={{ width: `${pct}%` }} />
      </div>

      <div
        ref={box}
        lang={run.lang}
        aria-label="Text to type"
        className={`relative mt-4 h-[9.6rem] overflow-y-auto overflow-x-hidden border border-rule bg-card px-4 py-2 text-[1.32rem] leading-[2.4rem] break-words select-none sm:text-[1.45rem] ${hindi ? '' : 'font-mono tracking-tight'}`}
        onClick={() => area.current?.focus()}
      >
        {cmp.words.map((w, i) => (
          <Word key={i} w={w} typedKey={w.typed.join('')} lang={run.lang} current={i === cmp.cursor.word && status !== 'done'} at={i === cmp.cursor.word ? cmp.cursor.char : -1} />
        ))}
        {status === 'paused' && (
          <button type="button" className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--card)_88%,transparent)] text-[1rem] font-medium" onClick={pause}>
            Paused · click or press Esc to resume
          </button>
        )}
      </div>

      <label htmlFor={`type-${run.id}`} className="sr-only">
        Type the text here
      </label>
      <textarea
        id={`type-${run.id}`}
        ref={area}
        lang={run.lang}
        value={typed}
        rows={2}
        readOnly={status === 'done' || status === 'paused'}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder={hindi ? (method === 'phonetic' ? 'Type in Roman letters: namaste → नमस्ते' : method === 'inscript' ? 'Type with the InScript keys' : 'यहाँ टाइप करें') : 'Type here'}
        className={`field mt-3 resize-none text-[1.1rem] leading-relaxed ${hindi ? '' : 'font-mono'}`}
        onKeyDown={onKeyDown}
        onChange={(e) => {
          // Text arriving here in a built-in layout means the keyboard gave no key positions.
          if (method !== 'own') setNative(true);
          const composing = (e.nativeEvent as InputEvent).isComposing;
          apply(e.target.value, !composing);
        }}
        onCompositionEnd={(e) => {
          if (method === 'own' || native) apply(e.currentTarget.value, true);
        }}
        onPaste={(e) => e.preventDefault()}
        onDrop={(e) => e.preventDefault()}
        onSelect={(e) => {
          // Typing goes on at the end only: no editing in the middle.
          const t = e.currentTarget;
          if (t.selectionStart !== t.value.length || t.selectionEnd !== t.value.length) t.setSelectionRange(t.value.length, t.value.length);
        }}
      />
      {native && <p className="mt-1 text-[0.85rem] text-warn">This keyboard does not send key positions, so the built-in {run.input === 'inscript' ? 'InScript' : 'phonetic'} layout cannot be used: your own keyboard is used instead. Switch it to Hindi.</p>}
      {method === 'phonetic' && latin && (
        <p className="mt-1 truncate font-mono text-[0.85rem] text-ink-3">
          Roman letters: {latin.split(' ').slice(-3).join(' ')}
        </p>
      )}

      <dl className="mt-4 grid grid-cols-3 gap-x-4 gap-y-3 border-y border-rule py-3 sm:grid-cols-5 lg:grid-cols-9">
        {(
          [
            ['Net WPM', Math.round(live.netWpm)],
            ['Gross WPM', Math.round(live.grossWpm)],
            ['CPM', Math.round(live.cpm)],
            ['Accuracy', `${Math.round(live.accuracy)}%`],
            ['Correct', live.correct],
            ['Incorrect', live.incorrect],
            ['Errors', live.errors],
            ['Words', live.words],
            [remaining != null ? 'Time left' : 'Time', fmtTime(remaining ?? ms / 1000)],
          ] as [string, string | number][]
        ).map(([k, v]) => (
          <div key={k}>
            <dt className="label">{k}</dt>
            <dd className="font-mono text-[1.15rem] tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {(status === 'running' || status === 'paused') && (
          <button type="button" className="btn" onClick={pause}>
            {status === 'paused' ? 'Resume' : 'Pause'}
          </button>
        )}
        {status === 'running' && !limitMs && (
          <button type="button" className="btn btn-ghost" onClick={() => finish(typed, errors)}>
            Finish now
          </button>
        )}
        {status === 'running' && limitMs && (
          <button type="button" className="btn btn-ghost" onClick={() => finish(typed, errors)}>
            Stop the test
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={restart}>
          Restart
        </button>
        <button type="button" className="btn btn-ghost" onClick={onNewText}>
          New text
        </button>
        <button type="button" className="btn btn-ghost" onClick={onSettings}>
          Settings
        </button>
        {hindi && (
          <button type="button" className="ml-auto text-[0.88rem] underline" aria-expanded={showKeys} onClick={() => setShowKeys(!showKeys)}>
            {showKeys ? 'Hide' : 'Show'} the InScript keyboard
          </button>
        )}
      </div>
      <p className="mt-2 text-[0.8rem] text-ink-3">Shortcuts: Esc pauses or resumes · Ctrl + Enter restarts. Paste is turned off.</p>
      {hindi && showKeys && <InscriptKeys next={next} />}
    </div>
  );
}

/** The character to type next, for the on-screen keyboard. */
function nextChar(c: Compared): string | null {
  const w = c.words[c.cursor.word];
  if (!w) return null;
  if (c.cursor.char < w.target.length) return w.target[c.cursor.char];
  return c.cursor.word < c.words.length - 1 ? ' ' : null;
}

const KEY_OF = new Map<string, { code: string; shift: boolean }>();
for (const [code, [a, b]] of Object.entries(INSCRIPT)) {
  if ([...a].length === 1 && !KEY_OF.has(a)) KEY_OF.set(a, { code, shift: false });
  if ([...b].length === 1 && !KEY_OF.has(b)) KEY_OF.set(b, { code, shift: true });
}

/** The InScript layout, with the key for the next character lit up. */
export function InscriptKeys({ next }: { next: string | null }) {
  const want = next ? KEY_OF.get(next) : undefined;
  return (
    <figure className="mt-4 overflow-x-auto" lang="hi">
      <div className="inline-flex min-w-[640px] flex-col gap-1">
        {INSCRIPT_ROWS.map((row, r) => (
          <div key={r} className="flex gap-1" style={{ paddingLeft: `${r * 0.9}rem` }}>
            {row.map((code) => {
              const [plain, shifted] = INSCRIPT[code];
              const hit = want?.code === code;
              return (
                <div key={code} className={`grid h-12 w-11 grid-rows-2 border px-1 text-[0.95rem] leading-none ${hit ? 'border-signal bg-[color-mix(in_srgb,var(--signal)_16%,var(--card))]' : 'border-rule bg-card'}`}>
                  <span className="flex items-start justify-between pt-1">
                    <span className="font-mono text-[0.65rem] text-ink-3">{KEY_CAP[code]}</span>
                    <span className={hit && want?.shift ? 'font-semibold text-signal' : 'text-ink-3'}>{shifted}</span>
                  </span>
                  <span className={`self-end pb-1 text-center ${hit && !want?.shift ? 'font-semibold text-signal' : ''}`}>{plain}</span>
                </div>
              );
            })}
          </div>
        ))}
        <div className="flex gap-1 pl-[3.6rem]">
          <div className={`h-9 w-[22rem] border text-center text-[0.75rem] leading-9 ${want?.code === undefined && next === ' ' ? 'border-signal' : 'border-rule'} bg-card`}>Space</div>
        </div>
      </div>
      <figcaption className="mt-1 text-[0.8rem] text-ink-3">
        InScript layout: the lower letter without Shift, the upper with Shift.{want?.shift ? ' Hold Shift for the next letter.' : ''} A conjunct is a consonant, the halant (्, the D key) and the next consonant.
      </figcaption>
    </figure>
  );
}
