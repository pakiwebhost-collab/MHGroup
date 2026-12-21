import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

// Read at request time so ROBOTS_DISALLOW_ALL can be flipped without a rebuild.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const allow = process.env.ROBOTS_DISALLOW_ALL !== "1";
  return {
    rules: allow ? [{ userAgent: "*", allow: "/", disallow: ["/admin/", "/api/", "/search/"] }] : [{ userAgent: "*", disallow: "/" }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
