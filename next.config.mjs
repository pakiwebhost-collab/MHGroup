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

/** @type {import("next").NextConfig} */
const nextConfig = {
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
  serverExternalPackages: ["mysql2", "sharp", "nodemailer", "bcryptjs"],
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
