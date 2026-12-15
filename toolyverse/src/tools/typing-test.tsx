'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { LEVELS, drillText, keywordText, levelById, levelText, loadTexts, parseKeywords, testText, weakText, type KeywordMode, type Lang, type Level, type LevelId, type Texts } from '@/lib/typing/content';
import type { Compared, Stats, Tally } from '@/lib/typing/engine';
import { EXAMS, examById, needText, type Exam } from '@/lib/typing/exams';
import type { HindiInput } from '@/lib/typing/layouts';
import { addSession, mistyped, passes, progressSnapshot, recordChars, recordKeywords, recordLevel, serverProgress, sessionOf, showChar, subscribeProgress, unlocked, updateProgress, weakChars, type Progress } from '@/lib/typing/progress';
import { Bench, Notice, Segmented, type ToolProps } from './kit';
import { Dashboard } from './typing/Dashboard';
import { Exercise, type Run } from './typing/Exercise';
import { Results, type Done } from './typing/Results';

type Tab = 'test' | 'levels' | 'drills' | 'keywords' | 'progress';
const TABS: { value: Tab; label: string }[] = [
  { value: 'test', label: 'Typing test' },
  { value: 'levels', label: 'Practice by level' },
  { value: 'drills', label: 'Exercises' },
  { value: 'keywords', label: 'Keyword practice' },
  { value: 'progress', label: 'My progress' },
];
const DURATIONS = [1, 2, 5, 10, 15];
type ExamId = Exam['id'];
/** What a run is besides its kind, text and time. */
type RunOptions = { level?: LevelId; lang?: Lang; exam?: ExamId; drill?: string };
const isTab = (v?: string): v is Tab => TABS.some((t) => t.value === v);

const HINDI_HELP: Record<HindiInput, React.ReactNode> = {
  own: (
    <>
      Type with your device’s Hindi keyboard: Gboard or SwiftKey on Android, the Hindi keyboard on an iPhone, or Windows Hindi (InScript) and Google Input Tools on a computer. A Remington (GAIL) keyboard program works here too. <Link href="/how-to-type-in-hindi">How to turn on a Hindi keyboard</Link>.
    </>
  ),
  inscript: <>Built in, nothing to install: the standard InScript layout on a physical keyboard. The keyboard below the text shows which key comes next and which finger types it. On a phone, choose “My keyboard” instead.</>,
  phonetic: (
    <>
      Built in: type Hindi in Roman letters, as it is written. <span lang="hi">namaste → नमस्ते, kyaa → क्या, hiMdii → हिंदी</span>. Type the vowel that is written: <span lang="hi">laRakaa → लड़का</span>. Long vowels are doubled (aa, ii, uu); T, D, N and Sh are ट, ड, ण and ष; M is ं and .N is ँ. <Link href="/how-to-type-in-hindi">The full scheme</Link>.
    </>
  ),
};

