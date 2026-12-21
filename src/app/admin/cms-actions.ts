"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db, execute, query, queryOne } from "@/lib/db";
import { CMS_TAG } from "@/lib/cms/data";
import { cleanBanner, cleanFields, cleanImage, cleanSections, cleanSeo, cleanUrl, pageText } from "@/lib/cms/clean";
import { SITE_INFO_FIELDS } from "@/lib/cms/fields";
import { SEO_CACHE_TAG } from "@/lib/seo-settings";
import { RESERVED_SLUGS } from "@/lib/slug";
import type { FormState } from "./actions";

/** Applies a change to the live website: clears the CMS cache and refreshes every page. */
function refreshSite() {
  updateTag(CMS_TAG);
  updateTag(SEO_CACHE_TAG);
  revalidatePath("/", "layout");
}

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,188}[a-z0-9])?$/;
const PAGE_RESERVED = new Set([...RESERVED_SLUGS, "search", "admin", "api", "media", "wp-content", "wp-admin", "wp-login.php", "feed", "category", "tag", "author", "page"]);

function parseJson(fd: FormData) {
  try {
    return JSON.parse(String(fd.get("data") || "{}"));
  } catch {
    return null;
  }
}

// ───────────────────────────── Pages ─────────────────────────────

export async function savePageAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const d = parseJson(fd);
  if (!d || typeof d !== "object") return { ok: false, message: "The page couldn’t be read. Please reload and try again." };

  const id = Number(d.id) || null;
  const existing = id ? await queryOne<{ slug: string; is_system: number; updated_at: Date }>("SELECT slug, is_system, updated_at FROM pages WHERE id = ?", [id]) : null;
  if (id && !existing) return { ok: false, message: "This page no longer exists." };
  // Two people editing the same page: don't silently overwrite the other person's save.
  if (existing && d.loadedAt && new Date(existing.updated_at).getTime() > Number(d.loadedAt) + 1000) {
    return { ok: false, message: "Someone else saved this page after you opened it. Copy your changes, reload the page, and apply them again." };
  }

  const errors: Record<string, string> = {};
  const title = String(d.title || "").replace(/\s+/g, " ").trim().slice(0, 255);
  if (title.length < 2) errors.title = "Give the page a title.";
  let slug = String(d.slug || "").trim().toLowerCase();
  if (existing?.is_system) slug = existing.slug; // home and blog keep their address
  if (!SLUG_RE.test(slug)) errors.slug = "Use lowercase letters, numbers and hyphens, e.g. pressure-calibration.";
  else if (!existing?.is_system && (PAGE_RESERVED.has(slug) || slug === "home" || slug === "blog")) errors.slug = "This address is reserved by the website. Choose another.";
  else {
    const clash = await queryOne<{ id: number }>("SELECT id FROM pages WHERE slug = ? AND id <> ? LIMIT 1", [slug, id ?? 0]);
    if (clash) errors.slug = "Another page already uses this address.";
    else if (await queryOne("SELECT id FROM posts WHERE slug = ? LIMIT 1", [slug])) errors.slug = "A blog post already uses this address.";
  }
  const status = d.status === "published" ? "published" : "draft";
  if (existing?.is_system && status !== "published") errors.status = "The home and blog pages must stay published.";

  const issues: string[] = [];
  const banner = cleanBanner(d.banner, issues);
  const sections = cleanSections(d.sections, issues);
  const seo = cleanSeo(d.seo, issues);
  if (issues.length) errors.content = issues.slice(0, 8).join("\n");
  if (Object.keys(errors).length) return { ok: false, message: Object.values(errors)[0], errors };

  const showCta = d.showCta ? 1 : 0;
  const text = pageText(title, banner, sections);
  const values = [slug, title, status, JSON.stringify(banner), JSON.stringify(sections), JSON.stringify(seo), showCta, text, user.id];
  let pageId = id;
  if (id) {
    await execute("UPDATE pages SET slug = ?, title = ?, status = ?, banner = ?, sections = ?, seo = ?, show_cta = ?, search_text = ?, updated_by = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?", [...values, id]);
    // Address changed: send the old address (and anything that linked to it) to the new one.
    if (existing && existing.slug !== slug) {
      await execute(
        "INSERT INTO redirects (source_path, destination, status_code, is_active, note, updated_by) VALUES (?, ?, 301, 1, ?, ?) ON DUPLICATE KEY UPDATE destination = VALUES(destination), is_active = 1, note = VALUES(note)",
        [`/${existing.slug}/`, `/${slug}/`, `Page “${title}” moved (automatic)`, user.id],
      );
      // A redirect from the new address would now point at a live page: remove it.
      await execute("DELETE FROM redirects WHERE source_path = ?", [`/${slug}/`]);
    }
  } else {
    const r = await execute("INSERT INTO pages (slug, title, status, banner, sections, seo, show_cta, search_text, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", values);
    pageId = r.insertId;
    await execute("DELETE FROM redirects WHERE source_path = ?", [`/${slug}/`]);
  }
  refreshSite();
  if (!id) redirect(`/admin/pages/${pageId}/?created=1`);
  return { ok: true, message: status === "published" ? "Saved and live on the website." : "Saved as a draft (not visible on the website)." };
}

