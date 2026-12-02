import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// The dev-only design board shows pages in iframes of the same site. Production
// keeps the strict "never framed" rules.
const isDev = process.env.NODE_ENV !== "production";

const securityHeaders = [
  // Prevent MIME-type sniffing
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Prevent clickjacking (belt-and-suspenders alongside CSP frame-ancestors)
  { key: "X-Frame-Options", value: isDev ? "SAMEORIGIN" : "DENY" },
  // Don't leak URL paths on cross-origin navigations
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Force HTTPS for 1 year; extend to subdomains once DNS is stable
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  // Disable unused browser features
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // CSP: Next.js App Router needs 'unsafe-inline' for RSC streaming scripts/styles.
  // Vercel Analytics sends beacons to vitals.vercel-insights.com.
  // frame-ancestors 'none' blocks framing at the CSP level.
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Next.js 16 uses Turbopack for both dev and production builds; Turbopack's
      // runtime requires eval() in both environments, so 'unsafe-eval' must be present.
      // Google Tag Manager / Google Analytics domains (see Google's CSP guide for GTM).
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com https://*.googletagmanager.com",
      "font-src 'self'",
      "media-src 'self' https://mqyxc4xvodvuodmx.public.blob.vercel-storage.com",
      "connect-src 'self' https://vitals.vercel-insights.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
      // The GTM <noscript> fallback loads an iframe from this domain.
      "frame-src https://www.googletagmanager.com",
      isDev ? "frame-ancestors 'self'" : "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  output: "standalone",
  allowedDevOrigins: [
    "192.168.0.193",
    ...(process.env.DEV_ORIGIN ? process.env.DEV_ORIGIN.split(",") : []),
  ],
  experimental: {
    optimizePackageImports: ["next-intl", "swr"],
    instantNavigationDevToolsToggle: true,
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
