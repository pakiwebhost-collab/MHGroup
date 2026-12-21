import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { listPublishedPages } from "@/lib/cms/data";
import { allPublishedForSitemap } from "@/lib/posts";
import { absoluteUrl } from "@/lib/site";
import { getRedirectMap } from "@/lib/redirect-store";
import { normalizePath } from "@/lib/seo-config";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  // Published CMS pages, except hidden (noindex) ones and the home page (listed first).
  let pages: MetadataRoute.Sitemap = [];
  try {
    pages = (await listPublishedPages())
      .filter((p) => p.slug !== "home" && !p.noindex)
      .map((p) => ({
        url: absoluteUrl(p.route),
        lastModified: new Date(p.updatedAt),
        changeFrequency: "monthly" as const,
        priority: ["about-us", "services", "contact-us", "mh-engineering", "mh-logistics", "mh-marketing", "calibration", "inspection-services"].includes(p.slug) ? 0.8 : 0.6,
      }));
  } catch {}

  let posts: MetadataRoute.Sitemap = [];
  try {
    posts = (await allPublishedForSitemap())
      .filter((p) => !p.noindex)
      .map((p) => ({ url: absoluteUrl(`/${p.slug}/`), lastModified: new Date(p.updated_at), changeFrequency: "monthly" as const, priority: 0.6 }));
  } catch {}

  // Pages that redirect elsewhere (SEO Settings → Redirects) don't belong in the sitemap.
  let redirected = new Set<string>();
  try {
    redirected = new Set((await getRedirectMap()).keys());
  } catch {}
  const live = (e: MetadataRoute.Sitemap[number]) => !redirected.has(normalizePath(new URL(e.url).pathname));

  return [{ url: absoluteUrl("/"), changeFrequency: "weekly" as const, priority: 1 }, ...pages, ...posts].filter(live);
}