export default function TypingTest(props: ToolProps) {
  const preset = props.preset ?? {};
  const presetMinutes = Number(preset.minutes);
  const presetExam = examById(preset.exam);
  const [lang, setLang] = useState<Lang>(preset.lang === 'hi' ? 'hi' : 'en');
  const [tab, setTab] = useState<Tab>(isTab(preset.tab) ? preset.tab : 'test');
  const [input, setInput] = useState<HindiInput>(preset.input === 'inscript' || preset.input === 'phonetic' ? preset.input : 'own');
  const [minutes, setMinutes] = useState(presetMinutes >= 1 && presetMinutes <= 60 ? presetMinutes : 1);
  const [customTime, setCustomTime] = useState(!DURATIONS.includes(minutes));
  /** Exam aspirants practise passages, as the exams use. */
  const [difficulty, setDifficulty] = useState<LevelId>(levelById(preset.level ?? '')?.id ?? (presetExam ? 'expert' : 'intermediate'));
  const [examId, setExamId] = useState<ExamId | ''>(presetExam?.id ?? '');
  /** The exam format applies only in a language the exam is typed in. */
  const exam = examById(examId);
  const examHere = exam?.langs.includes(lang) ? exam : undefined;
  const [texts, setTexts] = useState<Partial<Record<Lang, Texts>>>({});
  const [failed, setFailed] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const progress = useSyncExternalStore(subscribeProgress, progressSnapshot, serverProgress);
  const seq = useRef(0);
  /** Makes a new text with the settings of the last run. */
  const again = useRef<() => void>(() => undefined);
  const t = texts[lang];

  // The practice texts of a language load the first time it is chosen.
  useEffect(() => {
    if (texts[lang]) return;
    let alive = true;
    loadTexts(lang)
      .then((x) => alive && setTexts((c) => ({ ...c, [lang]: x })))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [lang, texts]);

  const begin = (kind: Run['kind'], target: string, seconds: number | null, o: RunOptions = {}) => {
    if (!target) return;
    const l = o.lang ?? lang;
    seq.current += 1;
    setDone(null);
    setRun({ id: seq.current, kind, target, seconds, lang: l, input: l === 'hi' ? input : 'own', ...(o.level ? { level: o.level } : {}), ...(o.exam ? { exam: o.exam } : {}), ...(o.drill ? { drill: o.drill } : {}) });
  };

  const startTest = () => {
    if (!t) return;
    const m = examHere ? examHere.minutes : minutes;
    const make = () => begin('test', testText(t, difficulty, m), m * 60, { level: difficulty, exam: examHere?.id });
    again.current = make;
    make();
  };
  const startLevel = (l: Level) => {
    if (!t) return;
    const make = () => begin('level', levelText(t, l.id), null, { level: l.id });
    again.current = make;
    make();
  };
  const startKeywords = (list: string[], mode: KeywordMode, times: number, l: Lang = lang) => {
    const make = () => begin('keywords', keywordText(list, mode, times), null, { lang: l });
    again.current = make;
    make();
  };
  /** An exercise; each "New text" draws its words again. */
  const startDrill = (name: string, text: () => string, l: Lang = lang) => {
    const make = () => begin('drill', text(), null, { drill: name, lang: l });
    again.current = make;
    make();
  };
  const startWeak = (l: Lang, letters: string[]) => {
    const tx = texts[l];
    if (!tx) return;
    startDrill('Weak letters', () => weakText(tx, letters), l);
  };

  const onDone = useCallback(
    (stats: Stats, cmp: Compared, tally: Tally) => {
      if (!run) return;
      const level = run.kind === 'level' && run.level ? levelById(run.level) : undefined;
      let passed = false;
      let opened: Level | undefined;
      if (level) {
        passed = passes(level, run.lang, stats);
        const next = LEVELS[LEVELS.findIndex((x) => x.id === level.id) + 1];
        if (passed && next && !unlocked(progressSnapshot(), run.lang, LEVELS, next.id)) opened = next;
      }
      setDone({ run, stats, cmp, tally, level, passed, opened });
      // Saved once, now that the run is over.
      updateProgress((p) => {
        let q = p;
        if (stats.seconds >= 5 && stats.typed >= 5) q = addSession(q, sessionOf(run.lang, run.kind, stats, run.level));
        if (stats.typed >= 5) q = recordChars(q, run.lang, tally);
        if (level) q = recordLevel(q, run.lang, level, stats);
        if (run.kind === 'keywords') {
          const typedWords = cmp.words.filter((w, i) => w.done || (cmp.complete && i === cmp.words.length - 1));
          q = recordKeywords(q, run.lang, typedWords.map((w) => ({ word: w.target.join(''), ok: w.ok })));
        }
        return q;
      });
    },
    [run],
  );
  const newText = useCallback(() => again.current(), []);
  const toSettings = useCallback(() => {
    setRun(null);
    setDone(null);
  }, []);

  const switchLang = (l: Lang) => {
    setLang(l);
    setRun(null);
    setDone(null);
  };

  return (
    <Bench>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Language"
          value={lang}
          onChange={switchLang}
          options={[
            { value: 'en', label: 'English' },
            { value: 'hi', label: 'हिंदी Hindi' },
          ]}
        />
        <Segmented
          label="Mode"
          value={tab}
          onChange={(v) => {
            setTab(v);
            setRun(null);
            setDone(null);
          }}
          options={TABS}
        />
      </div>

      {lang === 'hi' && tab !== 'progress' && !run && (
        <div className="mt-4 border border-rule bg-card p-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="label">Hindi keyboard</span>
            <Segmented
              label="Hindi keyboard"
              value={input}
              onChange={setInput}
              options={[
                { value: 'own', label: 'My keyboard' },
                { value: 'inscript', label: 'InScript (built in)' },
                { value: 'phonetic', label: 'Phonetic (built in)' },
              ]}
            />
          </div>
          <p className="mt-2 text-[0.88rem] text-ink-2">{HINDI_HELP[input]}</p>
        </div>
      )}

      {failed && <Notice tone="bad">The practice texts could not be loaded. Check your connection and reload the page.</Notice>}

      <div className="mt-5">
        {run ? (
          done ? (
            <Results done={done} onAgain={() => begin(run.kind, run.target, run.seconds, run)} onNewText={newText} onSettings={toSettings} />
          ) : (
            <Exercise key={run.id} run={run} onDone={onDone} onNewText={newText} onSettings={toSettings} />
          )
        ) : tab === 'test' ? (
          <TestSetup
            lang={lang}
            ready={!!t}
            minutes={minutes}
            setMinutes={setMinutes}
            customTime={customTime}
            setCustomTime={setCustomTime}
            difficulty={difficulty}
            setDifficulty={setDifficulty}
            examId={examId}
            setExamId={setExamId}
            onStart={startTest}
          />
        ) : tab === 'levels' ? (
          <Levels lang={lang} ready={!!t} progress={progress} highlight={preset.level} onStart={startLevel} />
        ) : tab === 'drills' ? (
          t ? (
            <Drills key={lang} texts={t} progress={progress} onStart={(name, text) => startDrill(name, text)} onWeak={(letters) => startWeak(lang, letters)} />
          ) : (
            <p className="label">Loading the exercises…</p>
          )
        ) : tab === 'keywords' ? (
          t ? (
            <Keywords key={lang} texts={t} progress={progress} onStart={startKeywords} />
          ) : (
            <p className="label">Loading the word lists…</p>
          )
        ) : (
          <Dashboard
            progress={progress}
            onPractise={(l, words) => {
              setLang(l);
              setTab('keywords');
              startKeywords(words, 'repeat', 3, l);
            }}
            onLetters={(l) => {
              // The exercises tab of that language shows the weak letters, ready to start.
              setLang(l);
              setTab('drills');
            }}
          />
        )}
      </div>
    </Bench>
  );
}

// ---- Setting up a test ----------------------------------------------------------------------------

function TestSetup(p: {
  lang: Lang;
  ready: boolean;
  minutes: number;
  setMinutes: (m: number) => void;
  customTime: boolean;
  setCustomTime: (b: boolean) => void;
  difficulty: LevelId;
  setDifficulty: (l: LevelId) => void;
  examId: ExamId | '';
  setExamId: (e: ExamId | '') => void;
  onStart: () => void;
}) {
  const exam = examById(p.examId);
  const examHere = exam?.langs.includes(p.lang) ? exam : undefined;
  const minutes = examHere ? examHere.minutes : p.minutes;
  return (
    <div>
      <div className="mb-5 border border-rule bg-card p-3">
        <label className="flex flex-wrap items-center gap-3">
          <span className="label">Exam format</span>
          <select
            className="field !w-auto max-w-full"
            value={p.examId}
            onChange={(e) => {
              const v = e.target.value as ExamId | '';
              p.setExamId(v);
              // The exams use passages of ordinary prose.
              if (v) p.setDifficulty('expert');
            }}
          >
            <option value="">None: choose the time yourself</option>
            {EXAMS.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        {exam &&
          (examHere ? (
            <p className="mt-2 text-[0.88rem] text-ink-2">
              {examHere.minutes} minutes on a passage, as in the exam. To qualify you need {needText(examHere, p.lang)}. The result says whether you reached it; check the current notice for the exam’s other rules.
            </p>
          ) : (
            <p className="mt-2 text-[0.88rem] text-warn">
              The {exam.name} is typed in {exam.langs.map((l) => (l === 'en' ? 'English' : 'Hindi')).join(' or ')} only. Switch the language, or this runs as an ordinary test.
            </p>
          ))}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <span className="label mb-1 block">Duration</span>
          {examHere ? (
            <p className="py-2 text-[0.95rem]">{examHere.minutes} minutes, as in the exam</p>
          ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Duration"
              value={p.customTime ? 'custom' : String(p.minutes)}
              onChange={(v) => {
                if (v === 'custom') p.setCustomTime(true);
                else {
                  p.setCustomTime(false);
                  p.setMinutes(Number(v));
                }
              }}
              options={[...DURATIONS.map((m) => ({ value: String(m), label: `${m} min` })), { value: 'custom', label: 'Custom' }]}
            />
            {p.customTime && (
              <label className="flex items-center gap-2 text-[0.92rem]">
                <input
                  className="field !w-20 !py-1.5"
                  type="number"
                  min={1}
                  max={60}
                  value={p.minutes}
                  onChange={(e) => p.setMinutes(Math.max(1, Math.min(60, Math.round(Number(e.target.value) || 1))))}
                />
                minutes
              </label>
            )}
          </div>
          )}
        </div>
        <label className="block">
          <span className="label mb-1 block">Text</span>
          <select className="field" value={p.difficulty} onChange={(e) => p.setDifficulty(e.target.value as LevelId)}>
            {LEVELS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}: {l.what.en}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" className="btn" disabled={!p.ready} onClick={p.onStart}>
          {p.ready ? `Start the ${minutes}-minute ${examHere ? `${examHere.short} ` : ''}${p.lang === 'hi' ? 'Hindi' : 'English'} test` : 'Loading the texts…'}
        </button>
        <span className="text-[0.88rem] text-ink-3">The timer starts with your first key. Nothing is uploaded: the test runs in your browser.</span>
      </div>
    </div>
  );
}

// ---- Levels --------------------------------------------------------------------------------------

function Levels({ lang, ready, progress, highlight, onStart }: { lang: Lang; ready: boolean; progress: Progress; highlight?: string; onStart: (l: Level) => void }) {
  return (
    <div>
      <p className="mb-3 text-[0.92rem] text-ink-2">
        Six levels from Beginner to Professional. Pass a level by finishing its text at the speed and accuracy shown, and the next one opens. Every level can also be practised freely at any time.
      </p>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {LEVELS.map((l, i) => {
          const rec = progress.levels[lang][l.id];
          const open = unlocked(progress, lang, LEVELS, l.id);
          return (
            <li key={l.id} className={`flex flex-col border bg-card p-4 ${highlight === l.id ? 'border-ink' : 'border-rule'}`}>
              <p className="flex items-baseline justify-between gap-2 max-[18rem]:flex-wrap max-[18rem]:gap-y-0">
                <span className="display text-[1.25rem]">
                  <span className="text-ink-3">{i + 1}.</span> {l.name}
                </span>
                <span className={`label ${rec?.passed ? '!text-ok' : open ? '' : ''}`}>{rec?.passed ? '✓ Passed' : open ? 'Open' : 'Locked'}</span>
              </p>
              <p className="mt-1 text-[0.9rem] text-ink-2" lang={lang}>
                {l.what[lang]}
              </p>
              <p className="mt-2 font-mono text-[0.85rem]">
                Target: {l.wpm[lang]} WPM · {l.accuracy}% accuracy
              </p>
              {rec && <p className="font-mono text-[0.85rem] text-ink-3">Your best: {Math.round(rec.bestWpm)} WPM · {Math.round(rec.bestAccuracy)}%</p>}
              <div className="mt-auto pt-3">
                <button type="button" className={open ? 'btn !min-h-9' : 'btn btn-ghost !min-h-9'} disabled={!ready} onClick={() => onStart(l)}>
                  {open ? (rec?.passed ? 'Practise again' : 'Start') : 'Practise anyway'}
                </button>
                {!open && <p className="mt-1 text-[0.8rem] text-ink-3">Pass {LEVELS[i - 1].name} to open it, or practise it freely now.</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ---- Exercises -----------------------------------------------------------------------------------

function Drills({ texts, progress, onStart, onWeak }: { texts: Texts; progress: Progress; onStart: (name: string, text: () => string) => void; onWeak: (letters: string[]) => void }) {
  const lang = texts.lang;
  const weak = weakChars(progress, lang, 6);
  return (
    <div>
      <p className="mb-3 text-[0.92rem] text-ink-2">
        Short exercises on one group of keys at a time: about 40 words, ending when they are typed. “New text” shuffles the words again. The keyboard under the text shows which finger types each key, and the <Link href="/typing-finger-chart">typing finger chart</Link> where your hands go.
      </p>
      <div className="mb-4 border border-rule bg-card p-4">
        <p className="label">Your weak letters</p>
        {weak.length ? (
          <>
            <p className="mt-2 flex flex-wrap gap-1.5" lang={lang}>
              {weak.map((w) => (
                <span key={w.char} className="border border-rule px-1.5 font-mono" title={`${w.wrong} wrong of ${w.tries}`}>
                  {showChar(w.char)} <span className="text-ink-3">{Math.round(w.rate * 100)}% wrong</span>
                </span>
              ))}
            </p>
            <button type="button" className="btn mt-3 !min-h-9" onClick={() => onWeak(weak.map((w) => w.char))}>
              Practise these letters
            </button>
            <p className="mt-1 text-[0.8rem] text-ink-3">From the practice saved in this browser: how often each was typed wrong, counting mistakes you corrected. The exercise is made of words that contain them.</p>
          </>
        ) : (
          <p className="mt-1 text-[0.88rem] text-ink-3">Take a test or two: the letters you mistype most often then collect here, with an exercise made of words that contain them.</p>
        )}
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {texts.drills.map((d) => (
          <li key={d.id} className="flex min-w-0 flex-col border border-rule bg-card p-4">
            <p className="display text-[1.2rem]" lang={lang}>
              {d.name}
            </p>
            <p className="mt-1 text-[0.9rem] text-ink-2" lang={lang}>
              {d.what}
            </p>
            <p className="mt-2 truncate font-mono text-[0.85rem] text-ink-3" lang={lang}>
              {d.words.slice(0, 8).join(' ')} …
            </p>
            <div className="mt-auto pt-3">
              <button type="button" className="btn !min-h-9" onClick={() => onStart(d.name, () => drillText(d.words))}>
                Start
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---- Keywords ------------------------------------------------------------------------------------

function Keywords({ texts, progress, onStart }: { texts: Texts; progress: Progress; onStart: (list: string[], mode: KeywordMode, times: number) => void }) {
  const lang = texts.lang;
  const categories = useMemo(() => {
    const c: Record<string, string[]> = { ...texts.keywords };
    if (texts.tricky.length) c['Frequently misspelled'] = texts.tricky;
    return c;
  }, [texts]);
  const names = Object.keys(categories);
  const [category, setCategory] = useState(names[0]);
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [custom, setCustom] = useState('');
  const [mode, setMode] = useState<KeywordMode>('shuffle');
  const [times, setTimes] = useState(2);
  const q = search.trim().toLowerCase();
  // A search looks through every category.
  const shown = q ? [...new Set(Object.values(categories).flat())].filter((w) => w.toLowerCase().includes(q)) : categories[category] ?? [];
  const own = parseKeywords(custom);
  const list = [...new Set([...picked, ...own])];
  const toPractise = list.length ? list : shown;
  const worst = mistyped(progress, lang, 12);
  const toggle = (w: string) => setPicked((p) => (p.includes(w) ? p.filter((x) => x !== w) : [...p, w]));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[1fr_300px]">
      <div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Keyword categories">
          {names.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={!q && category === n}
              onClick={() => {
                setCategory(n);
                setSearch('');
              }}
              className={`border px-2.5 py-1 text-[0.88rem] max-lg:min-h-11 ${!q && category === n ? 'border-ink bg-ink text-paper' : 'border-rule bg-card hover:border-ink'}`}
            >
              {n.replace('Hindi Vocabulary: ', '')}
            </button>
          ))}
        </div>
        <input className="field mt-3" type="search" placeholder={lang === 'hi' ? 'Search keywords, e.g. भुगतान' : 'Search keywords, e.g. invoice'} aria-label="Search keywords" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="mt-3 flex flex-wrap gap-1.5" lang={lang}>
          {shown.length === 0 && <p className="text-[0.9rem] text-ink-3">No keyword matches “{search}”. Add it below to practise it.</p>}
          {shown.map((w) => (
            <button
              key={w}
              type="button"
              aria-pressed={picked.includes(w)}
              onClick={() => toggle(w)}
              className={`border px-2 py-1 text-[0.92rem] max-lg:min-h-11 ${picked.includes(w) ? 'border-signal bg-[color-mix(in_srgb,var(--signal)_12%,var(--card))]' : 'border-rule bg-card hover:border-ink'}`}
            >
              {w}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-3 text-[0.88rem]">
          <button type="button" className="underline" onClick={() => setPicked([...new Set([...picked, ...shown])])}>
            Select all shown
          </button>
          {picked.length > 0 && (
            <button type="button" className="underline" onClick={() => setPicked([])}>
              Clear selection ({picked.length})
            </button>
          )}
        </div>
        <label className="mt-4 block">
          <span className="label mb-1 block">Your own keywords (optional)</span>
          <textarea className="field min-h-[70px]" lang={lang} placeholder={lang === 'hi' ? 'शब्द, अल्पविराम या स्पेस से अलग करें' : 'Separate with spaces or commas: invoice, ledger, reconciliation'} value={custom} onChange={(e) => setCustom(e.target.value)} />
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Segmented
            label="How to practise"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'shuffle', label: 'Each word' },
              { value: 'repeat', label: 'Repeated' },
              { value: 'combine', label: 'Combinations' },
            ]}
          />
          <label className="flex items-center gap-2 text-[0.92rem]">
            Times
            <input className="field !w-16 !py-1.5" type="number" min={1} max={10} value={times} onChange={(e) => setTimes(Math.max(1, Math.min(10, Math.round(Number(e.target.value) || 1))))} />
          </label>
        </div>
        <p className="mt-2 text-[0.85rem] text-ink-3">
          {mode === 'shuffle' ? 'Every keyword, the number of times chosen, in a random order.' : mode === 'repeat' ? 'Each keyword typed several times in a row, to fix it in your fingers.' : 'Keywords in random pairs and threes, as they appear in real sentences.'}
        </p>
        <button type="button" className="btn mt-4" disabled={!toPractise.length} onClick={() => onStart(toPractise, mode, times)}>
          Practise {toPractise.length} {toPractise.length === 1 ? 'keyword' : 'keywords'}
        </button>
        {!list.length && toPractise.length > 0 && <span className="ml-3 text-[0.85rem] text-ink-3">No selection: all the shown keywords are used.</span>}
      </div>

      <aside className="border border-rule bg-card p-4">
        <p className="label">Words you mistype most</p>
        {worst.length ? (
          <>
            <ul className="mt-2 space-y-1 text-[0.92rem]" lang={lang}>
              {worst.map((w) => (
                <li key={w.word} className="flex justify-between gap-2">
                  <span>{w.word}</span>
                  <span className="font-mono text-ink-3">
                    {w.wrong}/{w.tries} wrong
                  </span>
                </li>
              ))}
            </ul>
            <button type="button" className="btn btn-ghost mt-3 !min-h-9" onClick={() => onStart(worst.map((w) => w.word), 'repeat', 3)}>
              Practise these
            </button>
          </>
        ) : (
          <p className="mt-2 text-[0.88rem] text-ink-3">After a few keyword sessions, the words you get wrong most often collect here.</p>
        )}
      </aside>
    </div>
  );
}
