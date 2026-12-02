'use client';

import { useState } from 'react';
import { LEVELS, type Level } from '@/lib/typing/content';
import type { Compared, Stats, Tally } from '@/lib/typing/engine';
import { examById, examVerdict, kdphOf } from '@/lib/typing/exams';
import { showChar } from '@/lib/typing/progress';
import { RESULT_PATH, durationText, langName, shareText, sharedOf, toQuery, whatText } from '@/lib/typing/share';
import { useCopy } from '../kit';
import type { Run } from './Exercise';

export interface Done {
  run: Run;
  stats: Stats;
  cmp: Compared;
  /** Per character: tries and mistakes in this run. */
  tally: Tally;
  level?: Level;
  /** Level runs: passed this time, and whether that opened the next level. */
  passed?: boolean;
  opened?: Level;
}

/** Characters with mistakes this run, most first; English letters without case. */
function slipsOf(t: Tally, lang: Run['lang']) {
  const m = new Map<string, number>();
  for (const [ch, v] of Object.entries(t)) {
    if (!v.wrong || !ch.trim()) continue;
    const k = lang === 'en' ? ch.toLowerCase() : ch;
    m.set(k, (m.get(k) ?? 0) + v.wrong);
  }
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, 10);
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');
const fmtTime = (s: number) => (s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`);

/** Words typed wrong, once each. */
const wrongWords = (c: Compared) => [...new Set(c.words.filter((w, i) => (w.done || (c.complete && i === c.words.length - 1)) && !w.ok).map((w) => w.target.join('')))];

export function Results({ done, onAgain, onNewText, onSettings }: { done: Done; onAgain: () => void; onNewText: () => void; onSettings: () => void }) {
  const { run, stats: s, level } = done;
  const { copied, copy } = useCopy();
  const [name, setName] = useState('');
  const shared = sharedOf(run.lang, run.kind, s, level?.id, run.exam);
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  const link = `${origin}${RESULT_PATH}?${toQuery(shared)}`;
  const text = shareText(shared);
  const wrong = wrongWords(done.cmp);
  const slips = slipsOf(done.tally, run.lang);
  const exam = run.kind === 'test' ? examById(run.exam) : undefined;
  const verdict = exam ? examVerdict(exam, run.lang, s) : null;
  /** Stopped before the exam's time was up. */
  const short = exam ? s.seconds < exam.minutes * 60 - 1 : false;
  const canCertify = run.kind === 'test' && s.seconds >= 59.5 && s.typed > 0;
  const enc = encodeURIComponent;

  const print = () => {
    document.body.dataset.print = 'certificate';
    const after = () => {
      delete document.body.dataset.print;
      window.removeEventListener('afterprint', after);
    };
    window.addEventListener('afterprint', after);
    window.print();
  };

  return (
    <section aria-labelledby="result-title" className="border-t border-ink pt-5">
      <h2 id="result-title" className="label">
        Your result · {whatText(shared)}
        {run.drill ? `: ${run.drill}` : ''}
      </h2>
      <div className="mt-3 flex flex-wrap items-end gap-x-10 gap-y-3" role="status">
        <p>
          <span className="display block text-[4.2rem] leading-none tabular-nums">{fmt(s.netWpm)}</span>
          <span className="label">Net WPM</span>
        </p>
        <p>
          <span className="display block text-[2.6rem] leading-none tabular-nums">{Math.round(s.accuracy * 10) / 10}%</span>
          <span className="label">Accuracy</span>
        </p>
        <dl className="grid grid-cols-3 gap-x-6 gap-y-1 text-[0.95rem] sm:grid-cols-4 lg:grid-cols-7">
          {(
            [
              ['Gross WPM', fmt(s.grossWpm), ''],
              ['CPM', fmt(s.cpm), 'Correct characters a minute'],
              ['KDPH', fmt(kdphOf(s.cpm)), 'Key depressions an hour: correct characters a minute × 60, as government typing tests count them'],
              ['Correct', fmt(s.correct), ''],
              ['Incorrect', fmt(s.incorrect), ''],
              ['Errors', fmt(s.errors), 'Mistakes made, including those corrected'],
              ['Time', fmtTime(s.seconds), ''],
            ] as const
          ).map(([k, v, hint]) => (
            <div key={k} title={hint || undefined}>
              <dt className="label">{k}</dt>
              <dd className="font-mono tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      {exam && verdict && (
        <div className="mt-4 border-l-[3px] bg-card px-3 py-2" style={{ borderColor: verdict.ok && !short ? 'var(--ok)' : 'var(--warn)' }}>
          {!verdict.offered ? (
            <p>
              <strong>The {exam.name} is not typed in {langName(run.lang)}.</strong> Practise it in {exam.langs.map(langName).join(' or ')}.
            </p>
          ) : (
            <p>
              <strong>{verdict.ok ? `Speed met for the ${exam.name}.` : `Below the ${exam.name} speed.`}</strong> The exam asks for {verdict.need}; you typed {verdict.got}.
              {short ? ` You stopped before the ${exam.minutes} minutes were up, so this was not a full-length run.` : ''}
            </p>
          )}
          <p className="mt-1 text-[0.85rem] text-ink-3">
            This checks speed only. The exam counts and penalises mistakes by the rules in its own notice, so aim for few errors as well. KDPH here counts correct characters, spaces included.
          </p>
        </div>
      )}

      {level && (
        <p className="mt-4 border-l-[3px] bg-card px-3 py-2" style={{ borderColor: done.passed ? 'var(--ok)' : 'var(--warn)' }}>
          {done.passed ? (
            <>
              <strong>{level.name} level passed.</strong> You met {level.wpm[run.lang]} WPM and {level.accuracy}% accuracy.{done.opened ? ` ${done.opened.name} is now open.` : level.id === LEVELS[LEVELS.length - 1].id ? ' That is the top level: well done.' : ''}
            </>
          ) : (
            <>
              <strong>Not passed yet.</strong> {level.name} needs {level.wpm[run.lang]} WPM (you typed {fmt(s.netWpm)}) and {level.accuracy}% accuracy (you had {Math.round(s.accuracy)}%).{' '}
              {s.accuracy < level.accuracy ? 'Slow down a little and aim for fewer mistakes first.' : 'Your accuracy is there: keep practising and the speed will follow.'}
            </>
          )}
        </p>
      )}

      {wrong.length > 0 && (
        <div className="mt-4">
          <p className="label">Words with mistakes ({wrong.length})</p>
          <p className="mt-1 flex flex-wrap gap-1.5" lang={run.lang}>
            {wrong.slice(0, 30).map((w) => (
              <span key={w} className="border border-[color-mix(in_srgb,var(--bad)_40%,transparent)] bg-[color-mix(in_srgb,var(--bad)_8%,transparent)] px-1.5 text-bad">
                {w}
              </span>
            ))}
          </p>
          {run.kind === 'keywords' && <p className="mt-1 text-[0.85rem] text-ink-3">They are added to “Words you mistype most”, so you can practise them on their own.</p>}
        </div>
      )}

      {slips.length > 0 && (
        <div className="mt-4">
          <p className="label">Letters you slipped on (corrected or not)</p>
          <p className="mt-1 flex flex-wrap gap-1.5" lang={run.lang}>
            {slips.map(([ch, n]) => (
              <span key={ch} className="border border-rule bg-card px-1.5 font-mono">
                {showChar(ch)} <span className="text-ink-3">×{n}</span>
              </span>
            ))}
          </p>
          <p className="mt-1 text-[0.85rem] text-ink-3">They are saved in this browser: the Exercises tab builds practice from the letters you miss most often.</p>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={onAgain}>
          Try the same text again
        </button>
        <button type="button" className="btn btn-ghost" onClick={onNewText}>
          New text
        </button>
        <button type="button" className="btn btn-ghost" onClick={onSettings}>
          Settings
        </button>
      </div>

      <div className="mt-6">
        <p className="label">Share your result</p>
        <div className="mt-2 flex flex-wrap gap-2 text-[0.9rem]">
          <button type="button" className="btn btn-ghost !min-h-9" onClick={() => void copy(`${text} ${link}`, 'text')}>
            {copied === 'text' ? 'Copied' : 'Copy result'}
          </button>
          <button type="button" className="btn btn-ghost !min-h-9" onClick={() => void copy(link, 'link')}>
            {copied === 'link' ? 'Copied' : 'Copy link'}
          </button>
          <a className="btn btn-ghost !min-h-9" href={`https://wa.me/?text=${enc(`${text} ${link}`)}`} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
          <a className="btn btn-ghost !min-h-9" href={`https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(link)}`} target="_blank" rel="noopener noreferrer">
            X
          </a>
          <a className="btn btn-ghost !min-h-9" href={`https://www.facebook.com/sharer/sharer.php?u=${enc(link)}`} target="_blank" rel="noopener noreferrer">
            Facebook
          </a>
          <a className="btn btn-ghost !min-h-9" href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc(link)}`} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button type="button" className="btn btn-ghost !min-h-9" onClick={() => void navigator.share({ title: 'My typing speed', text, url: link }).catch(() => undefined)}>
              More…
            </button>
          )}
        </div>
      </div>

      {canCertify && (
        <div className="mt-6 border border-rule bg-card p-4">
          <p className="label">Certificate</p>
          <p className="mt-1 text-[0.92rem] text-ink-2">Print a certificate of this result, or save it as a PDF from the print window.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="cert-name">
              Name on the certificate
            </label>
            <input id="cert-name" className="field !w-auto min-w-0 flex-1 !py-2" placeholder="Your name, as it should appear" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
            <button type="button" className="btn" disabled={!name.trim()} onClick={print}>
              Print certificate
            </button>
          </div>
        </div>
      )}

      {canCertify && <Certificate name={name.trim()} r={shared} link={link} />}
    </section>
  );
}

const CERT_CSS = `
.tv-cert { display: none; }
@media print {
  body[data-print='certificate'] * { visibility: hidden !important; }
  body[data-print='certificate'] .tv-cert, body[data-print='certificate'] .tv-cert * { visibility: visible !important; }
  body[data-print='certificate'] .tv-cert { display: flex !important; position: fixed; inset: 0; z-index: 9999; }
  @page { size: A4 landscape; margin: 0; }
}`;

/** Shown only when printing. */
function Certificate({ name, r, link }: { name: string; r: ReturnType<typeof sharedOf>; link: string }) {
  const date = new Date(`${r.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <style>{CERT_CSS}</style>
      <div className="tv-cert items-center justify-center bg-white p-[12mm] text-[#1b1915]">
        <div className="flex h-full w-full flex-col items-center justify-center border-[3px] border-[#1b1915] p-[10mm] text-center outline outline-1 outline-offset-[-8mm] outline-[#c0402b]">
          <p className="font-mono text-[11pt] tracking-[0.3em]">TOOLYVERSE · TYPING</p>
          <h2 className="display mt-[8mm] text-[34pt] leading-none">Certificate of Typing Speed</h2>
          <p className="mt-[8mm] text-[13pt]">This is to certify that</p>
          <p className="display mt-[3mm] border-b border-[#1b1915] px-[10mm] pb-[2mm] text-[28pt]">{name || '—'}</p>
          <p className="mt-[6mm] max-w-[200mm] text-[13pt] leading-relaxed">
            completed a {durationText(r.seconds)} {langName(r.lang)} typing test on {date}, typing at a net speed of <strong>{r.netWpm} words per minute</strong> with <strong>{r.accuracy}% accuracy</strong>.
          </p>
          <div className="mt-[8mm] flex gap-[14mm] font-mono text-[11pt]">
            <span>Gross {r.grossWpm} WPM</span>
            <span>{r.cpm} CPM</span>
            <span>{r.errors} errors</span>
            <span>{r.words} words</span>
          </div>
          <p className="mt-[10mm] max-w-[220mm] text-[8.5pt] text-[#47433b]">
            Taken in the browser at toolyverse.com/typing-test. Net WPM = correct characters ÷ 5 ÷ minutes. This is a practice certificate, not an official qualification. Result: {link}
          </p>
        </div>
      </div>
    </>
  );
}
