// Scrapes content, SEO metadata and images from the live WordPress site
// into structured JSON under content/ and images under public/wp-content/uploads/.
// Usage: node scripts/scrape.mjs            (pages, posts, homepage and images)
//        node scripts/scrape.mjs --pages    (pages and their images only; posts are left alone)
import * as cheerio from "cheerio";
import fs from "node:fs/promises";
import path from "node:path";

const SITE = "https://mhgroup.com.pk";
const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "content");
const PUB = path.join(ROOT, "public");
const UA = "Mozilla/5.0 (site-migration)";

// Spam / junk posts injected into the WordPress site — excluded and served as 410.
const SPAM = /1xbet|casino|amunra|lolo-casino|jack-casino|test-post-/i;

const images = new Set();
const PAGES_ONLY = process.argv.includes("--pages");

async function get(url, type = "json") {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA } });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return type === "json" ? await r.json() : type === "text" ? await r.text() : Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (i === 3) throw e;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
}

function decode(s = "") {
  return cheerio.load(`<p>${s}</p>`)("p").text().trim();
}

function localImg(src) {
  if (!src) return null;
  try {
    const u = new URL(src, SITE);
    if (u.hostname !== "mhgroup.com.pk" || !u.pathname.startsWith("/wp-content/uploads/")) return null;
    images.add(u.pathname);
    return decodeURI(u.pathname);
  } catch {
    return null;
  }
}

function seoFrom(y = {}) {
  return {
    title: decode(y.title || ""),
    description: decode(y.description || ""),
    canonical: y.canonical || "",
    robots: y.robots ? [y.robots.index, y.robots.follow].filter(Boolean).join(", ") : "index, follow",
    ogTitle: decode(y.og_title || ""),
    ogDescription: decode(y.og_description || ""),
    ogImage: y.og_image?.[0]?.url ? localImg(y.og_image[0].url) : null,
    ogType: y.og_type || "website",
    publishedTime: y.article_published_time || null,
    modifiedTime: y.article_modified_time || null,
  };
}

const ALLOWED_INLINE = new Set(["a", "strong", "b", "em", "i", "br", "span", "u", "sup", "sub"]);

// Normalise rich text HTML: keep semantic tags only, rewrite links/images to local paths.
function cleanHtml($, el) {
  const $el = $(el).clone();
  $el.find("script,style,noscript,svg,form,iframe").remove();
  $el.find("*").each((_, n) => {
    const tag = n.tagName?.toLowerCase();
    const keep = ["p", "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6", "table", "thead", "tbody", "tr", "td", "th", "blockquote", "img", "figure", "figcaption", ...ALLOWED_INLINE];
    if (!keep.includes(tag)) {
      $(n).replaceWith($(n).contents());
      return;
    }
    const attrs = { ...n.attribs };
    for (const a of Object.keys(attrs)) {
      if (!["href", "src", "alt", "data-lazy-src", "colspan", "rowspan"].includes(a)) $(n).removeAttr(a);
    }
    if (tag === "img") {
      const src = localImg($(n).attr("data-lazy-src") || $(n).attr("src"));
      $(n).removeAttr("data-lazy-src");
      if (!src) $(n).remove();
      else $(n).attr("src", src).attr("loading", "lazy");
    }
    if (tag === "a") {
      const href = $(n).attr("href") || "";
      $(n).attr("href", toLocalHref(href));
    }
  });
  return $el.html()?.replace(/​/g, "").replace(/\s+/g, " ").replace(/<p>\s*(&nbsp;)?\s*<\/p>/g, "").trim() || "";
}

function toLocalHref(href) {
  if (!href) return "#";
  try {
    const u = new URL(href, SITE);
    if (u.hostname === "mhgroup.com.pk" || u.hostname === "www.mhgroup.com.pk") {
      let p = u.pathname.toLowerCase();
      if (!p.endsWith("/") && !path.extname(p)) p += "/";
      return p + (u.hash || "");
    }
    return href;
  } catch {
    return href;
  }
}

