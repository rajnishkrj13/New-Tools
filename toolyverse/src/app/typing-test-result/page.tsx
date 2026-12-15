import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE } from '@/lib/config';
import { RESULT_PATH, fromQuery, shareText, toQuery, whatText } from '@/lib/typing/share';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * A typing result someone shared. The figures come from the link itself, so the page is kept out
 * of search results (each link would be a thin page of its own) but its links are followed.
 */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const r = fromQuery(await searchParams);
  const title = r ? `${r.netWpm} WPM, ${r.accuracy}% Accuracy – Typing Test Result` : 'Typing Test Result';
  const description = r ? `${shareText(r)} Take the free typing test in English or Hindi and compare.` : 'Take the free typing test in English or Hindi.';
  const image = r ? `${RESULT_PATH}/image?${toQuery(r)}` : undefined;
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: true },
    openGraph: { title, description, url: r ? `${RESULT_PATH}?${toQuery(r)}` : RESULT_PATH, type: 'website', siteName: SITE.name, ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: title }] } : {}) },
    twitter: { card: 'summary_large_image', title, description, ...(image ? { images: [image] } : {}) },
  };
}

const fmtTime = (s: number) => (s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}` : `${s} s`);

export default async function TypingResult({ searchParams }: Props) {
  const r = fromQuery(await searchParams);
  return (
    <div className="mx-auto max-w-[860px] px-4 pt-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="label">
        <ol className="flex flex-wrap gap-x-2">
          <li>
            <Link href="/" className="relative hover:text-ink before:absolute before:-inset-x-1 before:-inset-y-3.5 before:content-['']">
              Home
            </Link>
          </li>
          <li className="flex gap-2">
            <span aria-hidden="true">/</span>
            <Link href="/typing-tools" className="relative hover:text-ink before:absolute before:-inset-x-1 before:-inset-y-3.5 before:content-['']">
              Typing tools
            </Link>
          </li>
          <li className="flex gap-2">
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-ink-2">
              Shared result
            </span>
          </li>
        </ol>
      </nav>

      {r ? (
        <div className="mt-6 border border-ink bg-card p-6 sm:p-8">
          <p className="label" style={{ color: 'var(--typing)' }}>
            Typing result · {r.date}
          </p>
          <h1 className="display mt-2 text-[2.6rem] sm:text-[3.4rem]">{r.netWpm} words per minute</h1>
          <p className="mt-2 text-[1.1rem] text-ink-2">
            With {r.accuracy}% accuracy, in a {whatText(r)}.
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-4">
            {(
              [
                ['Net WPM', r.netWpm],
                ['Gross WPM', r.grossWpm],
                ['CPM', r.cpm],
                ['Accuracy', `${r.accuracy}%`],
                ['Errors', r.errors],
                ['Words', r.words],
                ['Time', fmtTime(r.seconds)],
                ['Language', r.lang === 'hi' ? 'Hindi' : 'English'],
              ] as [string, string | number][]
            ).map(([k, v]) => (
              <div key={k} className="bg-card p-3">
                <dt className="label">{k}</dt>
                <dd className="display mt-1 text-[1.4rem] tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[0.88rem] text-ink-3">This result was typed in the sharer’s own browser and shared as a link, so it is not a verified score.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/typing-test" className="btn">
              Take the typing test
            </Link>
            <Link href={r.lang === 'hi' ? '/hindi-typing-test' : '/english-typing-test'} className="btn btn-ghost">
              {r.lang === 'hi' ? 'Hindi typing test' : 'English typing test'}
            </Link>
            <Link href="/how-to-increase-typing-speed" className="btn btn-ghost">
              How to type faster
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 border border-ink bg-card p-6 sm:p-8">
          <h1 className="display text-[2.2rem]">This result link is incomplete</h1>
          <p className="mt-2 text-ink-2">Part of the link may be missing. Take the test yourself to get your own result.</p>
          <Link href="/typing-test" className="btn mt-5">
            Take the typing test
          </Link>
        </div>
      )}
    </div>
  );
}
