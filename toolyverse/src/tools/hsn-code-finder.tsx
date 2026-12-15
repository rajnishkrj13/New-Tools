'use client';

import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { levelOf, makeIndex, searchHsn, type HsnData, type HsnEntry, type HsnIndex, type HsnKind } from '@/lib/gst/hsn';
import { Bench, Notice, Segmented, Spinner, useCopy } from './kit';

type Kind = HsnKind | 'all';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'goods', label: 'Goods (HSN)' },
  { value: 'services', label: 'Services (SAC)' },
];
const EXAMPLES = ['laptop', 'cement', 'paneer', 'legal services', '8471', '402', '9954'];
const PAGE = 50;

/** A parent's words, short enough for one line of the path above a result. */
const brief = (e: HsnEntry) => (e.own.length > 60 ? e.own.slice(0, 57).trimEnd() + '…' : e.own);
const count = (n: number) => new Intl.NumberFormat('en-IN').format(n);
const longDate = (iso: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));

export default function HsnCodeFinder() {
  const [list, setList] = useState<{ index: HsnIndex; data: HsnData } | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const [limit, setLimit] = useState(PAGE);
  // Typing stays quick while the list of 22,000 codes is searched.
  const searching = useDeferredValue(query);
  const { copied, copy } = useCopy();

  useEffect(() => {
    let live = true;
    fetch('/data/hsn-sac.json')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<HsnData>;
      })
      .then((data) => live && setList({ index: makeIndex(data), data }))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const found = useMemo(() => (list && searching.trim() ? searchHsn(list.index, searching, { kind, limit }) : null), [list, searching, kind, limit]);
  const typed = searching.replace(/[\s.-]/g, '');

  const ask = (q: string) => {
    setQuery(q);
    setLimit(PAGE);
  };

  return (
    <Bench>
      <div className="flex flex-col gap-3">
        <input
          type="search"
          className="field text-[1.05rem]"
          aria-label="Search HSN and SAC codes"
          placeholder="Goods, a service or a code: laptop, legal services, 8471"
          value={query}
          onChange={(e) => ask(e.target.value)}
          spellCheck={false}
          autoComplete="off"
        />
        <Segmented
          label="Search in"
          value={kind}
          options={KINDS}
          onChange={(k) => {
            setKind(k);
            setLimit(PAGE);
          }}
        />
      </div>

      {failed && <Notice tone="bad">The code list could not be loaded. Check your connection and reload the page.</Notice>}
      {!list && !failed && <Spinner text="Loading the official code list…" />}

      {list && !query.trim() && (
        <div className="mt-4">
          <p className="label mb-2">Try</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((q) => (
              <button key={q} type="button" className="btn btn-ghost" onClick={() => ask(q)}>
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {found && (
        <>
          {found.searched && found.searched === '0' + typed && (
            <Notice>
              Showing {found.searched}: codes of chapters 1 to 9 start with a 0, which spreadsheets often drop.
            </Notice>
          )}
          {found.searched && found.searched !== '0' + typed && (
            <Notice>
              {typed} is not in the official list. The nearest code above it is {found.searched}.
            </Notice>
          )}
          {found.alsoTry && (
            <Notice>
              Codes of chapters 1 to 9 start with a 0.{' '}
              <button type="button" className="underline" onClick={() => ask(found.alsoTry!)}>
                Show {found.alsoTry} instead
              </button>
            </Notice>
          )}
          {found.partial && <Notice tone="warn">No code has all of those words. These have some of them.</Notice>}
          {found.total === 0 && (
            <Notice tone="warn">
              Nothing found. Try fewer or other words, such as what the item is made of or what it does, or the first 4 digits of the code.
            </Notice>
          )}

          {found.total > 0 && (
            <>
              <p className="label mt-4" role="status">
                {found.total === 1 ? '1 code' : `${count(found.total)} codes`}
                {found.total > found.results.length && `, the first ${found.results.length} shown`}
              </p>
              <ol className="mt-2 border-t border-rule">
                {found.results.map(({ entry, parents, under }) => {
                  const key = `${entry.kind}:${entry.code}`;
                  return (
                    <li key={key} className="flex items-start gap-3 border-b border-rule py-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-3">
                          <span className="font-mono text-[1.15rem] font-semibold tracking-wide">{entry.code}</span>
                          <span className="text-[0.8rem] text-ink-3">{levelOf(entry)}</span>
                        </div>
                        <p className="mt-0.5 break-words">{entry.own}</p>
                        {parents.length > 0 && (
                          <p className="mt-1 text-[0.82rem] text-ink-3">
                            {parents.map((p, i) => (
                              <span key={p.code}>
                                {i > 0 && ' › '}
                                <button type="button" className="hover:underline max-lg:min-h-11" title={`Show everything under ${p.code}`} onClick={() => ask(p.code)}>
                                  {p.code}
                                </button>{' '}
                                {brief(p)}
                              </span>
                            ))}
                          </p>
                        )}
                        {under && typed !== entry.code && (
                          <button type="button" className="mt-1 text-[0.85rem] underline" onClick={() => ask(entry.code)}>
                            Show the codes under {entry.code}
                          </button>
                        )}
                      </div>
                      <button type="button" className="btn btn-ghost shrink-0" aria-label={`Copy ${entry.code}`} onClick={() => copy(entry.code, key)}>
                        {copied === key ? 'Copied' : 'Copy'}
                      </button>
                    </li>
                  );
                })}
              </ol>
              {found.total > found.results.length && (
                <button type="button" className="btn btn-ghost mt-3" onClick={() => setLimit((n) => n + PAGE)}>
                  Show {Math.min(PAGE, found.total - found.results.length)} more
                </button>
              )}
            </>
          )}
        </>
      )}

      {list && (
        <p className="mt-5 text-[0.82rem] text-ink-3">
          The GST portal&rsquo;s own list{list.data.asOf ? `, as it stood on ${longDate(list.data.asOf)}` : ''}: {count(list.data.goods.length)} HSN and{' '}
          {count(list.data.services.length)} SAC codes, with their official descriptions. It does not give GST rates. Searched on your device.
        </p>
      )}
    </Bench>
  );
}
