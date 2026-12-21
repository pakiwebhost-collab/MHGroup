import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { isDbConfigured, query, queryOne } from "../db";
import type { Section } from "./fields";

/** Cache tag for everything the CMS manages (pages, menus, site info). Saving clears it. */
export const CMS_TAG = "cms";

export type Banner = { enabled: boolean; title: string; eyebrow: string; intro: string; image: string; align: "left" | "center" };
export type PageSeo = { title: string; description: string; canonical: string; image: string; noindex: boolean };
export type Page = {
  id: number;
  slug: string;
  route: string;
  title: string;
  status: "draft" | "published";
  banner: Banner;
  sections: Section[];
  seo: PageSeo;
  showCta: boolean;
  isSystem: boolean;
  updatedAt: Date;
};

export type MenuItem = {
  id: number;
  label: string;
  href: string;
  description: string;
  image: string;
  display: "dropdown" | "mega";
  newTab: boolean;
  children?: MenuItem[];
};

export const routeOf = (slug: string) => (slug === "home" ? "/" : `/${slug}/`);

const parse = <T,>(s: string | null, fallback: T): T => {
  if (!s) return fallback;
  try {
    return { ...fallback, ...JSON.parse(s) } as T;
  } catch {
    return fallback;
  }
};

const DEFAULT_BANNER: Banner = { enabled: true, title: "", eyebrow: "", intro: "", image: "", align: "left" };
const DEFAULT_SEO: PageSeo = { title: "", description: "", canonical: "", image: "", noindex: false };

type Row = { id: number; slug: string; title: string; status: "draft" | "published"; banner: string | null; sections: string; seo: string | null; show_cta: number; is_system: number; updated_at: Date };

export function rowToPage(r: Row): Page {
  let sections: Section[] = [];
  try {
    sections = JSON.parse(r.sections);
  } catch {
    /* empty page */
  }
  return {
    id: r.id,
    slug: r.slug,
    route: routeOf(r.slug),
    title: r.title,
    status: r.status,
    banner: parse(r.banner, DEFAULT_BANNER),
    sections: Array.isArray(sections) ? sections : [],
    seo: parse(r.seo, DEFAULT_SEO),
    showCta: !!r.show_cta,
    isSystem: !!r.is_system,
    updatedAt: r.updated_at,
  };
}

const COLS = "id, slug, title, status, banner, sections, seo, show_cta, is_system, updated_at";

// ───────────────────────────── Pages ─────────────────────────────

const cachedPage = unstable_cache(
  async (slug: string) => {
    const r = await queryOne<Row>(`SELECT ${COLS} FROM pages WHERE slug = ? AND status = 'published' LIMIT 1`, [slug]);
    return r ? rowToPage(r) : null;
  },
  ["cms-page-v1"],
  { tags: [CMS_TAG], revalidate: 3600 },
);

/** A published page by its slug, or null. */
export const getPublishedPage = cache(async (slug: string): Promise<Page | null> => {
  if (!/^[a-z0-9][a-z0-9-]{0,189}$/.test(slug) || !isDbConfigured()) return null;
  const p = await cachedPage(slug);
  // unstable_cache returns JSON, so dates come back as strings.
  return p ? { ...p, updatedAt: new Date(p.updatedAt) } : null;
});

export const listPublishedPages = unstable_cache(
  async () =>
    (await query<{ slug: string; title: string; updated_at: Date; seo: string | null; is_system: number }>("SELECT slug, title, updated_at, seo, is_system FROM pages WHERE status = 'published' ORDER BY title")).map((r) => ({
      slug: r.slug,
      route: routeOf(r.slug),
      title: r.title,
      updatedAt: new Date(r.updated_at).toISOString(),
      noindex: parse(r.seo, DEFAULT_SEO).noindex,
    })),
  ["cms-pages-list-v1"],
  { tags: [CMS_TAG], revalidate: 3600 },
);

