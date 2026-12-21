"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession, destroyUserSessions, hashPassword, requireUser, verifyCredentials } from "@/lib/auth";
import { execute, queryOne } from "@/lib/db";
import { plainText, sanitizeRichText } from "@/lib/sanitize";
import { RESERVED_SLUGS, slugify } from "@/lib/slug";
import { slugInUse } from "@/lib/posts";
import { saveImageUpload } from "@/lib/uploads";

export type FormState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => !v || /^https?:\/\/[^\s]+$/i.test(v), "Must be a full URL starting with https://")
  .optional()
  .or(z.literal(""));

function isFile(v: FormDataEntryValue | null): v is File {
  return !!v && typeof v === "object" && "size" in v && (v as File).size > 0;
}

// ───────────────────────────── Auth ─────────────────────────────

export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = z
    .object({ email: z.string().trim().email("Enter a valid email address.").max(190), password: z.string().min(1, "Enter your password.").max(200) })
    .safeParse({ email: str(fd, "email"), password: str(fd, "password") });
  if (!parsed.success) return { ok: false, message: "Please check the form.", errors: fieldErrors(parsed.error) };

  const res = await verifyCredentials(parsed.data.email, parsed.data.password);
  if (!res.ok) {
    return {
      ok: false,
      message: res.reason === "throttled" ? "Too many failed attempts. Please wait 15 minutes and try again." : "Incorrect email or password.",
    };
  }
  await createSession(res.user.id);
  const next = str(fd, "next");
  redirect(next.startsWith("/admin/") && !next.startsWith("//") ? next : "/admin/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login/");
}

// ───────────────────────────── Posts ─────────────────────────────

const postSchema = z.object({
  id: z.coerce.number().int().optional(),
  title: z.string().trim().min(3, "Title is required.").max(255),
  slug: z.string().trim().max(190).optional(),
  excerpt: z.string().trim().max(600).optional(),
  content: z.string().max(2_000_000),
  category: z.string().trim().max(120).optional(),
  tags: z.string().trim().max(500).optional(),
  status: z.enum(["draft", "published"]),
  published_at: z.string().trim().optional(),
  seo_title: z.string().trim().max(255).optional(),
  seo_description: z.string().trim().max(500).optional(),
  canonical_url: optionalUrl,
  noindex: z.boolean(),
  featured_alt: z.string().trim().max(255).optional(),
});

export async function savePost(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = postSchema.safeParse({
    id: str(fd, "id") || undefined,
    title: str(fd, "title"),
    slug: str(fd, "slug"),
    excerpt: str(fd, "excerpt"),
    content: str(fd, "content"),
    category: str(fd, "category"),
    tags: str(fd, "tags"),
    status: str(fd, "status") === "published" ? "published" : "draft",
    published_at: str(fd, "published_at"),
    seo_title: str(fd, "seo_title"),
    seo_description: str(fd, "seo_description"),
    canonical_url: str(fd, "canonical_url"),
    noindex: fd.get("noindex") === "on",
    featured_alt: str(fd, "featured_alt"),
  });
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error) };
  const d = parsed.data;

  const slug = slugify(d.slug || d.title);
  if (!slug) return { ok: false, message: "Please fix the highlighted fields.", errors: { slug: "Slug is required." } };
  const pageTaken = await queryOne("SELECT id FROM pages WHERE slug = ? LIMIT 1", [slug]);
  if (RESERVED_SLUGS.has(slug) || pageTaken) return { ok: false, message: "Please fix the highlighted fields.", errors: { slug: "This URL is already used by a page on the website." } };
  if (await slugInUse(slug, d.id)) return { ok: false, message: "Please fix the highlighted fields.", errors: { slug: "Another post already uses this URL." } };

  const content = sanitizeRichText(d.content);
  if (d.status === "published" && plainText(content).length < 20) return { ok: false, message: "Please fix the highlighted fields.", errors: { content: "Write some content before publishing." } };

  // The editor uses Pakistan time (UTC+5) for the publish date.
  let publishedAt: Date | null = d.published_at ? new Date(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(d.published_at) ? `${d.published_at}:00+05:00` : d.published_at) : null;
  if (publishedAt && Number.isNaN(publishedAt.getTime())) publishedAt = null;
  if (d.status === "published" && !publishedAt) publishedAt = new Date();

  const existing = d.id ? await queryOne<{ featured_image: string | null }>("SELECT featured_image FROM posts WHERE id = ?", [d.id]) : null;
  if (d.id && !existing) return { ok: false, message: "This post no longer exists." };

  let featured = existing?.featured_image ?? null;
  try {
    const file = fd.get("featured_file");
    if (isFile(file)) featured = await saveImageUpload(file, user.id);
    else if (fd.get("remove_featured") === "on") featured = null;
  } catch (e) {
    return { ok: false, message: (e as Error).message, errors: { featured_file: (e as Error).message } };
  }

  const excerpt = d.excerpt || plainText(content).slice(0, 220).replace(/\s+\S*$/, "") + "…";
  const values = [slug, d.title, excerpt, content, featured, d.featured_alt || null, d.category || null, d.tags || null, d.status, d.seo_title || null, d.seo_description || null, d.canonical_url || null, d.noindex ? 1 : 0, publishedAt];

  let id = d.id;
  if (id) {
    await execute(
      "UPDATE posts SET slug=?, title=?, excerpt=?, content=?, featured_image=?, featured_alt=?, category=?, tags=?, status=?, seo_title=?, seo_description=?, canonical_url=?, noindex=?, published_at=?, updated_at=UTC_TIMESTAMP() WHERE id=?",
      [...values, id],
    );
  } else {
    const r = await execute(
      "INSERT INTO posts (slug, title, excerpt, content, featured_image, featured_alt, category, tags, status, seo_title, seo_description, canonical_url, noindex, published_at, author_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, UTC_TIMESTAMP(), UTC_TIMESTAMP())",
      [...values, user.id],
    );
    id = r.insertId;
  }
  revalidatePath("/", "layout");
  if (!d.id) redirect(`/admin/posts/${id}/?saved=1`);
  return { ok: true, message: d.status === "published" ? "Post saved and published." : "Draft saved." };
}

