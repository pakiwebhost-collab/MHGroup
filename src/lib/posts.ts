import "server-only";
import { execute, query, queryOne } from "./db";

export type Post = {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  featured_image: string | null;
  featured_alt: string | null;
  category: string | null;
  tags: string | null;
  status: "draft" | "published";
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
  noindex: number;
  author_id: number | null;
  author_name?: string | null;
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

export type PostCard = Pick<Post, "id" | "slug" | "title" | "excerpt" | "featured_image" | "featured_alt" | "category" | "published_at" | "updated_at"> & { words: number };

const CARD_COLS = `id, slug, title, excerpt, featured_image, featured_alt, category, published_at, updated_at,
  ROUND(CHAR_LENGTH(content) / 6) AS words`;
const LIVE = `status = 'published' AND (published_at IS NULL OR published_at <= UTC_TIMESTAMP())`;

export async function listPublishedPosts(opts: { page?: number; perPage?: number; category?: string; q?: string } = {}) {
  const perPage = opts.perPage ?? 9;
  const page = Math.max(1, opts.page ?? 1);
  const where: string[] = [LIVE];
  const params: unknown[] = [];
  if (opts.category) {
    where.push("category = ?");
    params.push(opts.category);
  }
  if (opts.q) {
    where.push("(title LIKE ? OR excerpt LIKE ? OR content LIKE ?)");
    const like = `%${opts.q.replace(/[%_\\]/g, "\\$&")}%`;
    params.push(like, like, like);
  }
  const w = where.join(" AND ");
  const [countRow] = await query<{ n: number }>(`SELECT COUNT(*) AS n FROM posts WHERE ${w}`, params);
  const total = Number(countRow?.n || 0);
  const posts = await query<PostCard>(
    `SELECT ${CARD_COLS} FROM posts WHERE ${w} ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, perPage, (page - 1) * perPage],
  );
  return { posts, total, page, pages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function latestPosts(limit = 3) {
  return query<PostCard>(`SELECT ${CARD_COLS} FROM posts WHERE ${LIVE} ORDER BY published_at DESC, id DESC LIMIT ?`, [limit]);
}

export async function listCategories() {
  return query<{ category: string; n: number }>(
    `SELECT category, COUNT(*) AS n FROM posts WHERE ${LIVE} AND category IS NOT NULL AND category <> '' GROUP BY category ORDER BY n DESC`,
  );
}

export async function getPublishedPostBySlug(slug: string) {
  return queryOne<Post>(
    `SELECT p.*, u.name AS author_name FROM posts p LEFT JOIN users u ON u.id = p.author_id WHERE p.slug = ? AND p.${LIVE.replace(/^status/, "status")} LIMIT 1`,
    [slug],
  );
}

export async function relatedPosts(post: Pick<Post, "id" | "category">, limit = 3) {
  return query<PostCard>(
    `SELECT ${CARD_COLS} FROM posts WHERE ${LIVE} AND id <> ? ORDER BY (category <=> ?) DESC, published_at DESC LIMIT ?`,
    [post.id, post.category, limit],
  );
}

export async function adjacentPosts(post: Pick<Post, "published_at" | "id">) {
  const prev = await queryOne<{ slug: string; title: string }>(
    `SELECT slug, title FROM posts WHERE ${LIVE} AND (published_at < ? OR (published_at = ? AND id < ?)) ORDER BY published_at DESC, id DESC LIMIT 1`,
    [post.published_at, post.published_at, post.id],
  );
  const next = await queryOne<{ slug: string; title: string }>(
    `SELECT slug, title FROM posts WHERE ${LIVE} AND (published_at > ? OR (published_at = ? AND id > ?)) ORDER BY published_at ASC, id ASC LIMIT 1`,
    [post.published_at, post.published_at, post.id],
  );
  return { prev, next };
}

export async function allPublishedForSitemap() {
  return query<{ slug: string; updated_at: Date; noindex: number }>(`SELECT slug, updated_at, noindex FROM posts WHERE ${LIVE}`);
}

// ---------- Admin ----------
export async function adminListPosts(opts: { q?: string; status?: string; page?: number }) {
  const where: string[] = ["1=1"];
  const params: unknown[] = [];
  if (opts.status === "draft" || opts.status === "published") {
    where.push("p.status = ?");
    params.push(opts.status);
  }
  if (opts.q) {
    where.push("(p.title LIKE ? OR p.slug LIKE ?)");
    params.push(`%${opts.q}%`, `%${opts.q}%`);
  }
  const perPage = 20;
  const page = Math.max(1, opts.page ?? 1);
  const [c] = await query<{ n: number }>(`SELECT COUNT(*) n FROM posts p WHERE ${where.join(" AND ")}`, params);
  const rows = await query<Post>(
    `SELECT p.id, p.slug, p.title, p.status, p.category, p.featured_image, p.published_at, p.updated_at, u.name AS author_name
       FROM posts p LEFT JOIN users u ON u.id = p.author_id WHERE ${where.join(" AND ")}
      ORDER BY COALESCE(p.published_at, p.created_at) DESC LIMIT ? OFFSET ?`,
    [...params, perPage, (page - 1) * perPage],
  );
  return { rows, total: Number(c?.n || 0), page, pages: Math.max(1, Math.ceil(Number(c?.n || 0) / perPage)) };
}

export async function getPostById(id: number) {
  return queryOne<Post>("SELECT * FROM posts WHERE id = ?", [id]);
}

export async function slugInUse(slug: string, exceptId?: number) {
  const r = await queryOne<{ id: number }>("SELECT id FROM posts WHERE slug = ? AND id <> ? LIMIT 1", [slug, exceptId ?? 0]);
  return Boolean(r);
}

export async function deletePost(id: number) {
  await execute("DELETE FROM posts WHERE id = ?", [id]);
}
