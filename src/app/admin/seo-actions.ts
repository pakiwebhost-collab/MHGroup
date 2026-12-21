"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { execute, query, queryOne } from "@/lib/db";
import { describeCode } from "@/lib/custom-code";
import { SEO_CACHE_TAG, saveSeoSetting } from "@/lib/seo-settings";
import {
  ID_PATTERNS,
  MAX_CODE_LENGTH,
  MAX_SCHEMA_LENGTH,
  checkRedirect,
  extractId,
  extractPixelId,
  extractVerificationToken,
  findLoop,
  parseJsonLd,
  parseTargets,
} from "@/lib/seo-config";
import { SITE_URL } from "@/lib/site";
import type { FormState } from "./actions";

// Every action here needs an administrator: these settings put code on every public page.

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};
const on = (fd: FormData, k: string) => fd.get(k) === "on";

/** Applies the change to the live website: clears the settings cache and refreshes all pages. */
function refreshSite() {
  updateTag(SEO_CACHE_TAG);
  revalidatePath("/", "layout");
}

// Full URLs on this website are accepted and turned into paths: the configured address and the live domain.
const siteHosts = () => [new URL(SITE_URL).hostname, "mhgroup.com.pk"];

// ───────────────────────────── Tracking & verification ─────────────────────────────

export async function saveTrackingAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const errors: Record<string, string> = {};

  const ga4 = { enabled: on(fd, "ga4_enabled"), id: str(fd, "ga4_id").trim() ? extractId(str(fd, "ga4_id"), "ga4") : "" };
  const gtm = { enabled: on(fd, "gtm_enabled"), id: str(fd, "gtm_id").trim() ? extractId(str(fd, "gtm_id"), "gtm") : "" };
  const metaPixel = { enabled: on(fd, "pixel_enabled"), id: str(fd, "pixel_id").trim() ? extractPixelId(str(fd, "pixel_id")) : "" };
  const verification = {
    enabled: on(fd, "verify_enabled"),
    google: str(fd, "google").trim() ? extractVerificationToken(str(fd, "google")) : "",
    bing: str(fd, "bing").trim() ? extractVerificationToken(str(fd, "bing")) : "",
  };

  if (ga4.id && !ID_PATTERNS.ga4.test(ga4.id)) errors.ga4_id = "A GA4 Measurement ID looks like G-XXXXXXXXXX.";
  if (ga4.enabled && !ga4.id) errors.ga4_id = "Enter the Measurement ID, or switch Google Analytics off.";
  if (gtm.id && !ID_PATTERNS.gtm.test(gtm.id)) errors.gtm_id = "A Tag Manager container ID looks like GTM-XXXXXXX.";
  if (gtm.enabled && !gtm.id) errors.gtm_id = "Enter the container ID, or switch Tag Manager off.";
  if (metaPixel.id && !ID_PATTERNS.metaPixel.test(metaPixel.id)) errors.pixel_id = "A Meta Pixel ID is a number of about 15–16 digits.";
  if (metaPixel.enabled && !metaPixel.id) errors.pixel_id = "Enter the Pixel ID, or switch Meta Pixel off.";
  if (verification.google && !ID_PATTERNS.verification.test(verification.google)) errors.google = "Paste the code from Search Console (the content=\"…\" value).";
  if (verification.bing && !ID_PATTERNS.verification.test(verification.bing)) errors.bing = "Paste the code from Bing Webmaster Tools (the content=\"…\" value).";
  if (verification.enabled && !verification.google && !verification.bing) errors.google = "Enter a verification code, or switch verification off.";
  if (Object.keys(errors).length) return { ok: false, message: "Please check the highlighted fields.", errors };

  await saveSeoSetting("ga4", ga4, user.id);
  await saveSeoSetting("gtm", gtm, user.id);
  await saveSeoSetting("metaPixel", metaPixel, user.id);
  await saveSeoSetting("verification", verification, user.id);
  refreshSite();
  const live = [ga4.enabled && "Google Analytics", gtm.enabled && "Tag Manager", metaPixel.enabled && "Meta Pixel", verification.enabled && "verification"].filter(Boolean);
  return { ok: true, message: live.length ? `Saved. Live on the website: ${live.join(", ")}.` : "Saved. All tracking is switched off." };
}

// ───────────────────────────── Custom header / footer code ─────────────────────────────

export async function saveCustomCodeAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const head = { enabled: on(fd, "head_enabled"), code: str(fd, "head_code").replace(/\r\n/g, "\n").trim() };
  const footer = { enabled: on(fd, "footer_enabled"), code: str(fd, "footer_code").replace(/\r\n/g, "\n").trim() };
  const errors: Record<string, string> = {};
  for (const [k, v] of [["head_code", head], ["footer_code", footer]] as const) {
    if (v.code.length > MAX_CODE_LENGTH) errors[k] = `Too long (${v.code.length.toLocaleString()} characters; the limit is ${MAX_CODE_LENGTH.toLocaleString()}).`;
    else if (/<\?php/i.test(v.code)) errors[k] = "PHP code can’t run on this website. Paste only HTML, <script>, <meta>, <link> or <style> code.";
    else if (v.enabled && !v.code) errors[k] = "Add code, or switch this box off.";
  }
  if (Object.keys(errors).length) return { ok: false, message: "Please check the highlighted fields.", errors };

  await saveSeoSetting("headCode", head, user.id);
  await saveSeoSetting("footerCode", footer, user.id);
  refreshSite();
  const parts = [head.enabled && `header: ${describeCode(head.code)}`, footer.enabled && `footer: ${describeCode(footer.code)}`].filter(Boolean);
  return { ok: true, message: parts.length ? `Saved and live — ${parts.join("; ")}.` : "Saved. Custom code is switched off." };
}

