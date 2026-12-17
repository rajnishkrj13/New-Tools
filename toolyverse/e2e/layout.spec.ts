import { expect, test, type Page } from '@playwright/test';
import { measure } from './measure';

/**
 * Every page at phone, tablet and desktop widths: the page must not scroll sideways, and must
 * load without a script error. The pages come from the site's own sitemap, so new tools are
 * checked as soon as they are added, plus the pages the sitemap leaves out.
 */
const WIDTHS = [320, 360, 390, 414, 768, 1024, 1280, 1920, 2560];
const EXTRA = ['/login', '/signup', '/offline', '/typing-test-result', '/no-such-page'];
/** The pages are split into this many groups, checked side by side. */
const GROUPS = 6;

async function allPaths(page: Page): Promise<string[]> {
  const res = await page.request.get('/sitemap.xml');
  expect(res.ok(), 'sitemap.xml should load').toBeTruthy();
  const locs = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  return [...new Set([...locs, ...EXTRA])].sort();
}

for (let group = 0; group < GROUPS; group++) {
  test(`pages fit the screen, group ${group + 1} of ${GROUPS}`, async ({ page }) => {
    const paths = (await allPaths(page)).filter((_, i) => i % GROUPS === group);
    const problems: string[] = [];
    let errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    for (const path of paths) {
      errors = [];
      await page.setViewportSize({ width: WIDTHS[0], height: 800 });
      const res = await page.goto(path, { waitUntil: 'load' });
      const status = res?.status() ?? 0;
      if (status >= 500 || (status >= 400 && path !== '/no-such-page')) problems.push(`${path}: HTTP ${status}`);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
        // Let the layout settle after the resize.
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const { over, culprits } = await page.evaluate(measure);
        if (over > 0) problems.push(`${path} at ${width}px scrolls sideways by ${over}px\n    ${culprits.join('\n    ')}`);
      }
      if (errors.length) problems.push(`${path}: script error: ${errors.join(' | ')}`);
    }

    expect(problems, `${problems.length} problems on ${paths.length} pages:\n${problems.join('\n')}`).toEqual([]);
  });
}
