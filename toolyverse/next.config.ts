import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Pages that read the database or the session render per request; the rest are static.
  // (Cache Components would prerender at build time, which needs the database during the build.)
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  poweredByHeader: false,
  // experimental.inlineCss was tried (Nov 2026) and left off: Next 16 puts the stylesheet into each
  // page three times (the <style> tag and twice in the page data), so pages grew by 32-35 KB
  // compressed to save one ~11 KB request, and the CSS file could no longer be cached.
  turbopack: {
    // The site imports shared code from ../pdf-editor, so the project root is the repository.
    root: path.join(__dirname, '..'),
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // The camera only for this site's own pages (the QR Code Scanner); no microphone or location.
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
        ],
      },
      {
        // The PDF editor is embedded in its own page; it may be framed by this site only.
        source: '/:path*',
        headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }],
      },
      {
        // The service worker: browsers must always fetch the latest one, and it may load nothing else.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
