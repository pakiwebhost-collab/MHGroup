// Seeds the first admin user and imports the migrated WordPress blog posts.
// Usage: npm run db:seed            (safe to re-run: existing posts/users are kept)
//        npm run db:seed -- --force-posts   (re-import / overwrite migrated posts)
import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import sanitizeHtml from "sanitize-html";
import { sanitizeOptions } from "../src/lib/sanitize-options.mjs";
import { loadEnv } from "./env.mjs";

loadEnv();
const root = path.resolve(import.meta.dirname, "..");
const force = process.argv.includes("--force-posts");

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  socketPath: process.env.DB_SOCKET || undefined,
  charset: "utf8mb4",
  timezone: "Z",
});
await conn.query("SET time_zone = '+00:00'"); // column defaults (CURRENT_TIMESTAMP) in UTC, like the app

// ---- Admin user ----
const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";
let adminId = null;
const [[existing]] = await conn.query("SELECT id FROM users WHERE role='admin' ORDER BY id LIMIT 1");
if (existing) {
  adminId = existing.id;
  console.log("• Admin user already exists — skipped.");
} else if (!email || password.length < 12) {
  console.error("✖ Set ADMIN_EMAIL and ADMIN_PASSWORD (min 12 chars) in .env to create the first admin.");
  process.exitCode = 1;
} else {
  const hash = await bcrypt.hash(password, 12);
  const [r] = await conn.execute("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')", [process.env.ADMIN_NAME || "Administrator", email, hash]);
  adminId = r.insertId;
  console.log(`✔ Created admin user ${email}. Remove ADMIN_PASSWORD from .env now.`);
}

// ---- Blog posts migrated from WordPress ----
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
  if (row && !force) { skipped++; continue; }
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
console.log(`✔ Posts: ${added} added, ${updated} updated, ${skipped} already present.`);

// ---- Pages and menus (managed in CMS → Pages / Menus) ----
// Loaded once, from content/cms-seed.json (built by `npm run cms:build-seed`). After that the CMS
// owns them: this step is skipped while any page exists, so edits are never overwritten.
const seedFile = path.join(root, "content", "cms-seed.json");
const [[{ n: pageCount }]] = await conn.query("SELECT COUNT(*) AS n FROM pages");
if (!fs.existsSync(seedFile)) {
  console.log("• content/cms-seed.json not found — pages skipped.");
} else if (pageCount > 0) {
  console.log(`• Pages already loaded (${pageCount}) — skipped. Manage them in CMS → Pages.`);
} else {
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
    console.log(`✔ Pages: ${seed.pages.length} loaded. Menus: ${seed.menus.length} (${items} items).`);
  } catch (e) {
    await conn.rollback();
    throw e;
  }
}
await conn.end();
