import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/config';

/**
 * Lets phones and computers install Toolyverse as an app; the service worker (public/sw.js) keeps
 * opened pages working offline. The PDF editor is the main entry.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: `${SITE.name} – PDF editor and everyday tools`,
    short_name: SITE.name,
    description: SITE.tagline,
    lang: 'en-IN',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    categories: ['productivity', 'utilities', 'business'],
    background_color: '#f4f1ea',
    theme_color: '#1b1915',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcuts: [
      { name: 'PDF Editor', url: '/pdf-editor' },
      { name: 'Sign PDF', url: '/sign-pdf' },
      { name: 'GST Calculator', url: '/gst-calculator' },
    ],
  };
}