export async function duplicatePageAction(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("id"));
  const p = await queryOne<{ slug: string; title: string; banner: string; sections: string; seo: string; show_cta: number }>("SELECT slug, title, banner, sections, seo, show_cta FROM pages WHERE id = ?", [id]);
  if (!p) redirect("/admin/pages/");
  let slug = `${p.slug === "home" ? "home-page" : p.slug}-copy`;
  for (let i = 2; await queryOne("SELECT id FROM pages WHERE slug = ?", [slug]); i++) slug = `${p.slug}-copy-${i}`;
  const seo = { ...JSON.parse(p.seo || "{}"), canonical: "" };
  const r = await execute("INSERT INTO pages (slug, title, status, banner, sections, seo, show_cta, updated_by) VALUES (?, ?, 'draft', ?, ?, ?, ?, ?)", [slug, `${p.title} (copy)`, p.banner, p.sections, JSON.stringify(seo), p.show_cta, user.id]);
  redirect(`/admin/pages/${r.insertId}/?duplicated=1`);
}

export async function setPageStatusAction(fd: FormData) {
  await requireUser();
  const id = Number(fd.get("id"));
  const status = fd.get("status") === "published" ? "published" : "draft";
  await execute("UPDATE pages SET status = ?, updated_at = UTC_TIMESTAMP() WHERE id = ? AND (is_system = 0 OR ? = 'published')", [status, id, status]);
  refreshSite();
  redirect("/admin/pages/");
}

export async function deletePageAction(fd: FormData) {
  await requireUser();
  const id = Number(fd.get("id"));
  const p = await queryOne<{ is_system: number; slug: string }>("SELECT is_system, slug FROM pages WHERE id = ?", [id]);
  if (!p || p.is_system) redirect("/admin/pages/?error=system");
  // Menu links to the page go with it (their sub-items too), and so do automatic redirects to it.
  await execute("DELETE FROM menu_items WHERE page_id = ?", [id]);
  await execute("DELETE FROM redirects WHERE destination = ? AND note LIKE '%(automatic)'", [`/${p.slug}/`]);
  await execute("DELETE FROM pages WHERE id = ?", [id]);
  refreshSite();
  redirect("/admin/pages/?deleted=1");
}

// ───────────────────────────── Menus ─────────────────────────────

type MenuNode = { label?: string; pageId?: number | null; url?: string; description?: string; image?: string; display?: string; newTab?: boolean; active?: boolean; children?: unknown };

export async function saveMenuAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const d = parseJson(fd);
  const menuId = Number(d?.menuId);
  const menu = await queryOne<{ id: number }>("SELECT id FROM menus WHERE id = ?", [menuId]);
  if (!menu) return { ok: false, message: "This menu no longer exists." };
  const name = String(d.name || "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (!name) return { ok: false, message: "Give the menu a name." };

  const pageIds = new Set((await query<{ id: number }>("SELECT id FROM pages")).map((r) => r.id));
  const problems: string[] = [];
  let count = 0;
  const clean = (nodes: unknown, depth: number): MenuNode[] => {
    if (!Array.isArray(nodes) || !nodes.length) return [];
    if (depth > 4) {
      problems.push("Menus can be at most 4 levels deep.");
      return [];
    }
    return nodes.flatMap((n: MenuNode) => {
      if (++count > 500) return [];
      const label = String(n?.label || "").replace(/\s+/g, " ").trim().slice(0, 150);
      const pageId = Number(n?.pageId) || null;
      const url = cleanUrl(n?.url);
      if (!label) problems.push("Every menu item needs a label.");
      if (pageId && !pageIds.has(pageId)) problems.push(`“${label}” links to a page that no longer exists.`);
      if (!pageId && !url) problems.push(`“${label || "An item"}” needs a page or a valid link (/page/ or https://…).`);
      return [{ label, pageId: pageId && pageIds.has(pageId) ? pageId : null, url: pageId ? "" : url, description: String(n?.description || "").trim().slice(0, 255), image: cleanImage(n?.image), display: depth === 1 && n?.display === "mega" ? "mega" : "dropdown", newTab: !!n?.newTab, active: n?.active !== false, children: clean(n?.children, depth + 1) }];
    });
  };
  const items = clean(d.items, 1);
  if (problems.length) return { ok: false, message: [...new Set(problems)].slice(0, 5).join(" ") };

  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute("UPDATE menus SET name = ? WHERE id = ?", [name, menuId]);
    await conn.execute("DELETE FROM menu_items WHERE menu_id = ? AND parent_id IS NULL", [menuId]); // children cascade
    const insert = async (nodes: MenuNode[], parentId: number | null) => {
      for (const [i, n] of nodes.entries()) {
        const [r] = await conn.execute(
          "INSERT INTO menu_items (menu_id, parent_id, label, page_id, url, description, image, display, new_tab, is_active, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
          [menuId, parentId, n.label, n.pageId, n.url || null, n.description || null, n.image || null, n.display, n.newTab ? 1 : 0, n.active ? 1 : 0, i] as (string | number | null)[],
        );
        await insert(n.children as MenuNode[], (r as { insertId: number }).insertId);
      }
    };
    await insert(items, null);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  void user;
  refreshSite();
  return { ok: true, message: `Menu saved (${count} item${count === 1 ? "" : "s"}). It’s live on the website.` };
}

// ───────────────────────────── Site info ─────────────────────────────

export async function saveSiteInfoAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const d = parseJson(fd);
  const issues: string[] = [];
  const info = cleanFields(SITE_INFO_FIELDS, d, issues, "Site info");
  if (issues.length) return { ok: false, message: issues.slice(0, 5).join(" ") };
  if (!String(info.email || "").match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) return { ok: false, message: "Enter a valid email address." };
  info.whatsapp = String(info.whatsapp || "").replace(/\D/g, "");
  await execute(
    "INSERT INTO site_settings (setting_key, setting_value, updated_by, updated_at) VALUES ('siteInfo', ?, ?, UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by), updated_at = UTC_TIMESTAMP()",
    [JSON.stringify(info), user.id],
  );
  refreshSite();
  return { ok: true, message: "Site info saved. The header, footer and contact details are updated." };
}