export async function deletePostAction(fd: FormData) {
  await requireUser();
  const id = Number(fd.get("id"));
  if (id > 0) await execute("DELETE FROM posts WHERE id = ?", [id]);
  revalidatePath("/", "layout");
  redirect("/admin/posts/?deleted=1");
}

export async function setPostStatusAction(fd: FormData) {
  await requireUser();
  const id = Number(fd.get("id"));
  const status = fd.get("status") === "published" ? "published" : "draft";
  await execute("UPDATE posts SET status = ?, published_at = COALESCE(published_at, IF(? = 'published', UTC_TIMESTAMP(), NULL)) WHERE id = ?", [status, status, id]);
  revalidatePath("/", "layout");
}

// ───────────────────────────── Team ─────────────────────────────

const teamSchema = z.object({
  id: z.coerce.number().int().optional(),
  name: z.string().trim().min(2, "Name is required.").max(150),
  designation: z.string().trim().min(2, "Designation is required.").max(150),
  department: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(4000).optional(),
  email: z.string().trim().email("Enter a valid email.").max(190).optional().or(z.literal("")),
  phone: z.string().trim().max(60).regex(/^[+\d\s()-]*$/, "Enter a valid phone number.").optional().or(z.literal("")),
  linkedin: optionalUrl,
  sort_order: z.coerce.number().int().min(-9999).max(9999),
  is_featured: z.boolean(),
  status: z.enum(["draft", "published"]),
});

export async function saveTeamMember(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = teamSchema.safeParse({
    id: str(fd, "id") || undefined,
    name: str(fd, "name"),
    designation: str(fd, "designation"),
    department: str(fd, "department"),
    bio: str(fd, "bio"),
    email: str(fd, "email"),
    phone: str(fd, "phone"),
    linkedin: str(fd, "linkedin"),
    sort_order: str(fd, "sort_order") || 0,
    is_featured: fd.get("is_featured") === "on",
    status: str(fd, "status") === "draft" ? "draft" : "published",
  });
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error) };
  const d = parsed.data;

  const existing = d.id ? await queryOne<{ photo: string | null }>("SELECT photo FROM team_members WHERE id = ?", [d.id]) : null;
  if (d.id && !existing) return { ok: false, message: "This team member no longer exists." };
  let photo = existing?.photo ?? null;
  try {
    const file = fd.get("photo_file");
    if (isFile(file)) photo = await saveImageUpload(file, user.id);
    else if (fd.get("remove_photo") === "on") photo = null;
  } catch (e) {
    return { ok: false, message: (e as Error).message, errors: { photo_file: (e as Error).message } };
  }

  const values = [d.name, d.designation, d.department || null, d.bio || null, photo, d.email || null, d.phone || null, d.linkedin || null, d.sort_order, d.is_featured ? 1 : 0, d.status];
  let id = d.id;
  if (id) {
    await execute("UPDATE team_members SET name=?, designation=?, department=?, bio=?, photo=?, email=?, phone=?, linkedin=?, sort_order=?, is_featured=?, status=? WHERE id=?", [...values, id]);
  } else {
    const r = await execute("INSERT INTO team_members (name, designation, department, bio, photo, email, phone, linkedin, sort_order, is_featured, status) VALUES (?,?,?,?,?,?,?,?,?,?,?)", values);
    id = r.insertId;
  }
  revalidatePath("/team/");
  revalidatePath("/admin/team/");
  if (!d.id) redirect(`/admin/team/${id}/?saved=1`);
  return { ok: true, message: "Team member saved." };
}

export async function deleteTeamMemberAction(fd: FormData) {
  await requireUser();
  const id = Number(fd.get("id"));
  if (id > 0) await execute("DELETE FROM team_members WHERE id = ?", [id]);
  revalidatePath("/team/");
  redirect("/admin/team/?deleted=1");
}

