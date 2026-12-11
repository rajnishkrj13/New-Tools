'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

interface InstallOffer extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const never = () => () => {};
const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
// iPads report themselves as a Mac with a touch screen.
const apple = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * "Install as an app" in the footer, where the browser offers it (Chrome and Edge on computers and
 * Android). Safari on iPhone and iPad has no install button a site can show, so there it says how.
 */
export function InstallApp() {
  const [offer, setOffer] = useState<InstallOffer | null>(null);
  const standalone = useSyncExternalStore(never, installed, () => true);
  const ios = useSyncExternalStore(never, apple, () => false);

  useEffect(() => {
    const onOffer = (e: Event) => {
      // Our own button instead of the browser's banner.
      e.preventDefault();
      setOffer(e as InstallOffer);
    };
    const onInstalled = () => setOffer(null);
    window.addEventListener('beforeinstallprompt', onOffer);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onOffer);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (standalone) return null;
  if (offer)
    return (
      <div className="mt-5">
        <button
          type="button"
          className="text-sm font-semibold text-ink underline underline-offset-2 hover:text-signal"
          onClick={async () => {
            await offer.prompt();
            setOffer(null);
          }}
        >
          Install as an app
        </button>
        <p className="mt-1.5 max-w-[30ch] text-xs text-ink-3">Tools you have used once keep working offline.</p>
      </div>
    );
  if (ios) return <p className="mt-5 max-w-[30ch] text-xs text-ink-3">To install Toolyverse as an app, tap Share, then “Add to Home Screen”.</p>;
  return null;
}
