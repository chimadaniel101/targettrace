import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Which things a page may load. Everything TargetTrace uses is served from the site itself (fonts included), so
// other websites' scripts, frames and forms are not allowed. 'unsafe-inline' is needed for the small scripts Next.js
// puts in each page (and the light/dark switch); a stricter rule would need a per-request code on every page.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const common = [
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false, // do not tell visitors which framework runs the site
  async headers() {
    // pages that show one person's private information: never stored by a browser cache or a shared cache,
    // and kept out of search engines
    const privateHeaders = [
      { key: "Cache-Control", value: "private, no-store, max-age=0" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ];
    return [
      { source: "/:path*", headers: common },
      { source: "/staff/:path*", headers: privateHeaders },
      { source: "/admin/:path*", headers: privateHeaders },
      { source: "/messages/:path*", headers: privateHeaders },
      { source: "/dashboard", headers: privateHeaders },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }] },
      // The content rule is skipped for uploaded documents: some browsers' built-in PDF viewer breaks under it.
      // Those responses carry their own safe headers (see src/app/api/qualifications/[id]/route.ts).
      { source: "/((?!api/qualifications).*)", headers: [{ key: "Content-Security-Policy", value: csp }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
