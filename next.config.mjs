/** @type {import('next').NextConfig} */

// Security headers on every response. A strict CSP is intentionally not
// set here: Supabase Auth, Google OAuth and product images come from
// several origins, and a wrong CSP would break login/uploads. Add CSP
// carefully later with those origins allow-listed (see README).
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig = {
  poweredByHeader: false,
  // Product/logo photos live on ImageKit (preferred) or Supabase Storage.
  // The UI currently uses plain <img>, but allow next/image for these
  // hosts so it can be adopted without config changes.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "ik.imagekit.io" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Fallback only: public/favicon.ico + favicon.png are generated at
  // build time from assets-base64/ (see scripts/generate-assets.mjs)
  // and take precedence. If that step is ever skipped, serve the
  // app/icon.png logo at the conventional favicon URLs instead of 404.
  async rewrites() {
    return [
      { source: "/favicon.ico", destination: "/icon.png" },
      { source: "/favicon.png", destination: "/icon.png" },
    ];
  },
};

export default nextConfig;