/** Site search over published pages: every term must appear in the title or text; title matches rank first. */
export async function searchPages(terms: string[], limit = 20) {
  if (!terms.length) return [];
  const likes = terms.map((t) => `%${t.replace(/[%_\\]/g, (m) => `\\${m}`)}%`);
  const rows = await query<{ slug: string; title: string; banner: string | null; seo: string | null; search_text: string | null }>(
    `SELECT slug, title, banner, seo, search_text FROM pages WHERE status = 'published' AND slug <> 'home' AND ${likes.map(() => "(title LIKE ? OR search_text LIKE ?)").join(" AND ")} LIMIT 200`,
    likes.flatMap((l) => [l, l]),
  );
  return rows
    .map((r) => {
      const seo = parse(r.seo, DEFAULT_SEO);
      const banner = parse(r.banner, DEFAULT_BANNER);
      const text = r.search_text || "";
      const t0 = terms[0].toLowerCase();
      const at = text.toLowerCase().indexOf(t0);
      const snippet = seo.description || (at >= 0 ? `${at > 60 ? "…" : ""}${text.slice(Math.max(0, at - 60), at + 120)}…` : text.slice(0, 160));
      const score = terms.reduce((n, t) => n + (r.title.toLowerCase().includes(t) ? 10 : 0) + ((banner.title || "").toLowerCase().includes(t) ? 5 : 0) + 1, 0);
      return { slug: r.slug, route: routeOf(r.slug), title: r.title, h1: banner.title || r.title, text: snippet, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Banner photos of pages, by route (project cards use the linked page’s banner). */
export const getPageBanners = unstable_cache(
  async () => {
    const rows = await query<{ slug: string; banner: string | null }>("SELECT slug, banner FROM pages WHERE status = 'published'");
    return Object.fromEntries(rows.map((r) => [routeOf(r.slug), parse(r.banner, DEFAULT_BANNER).image]));
  },
  ["cms-banners-v1"],
  { tags: [CMS_TAG], revalidate: 3600 },
);

// ───────────────────────────── Menus ─────────────────────────────

type ItemRow = { id: number; parent_id: number | null; label: string; url: string | null; page_slug: string | null; page_status: string | null; page_id: number | null; description: string | null; image: string | null; display: "dropdown" | "mega"; new_tab: number; sort_order: number };

const cachedMenu = unstable_cache(
  async (key: string): Promise<MenuItem[]> => {
    const rows = await query<ItemRow>(
      `SELECT i.id, i.parent_id, i.label, i.url, i.page_id, p.slug AS page_slug, p.status AS page_status, i.description, i.image, i.display, i.new_tab, i.sort_order
       FROM menu_items i JOIN menus m ON m.id = i.menu_id LEFT JOIN pages p ON p.id = i.page_id
       WHERE m.menu_key = ? AND i.is_active = 1 ORDER BY i.sort_order, i.id`,
      [key],
    );
    const byParent = new Map<number | null, ItemRow[]>();
    for (const r of rows) byParent.set(r.parent_id, [...(byParent.get(r.parent_id) || []), r]);
    const build = (parent: number | null): MenuItem[] =>
      (byParent.get(parent) || []).flatMap((r) => {
        // Links to a page follow its address; a draft or deleted page is left out of the menu.
        const href = r.page_id ? (r.page_slug && r.page_status === "published" ? routeOf(r.page_slug) : "") : r.url || "";
        if (!href) return [];
        const kids = build(r.id);
        return [{ id: r.id, label: r.label, href, description: r.description || "", image: r.image || "", display: r.display, newTab: !!r.new_tab, ...(kids.length ? { children: kids } : {}) }];
      });
    return build(null);
  },
  ["cms-menu-v1"],
  { tags: [CMS_TAG], revalidate: 3600 },
);

const cachedMenuNames = unstable_cache(async () => Object.fromEntries((await query<{ menu_key: string; name: string }>("SELECT menu_key, name FROM menus")).map((r) => [r.menu_key, r.name])) as Record<string, string>, ["cms-menu-names-v1"], { tags: [CMS_TAG], revalidate: 3600 });

/** Menu names by key (the footer shows them as column headings). */
export const getMenuNames = cache(async (): Promise<Record<string, string>> => {
  if (!isDbConfigured()) return {};
  try {
    return await cachedMenuNames();
  } catch {
    return {};
  }
});

export const getMenu = cache(async (key: string): Promise<MenuItem[]> => {
  if (!isDbConfigured()) return [];
  try {
    return await cachedMenu(key);
  } catch (e) {
    console.error(`[menu] ${key} unavailable:`, (e as Error).message);
    return [];
  }
});

function flatten(items: MenuItem[], trail: MenuItem[] = []): { item: MenuItem; trail: MenuItem[] }[] {
  return items.flatMap((item) => [{ item, trail }, ...(item.children ? flatten(item.children, [...trail, item]) : [])]);
}

/** Where a page sits in the main menu: its breadcrumb trail and the related pages for its sidebar. */
export async function findInMenu(route: string) {
  const main = await getMenu("main");
  const hit = flatten(main).find((e) => e.item.href === route);
  if (!hit) return null;
  const parent = hit.trail[hit.trail.length - 1];
  const group = hit.item.children?.length
    ? { title: hit.item.label, href: hit.item.href, items: hit.item.children }
    : parent
      ? { title: parent.label, href: parent.href, items: parent.children ?? [] }
      : null;
  return { item: hit.item, trail: hit.trail, group };
}

/** The businesses shown in the wide (mega) menu: used by the Our Businesses page and blog sidebar. */
export async function getMegaMenuItem() {
  const main = await getMenu("main");
  return main.find((i) => i.display === "mega" && i.children?.length) ?? null;
}
