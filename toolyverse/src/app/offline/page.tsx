import type { Metadata } from 'next';
import { InfoPage } from '@/components/InfoPage';
import { CATEGORIES, TOOLS, categoryPath, toolPath } from '@/lib/tools/registry';
import { SavedPages } from './SavedPages';
import { TryAgain } from './TryAgain';

export const metadata: Metadata = { title: 'You are offline', robots: { index: false, follow: false } };

/**
 * Shown by the service worker (public/sw.js) when a page is opened without internet and no copy
 * of it is saved on the device. The worker saves this page when it installs.
 */
export default function Offline() {
  const pages: [string, string][] = [['/', 'Home'], ...TOOLS.map((t): [string, string] => [toolPath(t), t.name]), ...CATEGORIES.map((c): [string, string] => [categoryPath(c), c.name])];
  return (
    <InfoPage label="Offline" title="You are offline">
      <p>This page is not saved on this device, so it needs the internet. Check the connection and try again.</p>
      <TryAgain />
      <SavedPages pages={pages} />
    </InfoPage>
  );
}
