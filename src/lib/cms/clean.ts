import "server-only";
import { sanitizeRichText } from "../sanitize";
import { BANNER_FIELDS, BLOCK_TYPES, ICON_NAMES, SECTION_TYPES, SEO_FIELDS, type Field, type Section } from "./fields";

/**
 * Cleans what the CMS sends before it is saved: unknown fields and types are dropped, rich text
 * is sanitised, links and images are checked, and lists are capped. Text is stored as plain
 * text and escaped by React when shown, so it can't inject HTML.
 */

const MAX_TEXT = 2_000;
const MAX_TEXTAREA = 10_000;
const MAX_RICH = 200_000;
const MAX_ITEMS = 300;

export type CleanIssue = string;

/** A link: a path on this site, an #anchor, or an http(s)/mailto/tel address. */
export function cleanUrl(v: unknown): string {
  const s = typeof v === "string" ? v.trim().slice(0, 1000) : "";
  if (!s) return "";
  if (/^(\/(?!\/)|#|\?)/.test(s)) return s.replace(/\s/g, "%20");
  if (/^(https?:\/\/|mailto:|tel:)[^\s<>"]+$/i.test(s)) return s;
  return "";
}

/** An image must be a file on this website (uploaded, or from the original site). */
export function cleanImage(v: unknown): string {
  const s = typeof v === "string" ? v.trim().slice(0, 500) : "";
  if (!s) return "";
  try {
    if (/^https?:\/\//i.test(s)) {
      const u = new URL(s);
      if (/(^|\.)mhgroup\.com\.pk$/.test(u.hostname) || u.hostname === "localhost") return cleanImage(u.pathname);
      return "";
    }
  } catch {
    return "";
  }
  return /^\/(wp-content|media)\/[^\s<>"?#]+\.(jpe?g|png|webp|gif|avif|svg)$/i.test(s) ? s : "";
}

function cleanField(f: Field, v: unknown, issues: CleanIssue[], path: string): unknown {
  switch (f.type) {
    case "text":
      return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT) : "";
    case "textarea":
      return typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, MAX_TEXTAREA) : "";
    case "richtext":
      return typeof v === "string" ? sanitizeRichText(v.slice(0, MAX_RICH)) : "";
    case "url": {
      const u = cleanUrl(v);
      if (typeof v === "string" && v.trim() && !u) issues.push(`${path}: “${v.trim().slice(0, 60)}” isn’t a valid link. Use /page/ or https://…`);
      return u;
    }
    case "image": {
      const img = cleanImage(v);
      if (typeof v === "string" && v.trim() && !img) issues.push(`${path}: the image must be uploaded to this website.`);
      return img;
    }
    case "number": {
      const n = Number(v);
      return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
    }
    case "icon":
      return typeof v === "string" && ICON_NAMES.includes(v) ? v : "";
    case "boolean":
      return v === true || v === "true" || v === "on";
    case "select": {
      const s = String(v ?? "");
      return f.options.some(([o]) => o === s) ? s : f.options[0][0];
    }
    case "strings":
      return (Array.isArray(v) ? v : typeof v === "string" ? v.split("\n") : [])
        .map((x) => String(x).replace(/\s+/g, " ").trim().slice(0, MAX_TEXT))
        .filter(Boolean)
        .slice(0, MAX_ITEMS);
    case "list":
      return (Array.isArray(v) ? v : []).slice(0, MAX_ITEMS).map((item, i) => cleanObject(f.fields, item, issues, `${path} ${i + 1}`));
    case "blocks":
      return cleanBlocks(v, issues, path);
  }
}

function cleanObject(fields: Field[], v: unknown, issues: CleanIssue[], path: string): Record<string, unknown> {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  const out: Record<string, unknown> = {};
  for (const f of fields) out[f.key] = cleanField(f, o[f.key], issues, `${path} → ${f.label}`);
  return out;
}

export function cleanBlocks(v: unknown, issues: CleanIssue[], path = "Content"): Section[] {
  return (Array.isArray(v) ? v : []).slice(0, MAX_ITEMS).flatMap((b, i) => {
    const def = BLOCK_TYPES.find((t) => t.type === (b as Section)?.type);
    if (!def) return [];
    return [{ type: def.type, ...cleanObject(def.fields, b, issues, `${path} → ${def.label} ${i + 1}`) }];
  });
}

export function cleanSections(v: unknown, issues: CleanIssue[]): Section[] {
  return (Array.isArray(v) ? v : []).slice(0, 60).flatMap((s, i) => {
    const def = SECTION_TYPES.find((t) => t.type === (s as Section)?.type);
    if (!def) return [];
    return [{ type: def.type, ...cleanObject(def.fields, s, issues, `Section ${i + 1} (${def.label})`) }];
  });
}

export const cleanBanner = (v: unknown, issues: CleanIssue[]) => cleanObject(BANNER_FIELDS, v, issues, "Banner");
export const cleanSeo = (v: unknown, issues: CleanIssue[]) => cleanObject(SEO_FIELDS, v, issues, "SEO");
export const cleanFields = (fields: Field[], v: unknown, issues: CleanIssue[], label: string) => cleanObject(fields, v, issues, label);

/** Plain text of a page, for the site search. */
export function pageText(title: string, banner: Record<string, unknown>, sections: Section[]): string {
  const out: string[] = [title, String(banner.title || ""), String(banner.intro || "")];
  const walk = (v: unknown) => {
    if (typeof v === "string") {
      if (!/^(\/|https?:|#)/.test(v)) out.push(v.replace(/<[^>]+>/g, " "));
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => k !== "type" && walk(x));
  };
  walk(sections);
  return out.join(" ").replace(/&nbsp;|&amp;/g, " ").replace(/\s+/g, " ").trim().slice(0, 200_000);
}
