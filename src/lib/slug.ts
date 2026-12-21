export function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

/** Top-level URL segments that a blog post slug must never take over. */
export const RESERVED_SLUGS = new Set(["admin", "api", "media", "blog", "team", "search", "wp-content", "wp-admin", "sitemap.xml", "robots.txt", "_next", "home"]);