// Turn Elementor markup into an ordered list of content blocks.
function blocksFrom(html) {
  const $ = cheerio.load(html);
  const blocks = [];
  const seen = new Set();
  $(".elementor-widget").each((_, w) => {
    if ($(w).parents(".elementor-widget").length) return; // nested
    // Skip what the live site hides on desktop (mobile-only variants and switched-off sections).
    if ($(w).closest(".elementor-hidden-desktop").length) return;
    const cls = ($(w).attr("class") || "").split(/\s+/).find((c) => c.startsWith("elementor-widget-") && c !== "elementor-widget-container") || "";
    const type = ($(w).attr("data-widget_type") || "").split(".")[0] || cls.replace("elementor-widget-", "");
    const $w = $(w);
    switch (type) {
      case "heading": {
        const h = $w.find("h1,h2,h3,h4,h5,h6,p,span,div.elementor-heading-title").first();
        const text = h.text().replace(/​/g, "").trim();
        if (!text) break;
        const tag = h.prop("tagName")?.toLowerCase();
        const level = /^h[1-6]$/.test(tag) ? Number(tag[1]) : 0;
        const link = $w.find("a").attr("href");
        blocks.push({ type: "heading", level, text, ...(link ? { href: toLocalHref(link) } : {}) });
        break;
      }
      case "text-editor": {
        const c = $w.find(".elementor-widget-container").first();
        const h = cleanHtml($, c.length ? c : $w);
        if (h && !seen.has(h)) {
          seen.add(h);
          blocks.push({ type: "html", html: h });
        }
        break;
      }
      case "image": {
        const img = $w.find("img").first();
        const src = localImg(img.attr("data-lazy-src") || img.attr("src"));
        if (src && !/arrow-right|arrow/.test(src)) blocks.push({ type: "image", src, alt: img.attr("alt") || "", caption: $w.find("figcaption").text().trim() || undefined });
        break;
      }
      case "icon-list": {
        const items = $w.find("li").map((_, li) => ({ text: $(li).text().trim(), href: $(li).find("a").attr("href") ? toLocalHref($(li).find("a").attr("href")) : undefined })).get().filter((i) => i.text);
        if (items.length) blocks.push({ type: "list", items });
        break;
      }
      case "icon-box":
      case "image-box":
      case "elementskit-icon-box":
      case "elementskit-image-box": {
        const title = $w.find("h1,h2,h3,h4,h5,h6,.elementor-icon-box-title,.elementskit-info-box-title").first().text().trim();
        const desc = $w.find("p,.elementor-icon-box-description,.elementor-image-box-description").first().text().trim();
        const img = $w.find("img").first();
        const href = $w.find("a").attr("href");
        if (title || desc) blocks.push({ type: "feature", title, text: desc, image: localImg(img.attr("data-lazy-src") || img.attr("src")) || undefined, href: href ? toLocalHref(href) : undefined });
        break;
      }
      case "button":
      case "elementskit-button": {
        const a = $w.find("a").first();
        const text = a.text().trim();
        if (text) blocks.push({ type: "button", text, href: toLocalHref(a.attr("href") || "#") });
        break;
      }
      case "video": {
        const s = $w.attr("data-settings") || "";
        try {
          const j = JSON.parse(s);
          const url = j.youtube_url || j.hosted_url?.url || j.vimeo_url;
          if (url) blocks.push({ type: "video", url });
        } catch {}
        break;
      }
      case "accordion":
      case "toggle":
      case "elementskit-accordion":
      case "n-accordion": {
        const items = [];
        $w.find(".elementor-tab-title, .elementskit-btn-link, details > summary").each((i, t) => {
          const title = $(t).text().trim();
          const body = $(t).closest(".elementor-accordion-item, .elementor-toggle-item, .elementskit-card, details").find(".elementor-tab-content, .elementskit-card-body, .e-n-accordion-item > div").first();
          if (title) items.push({ q: title, a: body.length ? cleanHtml($, body) : "" });
        });
        if (items.length) blocks.push({ type: "faq", items });
        break;
      }
      case "counter": {
        blocks.push({ type: "counter", value: $w.find(".elementor-counter-number").attr("data-to-value") || "", suffix: $w.find(".elementor-counter-number-suffix").text().trim(), title: $w.find(".elementor-counter-title").text().trim() });
        break;
      }
      case "image-gallery":
      case "gallery":
      case "image-carousel":
      case "media-carousel":
      case "elementskit-image-comparison": {
        const imgs = $w.find("img, a[href$='.webp'], a[href$='.jpg'], a[href$='.png'], a[href$='.jpeg']").map((_, i) => {
          const s = $(i).is("a") ? $(i).attr("href") : $(i).attr("data-lazy-src") || $(i).attr("src");
          return { src: localImg(s), alt: $(i).attr("alt") || "" };
        }).get().filter((i) => i.src);
        const uniq = [...new Map(imgs.map((i) => [i.src, i])).values()];
        if (uniq.length) blocks.push({ type: "gallery", images: uniq });
        break;
      }
      case "testimonial":
      case "elementskit-testimonial": {
        blocks.push({ type: "testimonial", text: $w.find(".elementor-testimonial-content, .ekit_testimonial_content, p").first().text().trim(), name: $w.find(".elementor-testimonial-name, .ekit-testimonial--name, strong").first().text().trim() });
        break;
      }
      case "elementskit-heading": {
        const h = $w.find("h1,h2,h3,h4,h5,h6").first();
        const text = h.text().replace(/​/g, "").trim();
        if (text) blocks.push({ type: "heading", level: Number(h.prop("tagName")[1]) || 2, text });
        const sub = $w.find(".elementskit-section-subtitle, .ekit-heading--subtitle").first().text().trim();
        if (sub) blocks.push({ type: "eyebrow", text: sub });
        const desc = $w.find(".ekit-heading__description").first();
        if (desc.length) blocks.push({ type: "html", html: cleanHtml($, desc) });
        break;
      }
      case "ha-flip-box": {
        blocks.push({ type: "feature", variant: "flip", title: $w.find(".ha-flip-box-heading").first().text().trim(), subtitle: $w.find(".ha-flip-box-front .ha-desc").text().trim(), text: $w.find(".ha-flip-box-back .ha-desc").text().trim() });
        break;
      }
      case "ha-infobox": {
        const a = $w.find("a").attr("href");
        blocks.push({ type: "feature", title: $w.find(".ha-infobox-title").text().trim(), text: $w.find(".ha-infobox-text").text().trim(), href: a ? toLocalHref(a) : undefined, image: localImg($w.find("img").attr("data-lazy-src") || $w.find("img").attr("src")) || undefined });
        break;
      }
      case "eael-counter": {
        blocks.push({ type: "counter", value: $w.find(".eael-counter-number").attr("data-to") || "", suffix: $w.find(".eael-counter-number-suffix").text().trim(), title: $w.find(".eael-counter-title").text().trim() });
        break;
      }
      case "ha-slider": {
        const imgs = $w.find("img").map((_, i) => ({ src: localImg($(i).attr("data-lazy-src") || $(i).attr("src")), alt: $(i).attr("alt") || "" })).get().filter((i) => i.src);
        if (imgs.length) blocks.push({ type: "gallery", variant: "slider", images: imgs });
        break;
      }
      case "ha-justified-gallery": {
        const filters = {};
        $w.find(".ha-filter__item").each((_, b) => {
          const f = ($(b).attr("data-filter") || "").replace(".", "");
          if (f && f !== "*") filters[f] = $(b).text().replace(/ /g, " ").trim();
        });
        const imgs = $w.find(".ha-justified-grid__item").map((_, a) => {
          const cls = ($(a).attr("class") || "").split(/\s+/).find((c) => c.startsWith("__fltr-"));
          const img = $(a).find("img");
          return { src: localImg($(a).attr("data-mfp-src") || img.attr("data-lazy-src") || img.attr("src")), alt: img.attr("alt") || "", category: filters[cls] || undefined };
        }).get().filter((i) => i.src);
        if (imgs.length) blocks.push({ type: "gallery", variant: "filter", categories: Object.values(filters), images: imgs });
        break;
      }
      case "ha-advanced-slider": {
        const slides = $w.find(".ha-slider-slide").map((_, s) => {
          const bg = ($(s).attr("style") || "").match(/url\(([^)]+)\)/)?.[1];
          return { title: $(s).find(".ha-slider-content-sub-title, .ha-slider-content-title").first().text().replace(/​/g, "").trim(), text: $(s).find(".ha-slider-content-description").text().trim(), href: toLocalHref($(s).find("a").attr("href") || ""), image: localImg(bg) || undefined };
        }).get();
        blocks.push({ type: "slides", slides });
        break;
      }
      case "ha-image-stack-group": {
        const items = $w.find("[tooltip]").map((_, i) => $(i).attr("tooltip")).get();
        if (items.length) blocks.push({ type: "industries", items });
        break;
      }
      case "icon":
      case "spacer":
      case "divider":
        break;
      default: {
        // capture any stray images / text so nothing gets lost
        const img = $w.find("img").first();
        const src = localImg(img.attr("data-lazy-src") || img.attr("src"));
        const text = $w.text().replace(/\s+/g, " ").trim();
        blocks.push({ type: "unknown", widget: type, ...(src ? { src } : {}), ...(text ? { text: text.slice(0, 500) } : {}) });
      }
    }
  });
  return blocks;
}

