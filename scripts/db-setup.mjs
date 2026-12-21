// Database setup shared by `npm run db:migrate`, `npm run db:seed` and the app's own start-up
// (src/instrumentation.ts), so a cPanel deployment needs no terminal commands.
//
// Everything here is safe to repeat:
//  - tables are created only when missing (CREATE TABLE IF NOT EXISTS), never altered or dropped;
//  - the first admin is created only while no admin exists;
//  - blog posts, pages and menus are loaded only into an empty site (no pages yet), so content
//    edited or deleted in the CMS is never brought back.
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import sanitizeHtml from "sanitize-html";
import { sanitizeOptions } from "../src/lib/sanitize-options.mjs";

/** Creates any missing tables from db/schema.sql. Returns the table names. */
export async function applySchema(conn, root) {
  const sql = fs.readFileSync(path.join(root, "db", "schema.sql"), "utf8");
  // One statement at a time. Tables that already exist are left as they are (some MariaDB
  // versions report "already exists" even for CREATE TABLE IF NOT EXISTS).
  const statements = sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const stmt of statements) {
    try {
      await conn.query(stmt);
    } catch (e) {
      if (e.code !== "ER_TABLE_EXISTS_ERROR") throw e;
    }
  }
  const [tables] = await conn.query("SHOW TABLES");
  const have = new Set(tables.map((t) => String(Object.values(t)[0])));
  const expected = [...sql.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)/g)].map((m) => m[1]);
  const missing = expected.filter((t) => !have.has(t));
  if (missing.length) {
    throw new Error(`Missing tables: ${missing.join(", ")}. The database reports them as existing but they cannot be read (a damaged table). Run DROP TABLE IF EXISTS on each, then start again.`);
  }
  return [...have];
}

