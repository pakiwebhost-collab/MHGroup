// SEO Settings: types, defaults and validation shared by the CMS, the website and the proxy.
// (No server-only imports here: the CMS forms use the same rules in the browser.)

export type SeoSettings = {
  ga4: { enabled: boolean; id: string };
  gtm: { enabled: boolean; id: string };
  verification: { enabled: boolean; google: string; bing: string };
  metaPixel: { enabled: boolean; id: string };
  headCode: { enabled: boolean; code: string };
  footerCode: { enabled: boolean; code: string };
  builtInSchema: { enabled: boolean };
};

export const SETTING_KEYS = ["ga4", "gtm", "verification", "metaPixel", "headCode", "footerCode", "builtInSchema"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export const DEFAULT_SEO_SETTINGS: SeoSettings = {
  ga4: { enabled: false, id: "" },
  gtm: { enabled: false, id: "" },
  verification: { enabled: false, google: "", bing: "" },
  metaPixel: { enabled: false, id: "" },
  headCode: { enabled: false, code: "" },
  footerCode: { enabled: false, code: "" },
  builtInSchema: { enabled: true },
};

/** Maximum size of each custom code box. */
export const MAX_CODE_LENGTH = 30_000;
export const MAX_SCHEMA_LENGTH = 60_000;

export const ID_PATTERNS = {
  ga4: /^G-[A-Z0-9]{4,16}$/,
  gtm: /^GTM-[A-Z0-9]{4,12}$/,
  metaPixel: /^\d{8,20}$/,
  verification: /^[A-Za-z0-9_\-+=.:]{6,120}$/,
};

/**
 * Accepts either the bare token or the whole tag Google/Bing give you, e.g.
 * <meta name="google-site-verification" content="abc123" />, and returns the token.
 */
export function extractVerificationToken(input: string): string {
  const v = input.trim();
  const m = v.match(/content\s*=\s*["']([^"']+)["']/i);
  return (m ? m[1] : v).trim();
}

/** Accepts "G-XXXX", a gtag snippet, or a GTM snippet and returns the ID in upper case. */
export function extractId(input: string, kind: "ga4" | "gtm"): string {
  const v = input.trim();
  const m = kind === "ga4" ? v.match(/G-[A-Z0-9]{4,16}/i) : v.match(/GTM-[A-Z0-9]{4,12}/i);
  return (m ? m[0] : v).toUpperCase();
}

export function extractPixelId(input: string): string {
  const v = input.trim();
  const m = v.match(/fbq\(\s*['"]init['"]\s*,\s*['"](\d{8,20})['"]/) || v.match(/\b(\d{8,20})\b/);
  return m ? m[1] : v;
}

// ───────────────────────────── Redirects ─────────────────────────────

export const REDIRECT_CODES = [301, 302] as const;

/** Paths that can never be redirected (the CMS, framework files, uploads, the home page). */
const PROTECTED = /^\/(admin|_next|api|media|wp-content)(\/|$)/;

/**
 * Normalises a path for storing and matching: lowercase, decoded, no query string or hash,
 * leading slash, and a trailing slash unless it ends in a file name (e.g. /brochure.pdf).
 */
export function normalizePath(input: string): string {
  let p = input.trim();
  try {
    if (/^https?:\/\//i.test(p)) p = new URL(p).pathname;
  } catch {
    /* keep as typed */
  }
  p = p.split("#")[0].split("?")[0];
  try {
    p = decodeURI(p);
  } catch {
    /* keep encoded */
  }
  p = p.toLowerCase().replace(/\/{2,}/g, "/");
  if (!p.startsWith("/")) p = `/${p}`;
  if (p !== "/" && !p.endsWith("/") && !/\.[a-z0-9]{1,5}$/.test(p)) p = `${p}/`;
  return p;
}

export type RedirectInput = { source: string; destination: string; status: number };

/** Validates a redirect and returns the cleaned values, or field errors. */
export function checkRedirect(input: RedirectInput, siteHosts: string[]): { ok: true; source: string; destination: string } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const rawSource = input.source.trim();
  let source = "";
  if (!rawSource) errors.source = "Enter the old path, e.g. /old-page/.";
  else if (/^https?:\/\//i.test(rawSource) && !sameHost(rawSource, siteHosts)) errors.source = "The old URL must be on this website. Enter just its path, e.g. /old-page/.";
  else if (/\s/.test(rawSource.replace(/^\s+|\s+$/g, ""))) errors.source = "The path can’t contain spaces.";
  else {
    source = normalizePath(rawSource);
    if (source === "/") errors.source = "The home page can’t be redirected.";
    else if (PROTECTED.test(source)) errors.source = "This part of the site (CMS, system files or uploads) can’t be redirected.";
    else if (source.length > 500) errors.source = "The path is too long.";
  }

  let destination = input.destination.trim();
  if (!destination) errors.destination = "Enter where visitors should go, e.g. /new-page/ or https://…";
  else if (/^https?:\/\//i.test(destination)) {
    try {
      const u = new URL(destination);
      if (sameHost(destination, siteHosts)) destination = `${normalizePath(u.pathname)}${u.search}${u.hash}`;
      else if (u.protocol !== "https:" && u.protocol !== "http:") errors.destination = "Use an http(s) address.";
    } catch {
      errors.destination = "That isn’t a valid URL.";
    }
  } else if (destination.startsWith("/") && !destination.startsWith("//")) {
    const [path, rest = ""] = destination.split(/(?=[?#])/);
    destination = `${normalizePath(path)}${rest}`;
  } else errors.destination = "Start with / for a page on this site, or https:// for another website.";
  if (/\s/.test(destination)) errors.destination = "The destination can’t contain spaces.";
  if (destination.length > 1000) errors.destination = "The destination is too long.";

  if (!errors.source && !errors.destination && destination.startsWith("/") && normalizePath(destination) === source)
    errors.destination = "The destination is the same as the old path, which would loop forever.";

  if (!(REDIRECT_CODES as readonly number[]).includes(input.status)) errors.status = "Choose 301 or 302.";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, source, destination };
}

function sameHost(url: string, siteHosts: string[]) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "");
    return h === "localhost" || siteHosts.some((s) => s.replace(/^www\./, "") === h);
  } catch {
    return false;
  }
}

/**
 * Follows the chain starting at `destination` through the given redirects and reports
 * a loop back to `source` (A → B → A) or an over-long chain.
 */
export function findLoop(source: string, destination: string, others: { source_path: string; destination: string }[]): string | null {
  const map = new Map(others.map((r) => [r.source_path, r.destination]));
  const seen = [source];
  let next = destination;
  for (let i = 0; i < 10; i++) {
    if (!next.startsWith("/")) return null; // leaves the site
    const key = normalizePath(next);
    if (seen.includes(key)) return `This would create a redirect loop: ${[...seen, key].join(" → ")}`;
    const hop = map.get(key);
    if (!hop) return null;
    seen.push(key);
    next = hop;
  }
  return "This would create a chain of more than 10 redirects.";
}

// ───────────────────────────── Schema ─────────────────────────────

/** Strips a pasted <script type="application/ld+json"> wrapper and parses the JSON. */
export function parseJsonLd(input: string): { ok: true; json: string; types: string[] } | { ok: false; error: string } {
  const raw = input
    .trim()
    .replace(/^<script[^>]*>/i, "")
    .replace(/<\/script>\s*$/i, "")
    .trim();
  if (!raw) return { ok: false, error: "Paste the JSON-LD code." };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    return { ok: false, error: `This isn’t valid JSON: ${(e as Error).message}` };
  }
  const items = Array.isArray(data) ? data : [data];
  if (!items.length || items.some((x) => !x || typeof x !== "object" || Array.isArray(x))) return { ok: false, error: "JSON-LD must be an object (or a list of objects)." };
  const types: string[] = [];
  for (const it of items as Record<string, unknown>[]) {
    const ctx = JSON.stringify(it["@context"] ?? "");
    if (!/schema\.org/i.test(ctx)) return { ok: false, error: "Each item needs \"@context\": \"https://schema.org\"." };
    const graph = Array.isArray(it["@graph"]) ? (it["@graph"] as Record<string, unknown>[]) : [it];
    for (const g of graph) {
      const t = g?.["@type"];
      if (!t) return { ok: false, error: "Each item needs an \"@type\" (e.g. \"Organization\", \"FAQPage\")." };
      types.push(...(Array.isArray(t) ? t.map(String) : [String(t)]));
    }
  }
  return { ok: true, json: JSON.stringify(data, null, 2), types };
}

/** Target paths, one per line → normalised list; empty = every page. */
export function parseTargets(input: string): string[] {
  return [...new Set(input.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean).map(normalizePath))];
}
