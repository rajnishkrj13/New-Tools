'use client';

import { LEVELS, levelById, type Lang } from '@/lib/typing/content';
import { mistyped, resetProgress, showChar, summary, weakChars, type Progress } from '@/lib/typing/progress';
import { langName } from '@/lib/typing/share';

const hours = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min` : s >= 60 ? `${Math.round(s / 60)} min` : `${Math.round(s)} s`);
const MODE = { test: 'Test', level: 'Level', keywords: 'Keywords', drill: 'Exercise' } as const;

/** Everything here is read from this browser's storage; nothing is sent anywhere. */
export function Dashboard({ progress, onPractise, onLetters }: { progress: Progress; onPractise: (lang: Lang, words: string[]) => void; onLetters: (lang: Lang) => void }) {
  const s = summary(progress, LEVELS);
  if (!s.sessions)
    return (
      <div className="border border-dashed border-rule-2 p-6 text-center">
        <p className="display text-[1.4rem]">No practice saved yet</p>
        <p className="mx-auto mt-1 max-w-[48ch] text-ink-2">Finish a test or a practice run and your speed, accuracy, levels and daily streak appear here. They are kept in this browser only.</p>
      </div>
    );
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-3 lg:grid-cols-6">
        {(
          [
            ['Practice time', hours(s.totalSeconds)],
            ['Sessions', String(s.sessions)],
            ['Average speed', `${Math.round(s.avgWpm)} WPM`],
            ['Best speed', `${Math.round(s.bestWpm)} WPM`],
            ['Average accuracy', `${Math.round(s.avgAccuracy)}%`],
            ['Daily streak', `${s.streak} ${s.streak === 1 ? 'day' : 'days'}`],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="bg-card p-3">
            <dt className="label">{k}</dt>
            <dd className="display mt-1 text-[1.5rem] tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 md:grid-cols-2">
        {(['en', 'hi'] as const).map((lang) => {
          const p = s[lang];
          const words = mistyped(progress, lang, 8);
          const letters = weakChars(progress, lang, 6);
          return (
            <div key={lang} className="border border-rule bg-card p-4">
              <p className="flex items-baseline justify-between">
                <span className="display text-[1.2rem]">{langName(lang)}</span>
                <span className="text-[0.85rem] text-ink-3">
                  {p.sessions} {p.sessions === 1 ? 'session' : 'sessions'} · best {Math.round(p.bestWpm)} WPM
                </span>
              </p>
              <p className="label mt-3">Levels passed: {p.passed.length} of {LEVELS.length}</p>
              <div className="mt-1 flex h-2 gap-0.5" aria-hidden="true">
                {LEVELS.map((l) => (
                  <span key={l.id} className={`flex-1 ${p.passed.includes(l.id) ? 'bg-ok' : 'bg-paper-2'}`} />
                ))}
              </div>
              <p className="mt-1 text-[0.85rem] text-ink-2">{p.passed.length ? p.passed.map((id) => levelById(id)!.name).join(', ') : 'None yet: start with Beginner.'}</p>
              {words.length > 0 && (
                <>
                  <p className="label mt-3">Words you mistype most</p>
                  <p className="mt-1 flex flex-wrap gap-1.5" lang={lang}>
                    {words.map((w) => (
                      <span key={w.word} className="border border-rule px-1.5 text-[0.9rem]" title={`${w.wrong} wrong of ${w.tries}`}>
                        {w.word} <span className="text-ink-3">{w.wrong}/{w.tries}</span>
                      </span>
                    ))}
                  </p>
                  <button type="button" className="mt-2 text-[0.88rem] underline" onClick={() => onPractise(lang, words.map((w) => w.word))}>
                    Practise these words
                  </button>
                </>
              )}
              {letters.length > 0 && (
                <>
                  <p className="label mt-3">Letters you miss most</p>
                  <p className="mt-1 flex flex-wrap gap-1.5" lang={lang}>
                    {letters.map((w) => (
                      <span key={w.char} className="border border-rule px-1.5 font-mono text-[0.9rem]" title={`${w.wrong} wrong of ${w.tries}`}>
                        {showChar(w.char)} <span className="text-ink-3">{Math.round(w.rate * 100)}%</span>
                      </span>
                    ))}
                  </p>
                  <button type="button" className="mt-2 text-[0.88rem] underline" onClick={() => onLetters(lang)}>
                    Practise these letters
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="overflow-x-auto">
        <p className="label mb-1">Recent practice</p>
        <table className="w-full min-w-[560px] border-collapse text-[0.9rem]">
          <thead>
            <tr className="border-b border-ink text-left">
              {['When', 'Language', 'Type', 'Net WPM', 'Accuracy', 'Time'].map((h) => (
                <th key={h} className="label py-1.5 pr-3 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {s.recent.map((x) => (
              <tr key={x.at} className="border-b border-rule">
                <td className="py-1.5 pr-3">{new Date(x.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                <td className="py-1.5 pr-3">{langName(x.lang)}</td>
                <td className="py-1.5 pr-3">
                  {MODE[x.mode]}
                  {x.level ? ` · ${levelById(x.level)?.name}` : ''}
                </td>
                <td className="py-1.5 pr-3 font-mono tabular-nums">{Math.round(x.netWpm)}</td>
                <td className="py-1.5 pr-3 font-mono tabular-nums">{Math.round(x.accuracy)}%</td>
                <td className="py-1.5 pr-3 font-mono tabular-nums">{hours(x.seconds)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[0.88rem] text-ink-3">
        Your progress is stored only in this browser, on this device. Clearing the browser’s site data also clears it.{' '}
        <button
          type="button"
          className="underline"
          onClick={() => {
            if (window.confirm('Delete all typing progress saved in this browser? This cannot be undone.')) resetProgress();
          }}
        >
          Reset my progress
        </button>
      </p>
    </div>
  );
}
