'use client';

import { useEffect } from 'react';

/**
 * Registers public/sw.js, which lets the site install as an app and keeps opened pages working
 * offline. Development runs without it (saved pages would hide code changes), and removes one left
 * behind by a production build run on the same address.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV !== 'production') {
      void navigator.serviceWorker.getRegistrations().then((list) => list.forEach((r) => void r.unregister()));
      if ('caches' in window) void caches.keys().then((names) => names.filter((n) => n.startsWith('tv-')).forEach((n) => void caches.delete(n)));
      return;
    }
    const register = () => void navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {});
    // After the page has loaded, so that the worker never competes with the page itself.
    if (document.readyState === 'complete') register();
    else {
      window.addEventListener('load', register, { once: true });
      return () => window.removeEventListener('load', register);
    }
  }, []);
  return null;
}