/** Creates the first administrator from ADMIN_EMAIL / ADMIN_PASSWORD when there is none. Returns its id (or null). */
export async function seedAdmin(conn, env, log = console.log) {
  const [[existing]] = await conn.query("SELECT id FROM users WHERE role='admin' ORDER BY id LIMIT 1");
  if (existing) return existing.id;
  const email = (env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = env.ADMIN_PASSWORD || "";
  if (!email || password.length < 12) {
    log("• No admin yet: set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) to create the first one.");
    return null;
  }
  const hash = await bcrypt.hash(password, 12);
  const [r] = await conn.execute("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')", [env.ADMIN_NAME || "Administrator", email, hash]);
  log(`✔ Created admin user ${email}. Remove ADMIN_PASSWORD from the settings now.`);
  return r.insertId;
}

/** Imports the migrated WordPress blog posts (content/posts). */
export async function seedPosts(conn, root, { adminId = null, force = false, log = console.log } = {}) {
  const dir = path.join(root, "content", "posts");
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
  let added = 0, updated = 0, skipped = 0;
  // A few images referenced by the old posts no longer exist (they 404 on the live site too).
  // Drop those references so posts show the branded placeholder instead of a broken image.
  const localExists = (src) => !src?.startsWith("/wp-content/") || fs.existsSync(path.join(root, "public", decodeURI(src.split("?")[0])));
  const dropMissingImages = (html) =>
    html
      .replace(/<p>\s*(<img\b[^>]*>)\s*<\/p>/g, (m, img) => (localExists(img.match(/src="([^"]+)"/)?.[1]) ? m : ""))
      .replace(/<img\b[^>]*>/g, (img) => (localExists(img.match(/src="([^"]+)"/)?.[1]) ? img : ""));
  const toDate = (s) => (s ? new Date(s.endsWith("Z") || /[+-]\d\d:\d\d$/.test(s) ? s : s + "Z") : new Date());
  for (const f of files) {
    const p = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const html = dropMissingImages(sanitizeHtml(p.html, sanitizeOptions));
    const [[row]] = await conn.query("SELECT id FROM posts WHERE legacy_wp_id = ? OR slug = ? LIMIT 1", [p.id, p.slug]);
    const values = [
      p.slug, p.title, p.excerpt || null, html, (localExists(p.featuredImage) && p.featuredImage) || null, p.featuredAlt || null,
      p.categories?.[0] || null, (p.tags || []).join(", ") || null, p.seo?.title || null, p.seo?.description || null,
      p.seo?.canonical || null, adminId, p.id, toDate(p.date), toDate(p.modified),
    ];
    if (row && !force) {
      skipped++;
      continue;
    }
    if (row) {
      await conn.execute(
        `UPDATE posts SET slug=?, title=?, excerpt=?, content=?, featured_image=?, featured_alt=?, category=?, tags=?, seo_title=?, seo_description=?, canonical_url=?, author_id=COALESCE(author_id, ?), legacy_wp_id=?, published_at=?, updated_at=?, status='published' WHERE id=?`,
        [...values, row.id],
      );
      updated++;
    } else {
      await conn.execute(
        `INSERT INTO posts (slug, title, excerpt, content, featured_image, featured_alt, category, tags, seo_title, seo_description, canonical_url, author_id, legacy_wp_id, published_at, updated_at, status, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'published', ?)`,
        [...values, toDate(p.date)],
      );
      added++;
    }
  }
  log(`✔ Posts: ${added} added, ${updated} updated, ${skipped} already present.`);
}

/** Loads pages and menus from content/cms-seed.json, only while the site has no pages. */
export async function seedPages(conn, root, { adminId = null, log = console.log } = {}) {
  const seedFile = path.join(root, "content", "cms-seed.json");
  const [[{ n: pageCount }]] = await conn.query("SELECT COUNT(*) AS n FROM pages");
  if (!fs.existsSync(seedFile)) return log("• content/cms-seed.json not found — pages skipped.");
  if (pageCount > 0) return log(`• Pages already loaded (${pageCount}) — skipped. Manage them in CMS → Pages.`);
  const seed = JSON.parse(fs.readFileSync(seedFile, "utf8"));
  await conn.beginTransaction();
  try {
    const ids = new Map();
    for (const p of seed.pages) {
      const [r] = await conn.execute(
        "INSERT INTO pages (slug, title, status, banner, sections, seo, show_cta, is_system, search_text, legacy_wp_id, updated_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
        [p.slug, p.title, p.status, JSON.stringify(p.banner), JSON.stringify(p.sections), JSON.stringify(p.seo), p.show_cta ? 1 : 0, p.is_system ? 1 : 0, p.search_text || null, p.legacy_wp_id, adminId],
      );
      ids.set(p.slug, r.insertId);
    }
    let items = 0;
    const addItems = async (menuId, list, parentId) => {
      for (const [i, it] of list.entries()) {
        const [r] = await conn.execute(
          "INSERT INTO menu_items (menu_id, parent_id, label, page_id, url, description, image, display, sort_order) VALUES (?,?,?,?,?,?,?,?,?)",
          [menuId, parentId, it.label, it.page_slug ? ids.get(it.page_slug) ?? null : null, it.page_slug ? null : it.url ?? null, it.description || null, it.image || null, it.display || "dropdown", i],
        );
        items++;
        if (it.children) await addItems(menuId, it.children, r.insertId);
      }
    };
    for (const m of seed.menus) {
      await conn.execute("INSERT INTO menus (menu_key, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = name", [m.key, m.name]);
      const [[menu]] = await conn.query("SELECT id FROM menus WHERE menu_key = ?", [m.key]);
      await conn.execute("DELETE FROM menu_items WHERE menu_id = ?", [menu.id]);
      await addItems(menu.id, m.items, null);
    }
    await conn.commit();
    log(`✔ Pages: ${seed.pages.length} loaded. Menus: ${seed.menus.length} (${items} items).`);
  } catch (e) {
    await conn.rollback();
    throw e;
  }
}

/**
 * Start-up setup for a deployed site: creates missing tables, the first admin, and on a brand-new
 * (empty) site the original posts, pages and menus. Several app processes may start at once, so a
 * database lock makes them take turns.
 */
export async function setupOnStart(conn, root, env, log = console.log) {
  const [[{ got }]] = await conn.query("SELECT GET_LOCK('mhgroup_setup', 120) AS got");
  if (got !== 1) throw new Error("Timed out waiting for another process to finish database setup.");
  try {
    await conn.query("SET time_zone = '+00:00'");
    const tables = await applySchema(conn, root);
    const adminId = await seedAdmin(conn, env, log);
    const [[{ n }]] = await conn.query("SELECT COUNT(*) AS n FROM pages");
    if (n === 0) {
      // A brand-new site: load the original content once.
      await seedPosts(conn, root, { adminId, log });
      await seedPages(conn, root, { adminId, log });
    }
    return tables.length;
  } finally {
    await conn.query("SELECT RELEASE_LOCK('mhgroup_setup')");
  }
}