// The page banner is an Elementor background image set in the page's CSS file: take the
// first element on the page (that is shown on desktop) that has one.
async function bannerFor(id, html) {
  let css;
  try {
    css = await get(`${SITE}/wp-content/uploads/elementor/css/post-${id}.css`, "text");
  } catch {
    return null;
  }
  const $ = cheerio.load(html);
  let best = null;
  for (const m of css.matchAll(/([^{}]+)\{([^}]*background-image:url\("?([^")]+)"?\)[^}]*)\}/g)) {
    if (/:hover|@media/.test(m[1])) continue;
    const el = m[1].match(/elementor-element-([a-z0-9]+)/);
    if (!el) continue;
    const node = $(`[data-id="${el[1]}"]`).first();
    if (!node.length || node.closest(".elementor-hidden-desktop").length) continue;
    const pos = html.indexOf(`data-id="${el[1]}"`);
    if (!best || pos < best.pos) best = { pos, src: m[3] };
  }
  return best ? localImg(best.src) : null;
}

async function all(endpoint) {
  const out = [];
  for (let page = 1; ; page++) {
    const url = `${SITE}/wp-json/wp/v2/${endpoint}${endpoint.includes("?") ? "&" : "?"}per_page=100&page=${page}`;
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (!r.ok) break;
    const j = await r.json();
    out.push(...j);
    const total = Number(r.headers.get("x-wp-totalpages") || 1);
    if (page >= total) break;
  }
  return out;
}

