import { resolve } from 'node:path';
import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';

// One .env for the whole repo
loadEnvConfig(resolve(process.cwd(), '../..'));

const config: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: resolve(process.cwd(), '../..'),
  transpilePackages: ['@j3d/materials', '@j3d/shared', '@j3d/ui'],
  poweredByHeader: false,
  /**
   * Hosted API on another site (e.g. Render while we're on vercel.app): the browser talks to /api on this domain and
   * Vercel forwards it, so the session cookie is first-party (vercel.app is a public suffix, so a cookie from
   * *.onrender.com would never reach the dashboard). Set API_PROXY_TARGET=https://<api-host> and
   * NEXT_PUBLIC_API_ORIGIN=/api. Unset (local dev, own domain) = no rewrite.
   */
  async rewrites() {
    const target = process.env.API_PROXY_TARGET?.replace(/\/+$/, '');
    return target ? [{ source: '/api/:path*', destination: `${target}/:path*` }] : [];
  },
  productionBrowserSourceMaps: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      // The signed-in app is private: keep it out of search results even if a link to it leaks.
      { source: '/dashboard/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
};
export default config;
