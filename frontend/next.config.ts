import type { NextConfig } from 'next';

// The web origins the pages may call (the AMS API and the Auth API); the policy is built from the same settings as the app.
const apiOrigins = [process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api/v1', process.env.NEXT_PUBLIC_AUTH_API_BASE_URL ?? 'http://localhost:3200/api/v1'].map((u) => new URL(u).origin);

// EPIC-SEC-01 (S47), decision L-12: the content policy starts in report-only mode (nothing is blocked); the reports are read for one sprint and the policy is then enforced.
// The UX4G styles and script come from cdn.ux4g.gov.in; the inline allowances are what Next.js needs today and are the first thing to remove when the policy is enforced.
const contentPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://cdn.ux4g.gov.in",
  "style-src 'self' 'unsafe-inline' https://cdn.ux4g.gov.in",
  "font-src 'self' https://cdn.ux4g.gov.in data:",
  "img-src 'self' data: blob:",
  `connect-src 'self' ${apiOrigins.join(' ')}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  `report-uri ${process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api/v1'}/csp-report`,
].join('; ');

// US-SEC01-018: the setting csp.enforce is the environment value CSP_ENFORCE. Only the word true enforces; the owner sets it after two clean weeks of the summaries (docs/reports/csp/).
const enforce = process.env.CSP_ENFORCE === 'true';

const securityHeaders = [
  { key: enforce ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only', value: contentPolicy },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ['127.0.0.1'],
  cacheComponents: true,
  partialPrefetching: true,

  // Tailwind CSS v4 via the native Turbopack loader (no PostCSS config needed)
  turbopack: {
    rules: {
      '*.css': {
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },

  images: {
    formats: ['image/avif', 'image/webp'],
    // Add trusted image hosts here (avoid wildcard hosts in production)
    remotePatterns: [],
  },

  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },

  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
};

export default nextConfig;