// ───────────────────────────── Schema markup ─────────────────────────────

export async function saveBuiltInSchemaAction(fd: FormData) {
  const user = await requireUser("admin");
  await saveSeoSetting("builtInSchema", { enabled: on(fd, "enabled") }, user.id);
  refreshSite();
  redirect("/admin/seo/schema/?saved=builtin");
}

export async function saveSchemaAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const id = Number(str(fd, "id")) || null;
  const name = str(fd, "name").trim();
  const scope = str(fd, "scope");
  const targets = scope === "pages" ? parseTargets(str(fd, "targets")) : [];
  const code = str(fd, "json_ld");
  const errors: Record<string, string> = {};
  if (name.length < 2 || name.length > 150) errors.name = "Give this schema a short name (e.g. “FAQ – Calibration page”).";
  if (scope === "pages" && !targets.length) errors.targets = "List at least one page, e.g. /calibration/.";
  if (targets.some((t) => t.startsWith("/admin"))) errors.targets = "Schema can only be added to website pages.";
  if (code.length > MAX_SCHEMA_LENGTH) errors.json_ld = "This code is too long.";
  const parsed = parseJsonLd(code);
  if (!parsed.ok) errors.json_ld = parsed.error;
  if (Object.keys(errors).length || !parsed.ok) return { ok: false, message: "Please check the highlighted fields.", errors };

  const active = on(fd, "is_active") ? 1 : 0;
  const targetText = targets.length ? targets.join("\n") : null;
  if (id) {
    await execute("UPDATE schema_markup SET name = ?, target_paths = ?, json_ld = ?, is_active = ?, updated_by = ? WHERE id = ?", [name, targetText, parsed.json, active, user.id, id]);
  } else {
    await execute("INSERT INTO schema_markup (name, target_paths, json_ld, is_active, updated_by) VALUES (?, ?, ?, ?, ?)", [name, targetText, parsed.json, active, user.id]);
  }
  refreshSite();
  redirect(`/admin/seo/schema/?saved=${encodeURIComponent(parsed.types.join(", "))}`);
}

export async function toggleSchemaAction(fd: FormData) {
  await requireUser("admin");
  await execute("UPDATE schema_markup SET is_active = 1 - is_active WHERE id = ?", [Number(str(fd, "id"))]);
  refreshSite();
  redirect("/admin/seo/schema/");
}

export async function deleteSchemaAction(fd: FormData) {
  await requireUser("admin");
  await execute("DELETE FROM schema_markup WHERE id = ?", [Number(str(fd, "id"))]);
  refreshSite();
  redirect("/admin/seo/schema/?deleted=1");
}

// ───────────────────────────── Redirects ─────────────────────────────

export async function saveRedirectAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const id = Number(str(fd, "id")) || null;
  const status = Number(str(fd, "status_code")) || 301;
  const checked = checkRedirect({ source: str(fd, "source"), destination: str(fd, "destination"), status }, siteHosts());
  if (!checked.ok) return { ok: false, message: "Please check the highlighted fields.", errors: checked.errors };
  const note = str(fd, "note").trim().slice(0, 255) || null;
  const active = on(fd, "is_active") ? 1 : 0;

  const dup = await queryOne<{ id: number }>("SELECT id FROM redirects WHERE source_path = ? AND id <> ? LIMIT 1", [checked.source, id ?? 0]);
  if (dup) return { ok: false, message: "Please check the highlighted fields.", errors: { source: "A redirect for this path already exists. Edit that one instead." } };

  if (active) {
    const others = await query<{ source_path: string; destination: string }>("SELECT source_path, destination FROM redirects WHERE is_active = 1 AND id <> ?", [id ?? 0]);
    const loop = findLoop(checked.source, checked.destination, others);
    if (loop) return { ok: false, message: loop, errors: { destination: loop } };
  }

  if (id) {
    await execute("UPDATE redirects SET source_path = ?, destination = ?, status_code = ?, is_active = ?, note = ?, updated_by = ? WHERE id = ?", [checked.source, checked.destination, status, active, note, user.id, id]);
  } else {
    await execute("INSERT INTO redirects (source_path, destination, status_code, is_active, note, updated_by) VALUES (?, ?, ?, ?, ?, ?)", [checked.source, checked.destination, status, active, note, user.id]);
  }
  revalidatePath("/sitemap.xml");
  redirect(`/admin/seo/redirects/?saved=${encodeURIComponent(checked.source)}`);
}

export async function toggleRedirectAction(fd: FormData) {
  await requireUser("admin");
  const id = Number(str(fd, "id"));
  const r = await queryOne<{ source_path: string; destination: string; is_active: number }>("SELECT source_path, destination, is_active FROM redirects WHERE id = ?", [id]);
  if (!r) redirect("/admin/seo/redirects/");
  if (!r.is_active) {
    // Switching on: make sure it doesn't create a loop with the others.
    const others = await query<{ source_path: string; destination: string }>("SELECT source_path, destination FROM redirects WHERE is_active = 1 AND id <> ?", [id]);
    if (findLoop(r.source_path, r.destination, others)) redirect("/admin/seo/redirects/?error=loop");
  }
  await execute("UPDATE redirects SET is_active = 1 - is_active WHERE id = ?", [id]);
  redirect("/admin/seo/redirects/");
}

export async function deleteRedirectAction(fd: FormData) {
  await requireUser("admin");
  await execute("DELETE FROM redirects WHERE id = ?", [Number(str(fd, "id"))]);
  redirect("/admin/seo/redirects/?deleted=1");
}
