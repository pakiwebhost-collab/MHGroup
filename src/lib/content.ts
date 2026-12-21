import "server-only";
import fs from "node:fs";
import path from "node:path";
import { cache } from "react";

import type { Block, RenderBlock, Seo } from "./content-types";
export type { Block, RenderBlock, Seo };

export type RawPage = {
  id: number;
  slug: string;
  route: string;
  title: string;
  modified: string;
  seo: Seo;
  /** The live page's banner (an Elementor background image), when it has one. */
  banner?: string | null;
  blocks: Block[];
};

export type PageModel = {
  slug: string;
  route: string;
  title: string;
  h1: string;
  eyebrow: string;
  intro?: string;
  heroImage?: string;
  /** The page's own leading image (shown at the top of the article). */
  leadImage?: string;
  modified: string;
  seo: Seo;
  blocks: RenderBlock[];
  text: string; // plain text for search
};

const CONTENT_DIR = path.join(process.cwd(), "content");
const DECORATIVE = /home02-separator01|bizcorp-home01-box02-shape-img|arrow-right/;

export const getPageIndex = cache((): { slug: string; route: string; title: string }[] => {
  const j = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, "index.json"), "utf8"));
  return j.pages;
});

export const getSpamRoutes = cache((): string[] => {
  const j = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, "index.json"), "utf8"));
  return j.spam;
});

