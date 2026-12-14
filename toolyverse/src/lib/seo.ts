import type { Metadata } from 'next';
import { SITE } from '@/lib/config';
import type { Tool } from '@/lib/tools/registry';

/**
 * Metadata for a page that is not a tool: its canonical address, and a share preview with
 * the page's own address and the site picture (app/opengraph-image.tsx).
 */
export function pageMeta(o: { title: string; description: string; path: string; absoluteTitle?: boolean }): Metadata {
  const image = { url: '/opengraph-image', width: 1200, height: 630, alt: SITE.name };
  return {
    title: o.absoluteTitle ? { absolute: o.title } : o.title,
    description: o.description,
    alternates: { canonical: o.path },
    openGraph: { title: o.title, description: o.description, url: o.path, type: 'website', siteName: SITE.name, locale: SITE.locale, images: [image] },
    twitter: { card: 'summary_large_image', title: o.title, description: o.description, images: [image.url] },
  };
}

/**
 * The hreflang links of a page that has a twin in the other language: both versions, each naming
 * itself, and x-default pointing at the English one for readers of any other language. `href` turns
 * a path into what the caller needs (the sitemap wants absolute addresses).
 */
export function hreflangs(tool: Pick<Tool, 'lang' | 'alternates'>, path: string, href: (p: string) => string = (p) => p): Record<string, string> | undefined {
  if (!tool.alternates) return undefined;
  const langs: Record<string, string> = { [tool.lang === 'hi' ? 'hi-IN' : 'en-IN']: path, ...tool.alternates };
  if (langs['en-IN']) langs['x-default'] = langs['en-IN'];
  return Object.fromEntries(Object.entries(langs).map(([lang, p]) => [lang, href(p)]));
}

/**
 * The site and its publisher as JSON-LD nodes. Every page's graph includes them, so the
 * `#website` and `#org` references on that page point at something on the same page.
 */
export function siteLd() {
  return [
    { '@type': 'WebSite', '@id': `${SITE.url}/#website`, url: SITE.url, name: SITE.name, inLanguage: 'en-IN', description: SITE.tagline, publisher: { '@id': `${SITE.url}/#org` } },
    {
      '@type': 'Organization',
      '@id': `${SITE.url}/#org`,
      name: SITE.name,
      url: SITE.url,
      logo: `${SITE.url}/icon.svg`,
      ...(SITE.sameAs.length ? { sameAs: SITE.sameAs } : {}),
    },
  ];
}

/** Questions and answers as a FAQPage node; links in the answers are kept as their text. */
export function faqLd(id: string, pageId: string, faqs: { q: string; a: string }[]) {
  return {
    '@type': 'FAQPage',
    '@id': id,
    isPartOf: { '@id': pageId },
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') } })),
  };
}
