import "server-only";
import { query, queryOne } from "../db";
import { SITE_URL } from "../site";
import { rowToPage, routeOf } from "./data";
import type { EditorPage } from "@/components/admin/cms/page-editor";

/** All pages as link suggestions for the editor (url fields). */
export async function pageLinkOptions() {
  const rows = await query<{ slug: string; title: string }>("SELECT slug, title FROM pages ORDER BY title");
  return rows.map((r) => ({ route: routeOf(r.slug), title: r.title }));
}

export async function loadEditorPage(id: number): Promise<EditorPage | null> {
  const r = await queryOne<Parameters<typeof rowToPage>[0]>("SELECT id, slug, title, status, banner, sections, seo, show_cta, is_system, updated_at FROM pages WHERE id = ?", [id]);
  if (!r) return null;
  const p = rowToPage(r);
  return { id: p.id, title: p.title, slug: p.slug, status: p.status, banner: p.banner, sections: p.sections, seo: p.seo, showCta: p.showCta, isSystem: p.isSystem, loadedAt: new Date(p.updatedAt).getTime(), siteUrl: SITE_URL };
}

export function newEditorPage(): EditorPage {
  return {
    title: "",
    slug: "",
    status: "draft",
    banner: { enabled: true, title: "", eyebrow: "", intro: "", image: "", align: "left" },
    sections: [{ type: "content", sidebar: true, blocks: [{ type: "html", html: "" }] }],
    seo: { title: "", description: "", canonical: "", image: "", noindex: false },
    showCta: true,
    isSystem: false,
    loadedAt: Date.now(),
    siteUrl: SITE_URL,
  };
}