export const getRawPage = cache((slug: string): RawPage | null => {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const file = path.join(CONTENT_DIR, "pages", `${slug}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
});

/** Slugs rendered by the generic page template (special pages have their own routes). */
export const SPECIAL_PAGES = new Set(["home", "about-us", "contact-us", "gallery", "blog", "services", "our-projects"]);

export function listGenericSlugs() {
  return getPageIndex()
    .map((p) => p.slug)
    .filter((s) => !SPECIAL_PAGES.has(s));
}

function stripTags(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#8217;|&rsquo;/g, "’").replace(/\s+/g, " ").trim();
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function isSidebarList(b: Block) {
  return b.type === "list" && b.items.length === 1 && !!b.items[0].href;
}

/** Cleans up legacy Elementor structure into a tidy, render-friendly block list. */
export function normalizeBlocks(blocks: Block[], opts: { navLabels?: Set<string> } = {}): RenderBlock[] {
  const out: RenderBlock[] = [];
  const src = blocks.filter((b) => !(b.type === "image" && DECORATIVE.test(b.src)) && b.type !== "unknown");

  for (let i = 0; i < src.length; i++) {
    const b = src[i];

    // Drop legacy "Request a Call Back" sidebar widget (contained lorem ipsum + fake phone number).
    if (b.type === "heading" && /request a call back/i.test(b.text)) {
      while (i + 1 < src.length && (src[i + 1].type === "html" || src[i + 1].type === "button")) i++;
      continue;
    }

    // Sidebar link lists → removed (the new layout builds its sidebar from the navigation tree).
    if (isSidebarList(b)) {
      let j = i;
      while (j < src.length && isSidebarList(src[j])) j++;
      if (j - i >= 3) {
        // Also drop a bare sidebar title directly above, when it is a nav label. (A heading with a
        // paragraph is page copy on the live site, e.g. the MH Marketing service pages, so it stays.)
        const prev = out[out.length - 1];
        if (prev?.type === "heading" && opts.navLabels?.has(norm(prev.text))) out.pop();
        i = j - 1;
        continue;
      }
    }

    // Consecutive short H4/H5/H6 headings → checklist.
    if (b.type === "heading" && b.level >= 4 && !b.href) {
      const items: string[] = [];
      let j = i;
      while (j < src.length) {
        const c = src[j];
        if (c.type === "heading" && c.level >= 4 && !c.href && c.text.length < 220) {
          items.push(c.text);
          j++;
        } else break;
      }
      if (items.length >= 2) {
        out.push({ type: "checklist", items });
        i = j - 1;
        continue;
      }
    }

    // Consecutive features → feature grid.
    if (b.type === "feature") {
      const items: Extract<Block, { type: "feature" }>[] = [];
      let j = i;
      while (j < src.length && src[j].type === "feature") {
        const f = src[j] as Extract<Block, { type: "feature" }>;
        items.push({ ...f, href: f.href && f.href !== "/" ? f.href : undefined });
        j++;
      }
      out.push({ type: "features", items });
      i = j - 1;
      continue;
    }

    // Counters → stats band.
    if (b.type === "counter") {
      const items: { value: string; suffix: string; title: string }[] = [];
      let j = i;
      while (j < src.length && (src[j].type === "counter" || (src[j].type === "image" && src[j + 1]?.type === "counter"))) {
        const c = src[j];
        if (c.type === "counter") items.push({ value: c.value, suffix: c.suffix, title: c.title });
        j++;
      }
      out.push({ type: "stats", items });
      i = j - 1;
      continue;
    }

    // Consecutive images → image grid.
    if (b.type === "image") {
      const imgs: { src: string; alt: string }[] = [];
      let j = i;
      while (j < src.length && src[j].type === "image") {
        const im = src[j] as Extract<Block, { type: "image" }>;
        imgs.push({ src: im.src, alt: im.alt });
        j++;
      }
      if (imgs.length > 1) {
        out.push({ type: "images", images: imgs });
        i = j - 1;
        continue;
      }
    }

    if (b.type === "list") {
      out.push({ type: "list", items: b.items.map((it) => ({ ...it, href: it.href && it.href !== "/" ? it.href : undefined })) });
      continue;
    }

    if (b.type === "button") {
      if (!b.href || b.href === "#" || b.href === "/") continue; // dead legacy buttons
      out.push(b);
      continue;
    }

    if (b.type === "industries") {
      const last = out[out.length - 1];
      if (last?.type === "industries") {
        last.items = [...new Set([...last.items, ...b.items])];
        continue;
      }
    }

    if (b.type === "gallery") {
      // Merge back-to-back single-image sliders into a single gallery.
      const last = out[out.length - 1];
      if (last?.type === "gallery" && last.variant === "slider" && b.variant === "slider") {
        last.images = [...last.images, ...b.images];
        continue;
      }
      out.push({ ...b, images: b.images.map((im) => ({ ...im })) });
      continue;
    }

    if (b.type === "html") {
      const last = out[out.length - 1];
      if (last?.type === "html" && last.html === b.html) continue;
    }

    out.push(b as RenderBlock);
  }
  return out;
}

export function buildPageModel(raw: RawPage, navLabels?: Set<string>): PageModel {
  const blocks = [...raw.blocks];
  const h1Index = blocks.findIndex((b) => b.type === "heading" && b.level === 1);
  const h1 = h1Index >= 0 ? (blocks[h1Index] as { text: string }).text.replace(/\s+/g, " ").trim() : raw.title;
  let eyebrow = raw.title;

  // Leading title heading + leading image become the hero. When the live page has a banner
  // image of its own, that is the hero and a leading image stays in the content, as it is there.
  let heroImage: string | undefined = raw.banner || undefined;
  let leadImage: string | undefined;
  let cut = 0;
  for (let i = 0; i < Math.min(blocks.length, 4); i++) {
    const b = blocks[i];
    if (b.type === "heading" && b.level !== 1 && i <= 1 && norm(b.text) && (norm(b.text) === norm(raw.title) || i === 0)) {
      eyebrow = b.text.trim();
      cut = i + 1;
    } else if (b.type === "image" && !raw.banner && !heroImage && !DECORATIVE.test(b.src)) {
      heroImage = b.src;
      leadImage = b.src;
      cut = i + 1;
    } else break;
  }
  const h1Block = h1Index >= 0 ? blocks[h1Index] : null;
  const rest = blocks.slice(cut).filter((b) => b !== h1Block);
  const renderBlocks = normalizeBlocks(rest, { navLabels });

  // No banner of its own: the page header uses the site's default banner photo (see PageHero),
  // rather than repeating a photo from the content.

  const text = renderBlocks
    .map((b) => {
      if ("html" in b) return stripTags(b.html);
      if ("text" in b) return b.text;
      if ("items" in b && Array.isArray(b.items))
        return (b.items as unknown[])
          .map((x) => (typeof x === "string" ? x : x && typeof x === "object" ? [(x as { title?: string }).title, (x as { text?: string }).text].filter(Boolean).join(" ") : ""))
          .join(" ");
      return "";
    })
    .join(" ");

  const firstHtml = renderBlocks.find((b) => b.type === "html") as { html: string } | undefined;
  return {
    slug: raw.slug,
    route: raw.route,
    title: raw.title,
    h1,
    eyebrow: eyebrow === h1 ? raw.title : eyebrow,
    intro: raw.seo.description || (firstHtml ? stripTags(firstHtml.html).slice(0, 180) : undefined),
    heroImage,
    leadImage,
    modified: raw.modified,
    seo: raw.seo,
    blocks: renderBlocks,
    text,
  };
}

export { stripTags };
