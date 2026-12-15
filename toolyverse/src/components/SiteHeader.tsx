import Link from 'next/link';
import { logout } from '@/lib/auth/actions';
import type { Viewer } from '@/lib/auth/session';
import { isStaff } from '@/lib/auth/roles';
import { CATEGORIES, categoryPath } from '@/lib/tools/registry';
import { Logo } from './Logo';

export function SiteHeader({ viewer, announcement }: { viewer: Viewer; announcement?: string }) {
  return (
    <header className="border-b border-rule bg-paper">
      {announcement ? (
        <div className="bg-ink px-4 py-1.5 text-center text-[0.82rem] text-paper" role="note">
          {announcement}
        </div>
      ) : null}
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 min-[360px]:gap-x-6 sm:px-6 lg:flex-nowrap lg:gap-4 xl:gap-6">
        <Link href="/" aria-label="Toolyverse home" className="flex min-h-11 shrink-0 items-center lg:block lg:min-h-0">
          <Logo />
        </Link>
        <nav aria-label="Tool categories" className="hidden flex-1 items-center gap-0.5 lg:flex">
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={categoryPath(c)} className="rounded-xs px-1.5 py-1.5 whitespace-nowrap text-[0.86rem] font-medium text-ink-2 hover:bg-paper-2 hover:text-ink xl:px-2.5 xl:text-[0.93rem]">
              {c.name}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex max-w-full shrink-0 flex-wrap items-center gap-2 whitespace-nowrap max-[14rem]:whitespace-normal">
          {viewer ? (
            <>
              {isStaff(viewer.role) && (
                <Link href="/admin" className="label inline-flex min-h-11 items-center rounded-xs border border-rule-2 px-2 py-1 !text-ink hover:border-ink lg:inline lg:min-h-0">
                  Admin
                </Link>
              )}
              <Link href="/account" className="hidden min-h-11 items-center text-[0.93rem] font-medium text-ink-2 hover:text-ink sm:inline-flex lg:inline lg:min-h-0">
                <span className="max-lg:max-w-40 max-lg:truncate">{viewer.name.split(' ')[0]}</span>
              </Link>
              <form action={logout}>
                <button className="min-h-11 px-1 text-[0.93rem] text-ink-3 hover:text-ink lg:min-h-0 lg:px-0" type="submit">
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="inline-flex min-h-11 items-center px-2 text-[0.93rem] font-medium text-ink-2 hover:text-ink lg:inline lg:min-h-0">
                Log in
              </Link>
              <Link href="/signup" className="btn !min-h-11 !px-3.5 text-center text-[0.9rem] lg:!min-h-9">
                Sign up free
              </Link>
            </>
          )}
        </div>
      </div>
      {/* Until the row in the header above appears (lg); with md here, tablets had neither. */}
      <nav aria-label="Tool categories" className="flex scroll-px-3 gap-1 overflow-x-auto overscroll-x-contain border-t border-rule px-3 py-1 lg:hidden">
        {CATEGORIES.map((c) => (
          <Link key={c.id} href={categoryPath(c)} className="inline-flex min-h-11 shrink-0 items-center rounded-xs px-2.5 text-sm font-medium whitespace-nowrap text-ink-2 hover:bg-paper-2">
            {c.name}
          </Link>
        ))}
      </nav>
    </header>
  );
}