export async function moveTeamMemberAction(fd: FormData) {
  await requireUser();
  const id = Number(fd.get("id"));
  const dir = fd.get("dir") === "up" ? -1 : 1;
  const rows = await (await import("@/lib/team")).adminListTeam();
  const idx = rows.findIndex((r) => r.id === id);
  const swap = rows[idx + dir];
  if (idx < 0 || !swap) return;
  // Normalise ordering, then swap the two neighbours.
  const order = rows.map((r) => r.id);
  [order[idx], order[idx + dir]] = [order[idx + dir], order[idx]];
  for (let i = 0; i < order.length; i++) await execute("UPDATE team_members SET sort_order = ? WHERE id = ?", [(i + 1) * 10, order[i]]);
  revalidatePath("/team/");
  revalidatePath("/admin/team/");
}

// ───────────────────────────── Messages ─────────────────────────────

export async function setMessageReadAction(fd: FormData) {
  await requireUser();
  await execute("UPDATE messages SET is_read = ? WHERE id = ?", [fd.get("read") === "1" ? 1 : 0, Number(fd.get("id"))]);
  revalidatePath("/admin/", "layout");
}

export async function deleteMessageAction(fd: FormData) {
  await requireUser();
  await execute("DELETE FROM messages WHERE id = ?", [Number(fd.get("id"))]);
  revalidatePath("/admin/", "layout");
  redirect("/admin/messages/?deleted=1");
}

// ───────────────────────────── Users (admins only) ─────────────────────────────

const passwordRule = z.string().min(12, "Use at least 12 characters.").max(200);

export async function saveUser(_prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser("admin");
  const id = Number(str(fd, "id")) || undefined;
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Name is required.").max(120),
      email: z.string().trim().toLowerCase().email("Enter a valid email.").max(190),
      role: z.enum(["admin", "editor"]),
      is_active: z.boolean(),
      password: id ? passwordRule.optional().or(z.literal("")) : passwordRule,
    })
    .safeParse({ name: str(fd, "name"), email: str(fd, "email"), role: str(fd, "role") === "admin" ? "admin" : "editor", is_active: fd.get("is_active") === "on", password: str(fd, "password") });
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error) };
  const d = parsed.data;

  const clash = await queryOne<{ id: number }>("SELECT id FROM users WHERE email = ? AND id <> ?", [d.email, id ?? 0]);
  if (clash) return { ok: false, message: "Please fix the highlighted fields.", errors: { email: "Another user already has this email." } };
  if (id === me.id && (d.role !== "admin" || !d.is_active)) return { ok: false, message: "You can’t remove your own admin access or deactivate yourself." };

  if (id) {
    await execute("UPDATE users SET name=?, email=?, role=?, is_active=? WHERE id=?", [d.name, d.email, d.role, d.is_active ? 1 : 0, id]);
    if (d.password) {
      await execute("UPDATE users SET password_hash=?, password_changed_at=UTC_TIMESTAMP() WHERE id=?", [await hashPassword(d.password), id]);
      await destroyUserSessions(id, id === me.id);
    }
    if (!d.is_active) await destroyUserSessions(id);
  } else {
    await execute("INSERT INTO users (name, email, password_hash, role, is_active) VALUES (?,?,?,?,?)", [d.name, d.email, await hashPassword(d.password!), d.role, d.is_active ? 1 : 0]);
  }
  revalidatePath("/admin/users/");
  if (!id) redirect("/admin/users/?saved=1");
  return { ok: true, message: "User saved." };
}

export async function deleteUserAction(fd: FormData) {
  const me = await requireUser("admin");
  const id = Number(fd.get("id"));
  if (id === me.id) redirect("/admin/users/?error=self");
  const admins = await queryOne<{ n: number }>("SELECT COUNT(*) n FROM users WHERE role='admin' AND is_active=1 AND id <> ?", [id]);
  if (!Number(admins?.n)) redirect("/admin/users/?error=lastadmin");
  await execute("DELETE FROM users WHERE id = ?", [id]);
  revalidatePath("/admin/users/");
  redirect("/admin/users/?deleted=1");
}

// ───────────────────────────── Account ─────────────────────────────

export async function changePasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const parsed = z
    .object({ current: z.string().min(1, "Enter your current password."), next: passwordRule, confirm: z.string() })
    .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "Passwords do not match." })
    .safeParse({ current: str(fd, "current"), next: str(fd, "next"), confirm: str(fd, "confirm") });
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error) };
  const row = await queryOne<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", [me.id]);
  if (!row || !(await bcrypt.compare(parsed.data.current, row.password_hash))) return { ok: false, message: "Please fix the highlighted fields.", errors: { current: "Current password is incorrect." } };
  await execute("UPDATE users SET password_hash=?, password_changed_at=UTC_TIMESTAMP() WHERE id=?", [await hashPassword(parsed.data.next), me.id]);
  await destroyUserSessions(me.id, true);
  return { ok: true, message: "Password updated. Other devices have been signed out." };
}

export async function signOutEverywhereAction() {
  const me = await requireUser();
  await destroyUserSessions(me.id);
  redirect("/admin/login/");
}
