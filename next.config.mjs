// Plain JavaScript on purpose: a next.config.ts has to be compiled by Next's native SWC
// binary every time the server starts, and that binary needs GLIBC 2.29+. As .mjs the
// production server runs on GLIBC 2.28 without SWC.
import { legacyRedirects } from "./src/lib/redirects.mjs";
// GLIBC 2.28 servers can't load Next's native SWC binary; the build uses the WebAssembly one
// there. See scripts/swc-support.mjs.
import { needsWasmSwc } from "./scripts/swc-support.mjs";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

// `CPANEL_BUILD=1 npm run build` (the GitHub release workflow) makes a self-contained server in
// .next/standalone for the cPanel deployment; a normal build is unchanged. (No
// outputFileTracingExcludes: in Next 16.5 they also apply to the server's own trace and dropped
// files it needs. The workflow checks the archive holds no .env file or uploads instead.)
const cpanelBuild = process.env.CPANEL_BUILD === "1";

/** @type {import("next").NextConfig} */
const nextConfig = {
  ...(cpanelBuild
    ? {
        output: "standalone",
      }
    : {}),
  // WordPress URLs all end with a trailing slash — keep them identical for SEO.
  trailingSlash: true,
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    unoptimized: process.env.NEXT_IMAGE_UNOPTIMIZED === "1",
    remotePatterns: [{ protocol: "https", hostname: "img.youtube.com" }, { protocol: "https", hostname: "i.ytimg.com" }],
  },
  // Kept as real packages (not bundled): native or large, and the database setup script uses them.
  serverExternalPackages: ["mysql2", "sharp", "nodemailer", "bcryptjs", "sanitize-html", "htmlparser2"],
  experimental: {
    serverActions: { bodySizeLimit: "8mb" },
    useWasmBinary: needsWasmSwc(),
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/wp-content/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  async redirects() {
    return legacyRedirects;
  },
};

export default nextConfig;