async function main() {
  await fs.mkdir(path.join(OUT, "pages"), { recursive: true });
  await fs.mkdir(path.join(OUT, "posts"), { recursive: true });

  // ---------- Pages ----------
  const pages = await all("pages?_fields=id,slug,link,title,content,parent,yoast_head_json,modified,featured_media");
  console.log(`pages: ${pages.length}`);
  const pageIndex = [];
  for (const p of pages) {
    const route = new URL(p.link).pathname;
    const data = {
      id: p.id,
      slug: p.slug,
      route,
      title: decode(p.title.rendered),
      modified: p.modified,
      seo: seoFrom(p.yoast_head_json),
      banner: await bannerFor(p.id, p.content.rendered),
      blocks: blocksFrom(p.content.rendered),
    };
    pageIndex.push({ slug: p.slug, route, title: data.title });
    await fs.writeFile(path.join(OUT, "pages", `${p.slug}.json`), JSON.stringify(data, null, 1));
  }

  if (PAGES_ONLY) {
    await downloadImages();
    return;
  }

  // ---------- Posts ----------
  const posts = await all("posts?_embed=wp:featuredmedia,wp:term&_fields=id,slug,link,date,modified,title,content,excerpt,yoast_head_json,_links,_embedded");
  const keep = posts.filter((p) => !SPAM.test(p.slug) && !SPAM.test(p.title.rendered));
  const spam = posts.filter((p) => !keep.includes(p));
  console.log(`posts: ${posts.length}, kept ${keep.length}, spam ${spam.length}`);
  const postIndex = [];
  for (const p of keep) {
    const $ = cheerio.load(`<div id="root">${p.content.rendered}</div>`);
    // Elementor-built posts: flatten widget containers
    const html = cleanHtml($, $("#root"));
    const fm = p._embedded?.["wp:featuredmedia"]?.[0];
    const terms = (p._embedded?.["wp:term"] || []).flat();
    const cats = terms.filter((t) => t.taxonomy === "category").map((t) => decode(t.name));
    const tags = terms.filter((t) => t.taxonomy === "post_tag").map((t) => decode(t.name));
    const post = {
      id: p.id,
      slug: p.slug,
      route: new URL(p.link).pathname,
      title: decode(p.title.rendered),
      date: p.date,
      modified: p.modified,
      excerpt: decode(p.excerpt.rendered).replace(/\s*\[…\]|\s*\[&hellip;\]/g, "…"),
      featuredImage: fm?.source_url ? localImg(fm.source_url) : null,
      featuredAlt: fm?.alt_text || "",
      categories: cats,
      tags,
      seo: seoFrom(p.yoast_head_json),
      html,
    };
    postIndex.push({ slug: post.slug, route: post.route, title: post.title, date: post.date });
    await fs.writeFile(path.join(OUT, "posts", `${p.slug}.json`), JSON.stringify(post, null, 1));
  }

  // ---------- Homepage (rendered HTML: header/footer/menus/hero) ----------
  const homeHtml = await get(`${SITE}/`, "text");
  const $h = cheerio.load(homeHtml);
  $h("img").each((_, i) => localImg($h(i).attr("data-lazy-src") || $h(i).attr("src")));
  $h("[data-lazy-src],[data-bg]").each((_, i) => localImg($h(i).attr("data-lazy-src") || $h(i).attr("data-bg")));
  const bgs = homeHtml.match(/https?:\/\/mhgroup\.com\.pk\/wp-content\/uploads\/[^"'\s)\\]+\.(?:webp|jpe?g|png|gif|svg|mp4|ico)/gi) || [];
  bgs.forEach((b) => localImg(b));
  await fs.writeFile(path.join(OUT, "_home.raw.html"), homeHtml);

  // Elementor CSS files may reference background images too
  const cssLinks = $h("link[rel=stylesheet]").map((_, l) => $h(l).attr("href")).get().filter((h) => h && h.includes("/wp-content/uploads/elementor/css/"));
  for (const c of cssLinks) {
    try {
      const css = await get(c, "text");
      (css.match(/\/wp-content\/uploads\/[^"'\s)]+\.(?:webp|jpe?g|png|gif|svg)/gi) || []).forEach((b) => localImg(b));
    } catch {}
  }

  // Raw HTML of every page too (background images live in Elementor post CSS)
  for (const p of pages) {
    try {
      const css = await get(`${SITE}/wp-content/uploads/elementor/css/post-${p.id}.css`, "text");
      (css.match(/https?:\/\/mhgroup\.com\.pk\/wp-content\/uploads\/[^"'\s)]+\.(?:webp|jpe?g|png|gif|svg)/gi) || []).forEach((b) => localImg(b));
    } catch {}
  }

  await fs.writeFile(path.join(OUT, "index.json"), JSON.stringify({ pages: pageIndex, posts: postIndex, spam: spam.map((p) => new URL(p.link).pathname) }, null, 1));

  await downloadImages();
}

async function downloadImages() {
  console.log(`images: ${images.size}`);
  let ok = 0, fail = 0;
  const list = [...images];
  const worker = async () => {
    while (list.length) {
      const p = list.shift();
      const dest = path.join(PUB, decodeURI(p));
      try {
        await fs.access(dest);
        ok++;
        continue;
      } catch {}
      try {
        const buf = await get(SITE + p, "buf");
        await fs.mkdir(path.dirname(dest), { recursive: true });
        await fs.writeFile(dest, buf);
        ok++;
      } catch (e) {
        fail++;
        console.warn("img fail", p, e.message);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(`images ok ${ok}, failed ${fail}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
