// Builds content/cms-seed.json: every page of the website (from the content scraped from the
// original WordPress site, plus the sections of the specially designed pages) and the menus.
// `npm run db:seed` loads it into the database once; after that, pages are managed in the CMS.
//
// Usage: npm run cms:build-seed   (developers only; the JSON file is committed)
import fs from "node:fs";
import path from "node:path";
import { buildPageModel, getPageIndex, getRawPage, type Block, type RawPage } from "../src/lib/content";
import { businesses, mainNav, projects, type NavItem } from "../src/lib/nav-data.mjs";
import { pageText } from "../src/lib/cms/clean";
import type { Section } from "../src/lib/cms/fields";

const U = "/wp-content/uploads";
const ROOT = path.resolve(import.meta.dirname, "..");

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const labels = (items: NavItem[]): string[] => items.flatMap((i) => [i.label, ...(i.children ? labels(i.children) : [])]);
const NAV_LABELS = new Set([...labels(mainNav), ...labels(businesses), ...labels(projects), "MH Logistics", "Inspection Services", "Calibration Services", "MH Marketing", "Our Services"].map(norm));

type SeedPage = {
  slug: string;
  title: string;
  status: "published" | "draft";
  banner: Record<string, unknown>;
  sections: Section[];
  seo: Record<string, unknown>;
  show_cta: boolean;
  is_system: boolean;
  legacy_wp_id: number | null;
  search_text?: string;
};

const raw = (slug: string) => getRawPage(slug) as RawPage;
const seoOf = (r: RawPage, fallbackDescription = "") => ({
  title: r.seo.title || "",
  description: r.seo.description || fallbackDescription,
  canonical: r.seo.canonical || "",
  image: r.seo.ogImage || "",
  noindex: /noindex/i.test(r.seo.robots || ""),
});
const htmlBlocks = (r: RawPage) => r.blocks.filter((b): b is Extract<Block, { type: "html" }> => b.type === "html").map((b) => b.html);

// ───────────────────────────── Generic pages ─────────────────────────────

const SPECIAL = new Set(["home", "about-us", "contact-us", "gallery", "blog", "services", "our-projects"]);
const pages: SeedPage[] = [];

for (const { slug } of getPageIndex()) {
  if (SPECIAL.has(slug)) continue;
  const r = raw(slug);
  const m = buildPageModel(r, NAV_LABELS);
  const blocks = m.blocks.map((b) => (b.type === "heading" ? { ...b, level: String(Math.min(Math.max(b.level || 2, 2), 4)) } : b));
  pages.push({
    slug,
    title: r.title,
    status: "published",
    banner: { enabled: true, title: m.h1, eyebrow: m.eyebrow !== m.h1 ? m.eyebrow : "", intro: "", image: m.heroImage || "", align: "left" },
    sections: [{ type: "content", sidebar: true, blocks }],
    seo: seoOf(r),
    show_cta: true,
    is_system: false,
    legacy_wp_id: r.id,
  });
}

// ───────────────────────────── Home ─────────────────────────────
{
  const r = raw("home");
  const b = r.blocks;
  const html = htmlBlocks(r);
  const fix: Record<string, string> = { "Afeef Packages Calibration": "/afeef-packages-equipment-calibration/", "Transportation at hieght": "/transportation-at-hieght/" };
  const slides = (b.find((x) => x.type === "slides") as Extract<Block, { type: "slides" }>).slides;
  const list = b.find((x): x is Extract<Block, { type: "list" }> => x.type === "list" && x.items.length > 3);
  const faq = b.find((x): x is Extract<Block, { type: "faq" }> => x.type === "faq");
  pages.push({
    slug: "home",
    title: "Home",
    status: "published",
    banner: { enabled: false, title: "", eyebrow: "", intro: "", image: "", align: "left" },
    sections: [
      { type: "hero_video", title: "One Roof for Training, Calibration, Inspection & Logistic Services", subtitle: "Engineering Solutions with Expertise and Integrity", videoId: "q65E7Dhp3RE", buttonText: "Details", buttonHref: "#core-services" },
      {
        type: "highlights",
        items: [
          { icon: "clock", title: "19+ Years", text: "Serving industry" },
          { icon: "shield-check", title: "LEEA Member", text: "Lifting equipment inspection" },
          { icon: "badge-check", title: "99.99%", text: "Equipment certified annually" },
          { icon: "map-pin", title: "Nationwide", text: "Karachi to Gwadar & beyond" },
        ],
      },
      {
        type: "card_grid",
        anchor: "core-services",
        eyebrow: "What we do",
        heading: "Our Core Services",
        headingStyle: "eyebrow",
        intro: html[1] ?? "",
        style: "image",
        align: "center",
        background: "white",
        backgroundImage: "",
        buttonText: "",
        buttonHref: "",
        linkText: "Want to Know More",
        items: [
          { title: "MH Engineering", href: "/mh-engineering/", image: `${U}/2023/08/1.webp`, icon: "", text: "Calibration, inspection, maintenance, elevator installation and certified training for industry." },
          { title: "MH Logistics", href: "/mh-logistics/", image: `${U}/2023/08/2.webp`, icon: "", text: "Project logistics, freight forwarding, customs clearance, warehousing and nationwide transportation." },
          { title: "MH Marketing", href: "/mh-marketing/", image: `${U}/2023/08/3.webp`, icon: "", text: "Marketing services, staffing, event management, copywriting & documentary and market research." },
        ],
      },
      {
        type: "card_grid",
        anchor: "",
        eyebrow: "Services",
        heading: "What We Offer For You",
        headingStyle: "eyebrow",
        intro: "",
        style: "numbered",
        align: "left",
        background: "mist",
        backgroundImage: "",
        buttonText: "More Service",
        buttonHref: "/services/",
        linkText: "Read More",
        items: b.filter((x): x is Extract<Block, { type: "feature" }> => x.type === "feature" && !!x.href).map((f) => ({ title: f.title, text: f.text, href: f.href, image: "", icon: "" })),
      },
      { type: "stats", heading: "More than 19 Years of Working Experience", style: "plain", items: b.filter((x): x is Extract<Block, { type: "counter" }> => x.type === "counter").map((c) => ({ value: Number(c.value), suffix: c.suffix, label: c.title, icon: "" })) },
      {
        type: "text_two_images",
        eyebrow: "About MH Engineering",
        heading: "MH Engineering Private Limited – Your Trusted Partner For Engineering Solutions In Karachi And All Over Pakistan",
        html: html[2] ?? "",
        subheading: "Engineering Solutions with Expertise and Integrity",
        html2: html[3] ?? "",
        images: [
          { src: `${U}/2024/11/WhatsApp-Image-2023-10-16-at-1.50.33-PM.webp`, alt: "MH Engineering team carrying out on-site calibration" },
          { src: `${U}/2024/11/WhatsApp-Image-2023-10-16-at-1.50.32-PM.webp`, alt: "MH Engineering inspection engineers at work" },
        ],
        asideHtml: html[4] ?? "",
      },
      { type: "checklist", eyebrow: "Why MH", heading: "Why MH Engineering Private Limited Stands Out Among Engineering Firms in Pakistan", html: html[5] ?? "", items: (list?.items ?? []).map((i) => i.text), note: html[6] ?? "" },
      {
        type: "projects",
        eyebrow: "Our Projects",
        heading: "We Have Done The Works",
        intro: "",
        layout: "mosaic",
        buttonText: "More Projects",
        buttonHref: "/our-projects/",
        items: slides.slice(0, 7).map((s) => ({ title: s.title.replace(/\u200b/g, "").replace("hieght", "Height").trim(), text: s.text, href: fix[s.title.trim()] ?? s.href, image: "" })),
      },
      {
        type: "industries",
        eyebrow: "Sectors",
        heading: "Industries We Work In",
        intro: "The efficient calibration of today’s sophisticated measuring equipment is an essential function in any industry.",
        items: [...new Set(b.filter((x): x is Extract<Block, { type: "industries" }> => x.type === "industries").flatMap((x) => x.items))],
      },
      {
        type: "faq",
        eyebrow: "Calibration",
        heading: "Calibration Services",
        text: "The potential for substantial financial losses looms when inaccurate measurements occur, be it during exploration, production, or distribution stages.",
        highlightValue: "99.99%",
        highlightText: "All calibration equipment is certified on an annual basis.",
        highlightImage: `${U}/2023/08/certified.png`,
        buttonText: "Explore calibration services",
        buttonHref: "/calibration/",
        items: faq?.items ?? [],
      },
      { type: "latest_posts", eyebrow: "Insights", heading: "From Our Blog", count: 3, buttonText: "More Blogs", buttonHref: "/blog/" },
      { type: "offices", eyebrow: "Visit us", heading: "Our Offices in Karachi" },
    ],
    seo: seoOf(r),
    show_cta: true,
    is_system: true,
    legacy_wp_id: r.id,
  });
}

// ───────────────────────────── About Us ─────────────────────────────
{
  const r = raw("about-us");
  const html = htmlBlocks(r).map((h) => h.replace(/&nbsp;/g, " "));
  const flips = r.blocks.filter((b) => b.type === "feature" && (b as { variant?: string }).variant === "flip") as { title: string; subtitle?: string; text: string }[];
  const vision = [`${U}/2023/07/BizCorp-2-banner-1.jpg`, `${U}/2024/04/86eec25487.jpg`, `${U}/2024/04/8a72710aba.jpg`, `${U}/2023/12/Untitled-design-11.png`];
  pages.push({
    slug: "about-us",
    title: "About Us",
    status: "published",
    banner: { enabled: true, title: "About Us", eyebrow: "", intro: "", image: `${U}/2023/12/new-1.png`, align: "center" },
    sections: [
      { type: "split_intro", heading: "MH Group: Pioneering Excellence and Cultivating Trust", html: html[0] ?? "", background: "mist" },
      {
        type: "story",
        heading: "Where It All Started",
        bannerText: "Honoring Our Pioneers: Late Mr. Muhammad Hussain And Late Mr. Syed Mubbashir Hussain Naqvi",
        html: html[1] ?? "",
        background: "mist",
        people: [
          { name: "Late Mr. Syed Mubbashir Hussain Naqvi", image: `${U}/elementor/thumbs/WhatsApp-Image-2024-11-22-at-10.57.28-AM-qxj0xrg5esayeovd02xnhbczu4oa54in5lqw6rh15c.jpeg` },
          { name: "Late Mr. Muhammad Hussain", image: `${U}/2025/09/09b2f67c-d918-4fc3-bbef-5ced5f955d17-1.jpg` },
        ],
      },
      { type: "text_image", eyebrow: "", heading: "Our Identity: Synergy of Expertise and Ethics", headingStyle: "rule", html: html[0] ?? "", image: `${U}/2024/04/Group-2.png`, imageAlt: "MH Group: driving business growth", imagePosition: "right", background: "grey" },
      { type: "text_image", eyebrow: "", heading: "Our Identity: Synergy of Expertise and Ethics", headingStyle: "rule", html: html[2] ?? "", image: `${U}/2024/04/Group-1.png`, imageAlt: "The MH Group team working together", imagePosition: "left", background: "white" },
      {
        type: "card_grid",
        anchor: "",
        eyebrow: "",
        heading: "Why Choose MH Group?",
        headingStyle: "rule",
        intro: "",
        style: "glass",
        align: "center",
        background: "image",
        backgroundImage: `${U}/2023/08/Marketing-scaled.webp`,
        buttonText: "",
        buttonHref: "",
        linkText: "",
        items: [
          { title: "One-Stop Shop", text: "We offer a comprehensive range of services under one roof, simplifying your project management and streamlining operations.", icon: "shopping-bag", image: "", href: "" },
          { title: "Quality Focus", text: "We adhere to the highest quality standards in every aspect of our work, ensuring consistent, reliable results.", icon: "target", image: "", href: "" },
          { title: "Centric Approach", text: "We prioritize understanding your unique needs and tailoring solutions to achieve your specific goals.", icon: "handshake", image: "", href: "" },
          { title: "Nationwide Reach", text: "Our extensive network allows us to serve clients across Pakistan, seamlessly managing projects of all sizes", icon: "globe", image: "", href: "" },
        ],
      },
      {
        type: "card_grid",
        anchor: "",
        eyebrow: "",
        heading: "Our Services",
        headingStyle: "rule",
        intro: html[3] ?? "",
        style: "outline",
        align: "left",
        background: "white",
        backgroundImage: "",
        buttonText: "More Service",
        buttonHref: "/services/",
        linkText: "Read More",
        items: [
          { title: "Lifting Equipment & Accessories", text: "Our technicians inspect and certify your Lifting Equipment and Accessories according to The Lifting Equipment…", href: "/lifting-equipment-accessories-inspection/", icon: "forklift", image: "" },
          { title: "Project Logistics", text: "At MHL, we are committed to offering customers a quality experience throughout our association with them…", href: "/project-logistics/", icon: "clipboard-list", image: "" },
          { title: "Event Management", text: "MHM offers strategic objective oriented planning, innovative development and design, and execution of events…", href: "/event-management/", icon: "calendar-check", image: "" },
          { title: "Pressure Calibration", text: "The efficient calibration of today’s sophisticated measuring equipment is an essential function in any industry…", href: "/pressure-calibration/", icon: "gauge", image: "" },
          { title: "Door-to-Door Transit Logistics", text: "Being EXW, DDU & DDP Shipment specialists, we are with you right from picking up cargo…", href: "/door-to-door-logistics/", icon: "truck", image: "" },
          { title: "Marketing Services", text: "MH Marketing Services is a global provider of integrated consumer insights, targeting, data quality…", href: "/mh-marketing/", icon: "megaphone", image: "" },
        ],
      },
      { type: "flip_cards", heading: "MH Group Vision", items: flips.map((f, i) => ({ title: f.title, subtitle: f.subtitle || "", text: f.text, image: vision[i] ?? vision[0] })) },
      {
        type: "stats",
        heading: "More than 19 Years of Working Experience",
        style: "icons",
        items: [
          { value: 180, suffix: "+", label: "Projects Completed", icon: "clipboard-check" },
          { value: 30, suffix: "+", label: "Workers Employed", icon: "hard-hat" },
          { value: 4, suffix: "", label: "Awards Winning", icon: "award" },
          { value: 175, suffix: "+", label: "Satisfied Customers", icon: "user-check" },
        ],
      },
    ],
    seo: seoOf(r, "MH Group is a family of professionals, innovators and forward-thinkers delivering engineering, logistics and marketing services across Pakistan for more than 19 years."),
    show_cta: false,
    is_system: false,
    legacy_wp_id: r.id,
  });
}

// ───────────────────────────── Services ─────────────────────────────
{
  const r = raw("services");
  const m = buildPageModel(r, NAV_LABELS);
  pages.push({
    slug: "services",
    title: "Our Businesses",
    status: "published",
    banner: { enabled: true, title: m.h1, eyebrow: "Our Services", intro: "Providing services for last 19 years with the guiding principles of commitment, care and vision with a genuine concern for the community.", image: r.banner || "", align: "left" },
    sections: [{ type: "business_list", buttonText: "Want to Know More" }],
    seo: seoOf(r, "Explore MH Group services: calibration, inspection, maintenance and training (MH Engineering), logistics and transportation (MH Logistics), minerals supply and marketing (MH Marketing)."),
    show_cta: true,
    is_system: false,
    legacy_wp_id: r.id,
  });
}

// ───────────────────────────── Our Projects ─────────────────────────────
{
  const r = raw("our-projects");
  const m = buildPageModel(r, NAV_LABELS);
  const intro = m.blocks.find((b) => b.type === "html") as { html: string } | undefined;
  const subtitle = m.blocks.find((b) => b.type === "heading") as { text: string } | undefined;
  const slides = (m.blocks.find((b) => b.type === "slides") as { slides: { title: string; text: string; href: string }[] } | undefined)?.slides ?? [];
  const fix: Record<string, string> = { "Afeef Packages Calibration": "/afeef-packages-equipment-calibration/" };
  pages.push({
    slug: "our-projects",
    title: "Our Projects",
    status: "published",
    banner: { enabled: true, title: m.h1, eyebrow: "Case studies", intro: r.seo.description, image: m.heroImage || "", align: "left" },
    sections: [
      {
        type: "projects",
        eyebrow: "",
        heading: subtitle?.text ?? "",
        intro: intro?.html ?? "",
        layout: "grid",
        buttonText: "",
        buttonHref: "",
        items: slides.map((s) => ({ title: s.title.replace(/\u200b/g, "").replace("hieght", "Height").trim(), text: s.text, href: fix[s.title.trim()] ?? s.href, image: "" })),
      },
      { type: "cta", heading: "Have a project in mind?", text: "From coastal-belt transportation to weighbridge calibration — tell us about your requirements.", buttonText: "Request a Call Back", buttonHref: "/contact-us/#contact-form" },
    ],
    seo: seoOf(r),
    show_cta: false,
    is_system: false,
    legacy_wp_id: r.id,
  });
}

// ───────────────────────────── Gallery ─────────────────────────────
{
  const r = raw("gallery");
  const m = buildPageModel(r, NAV_LABELS);
  const g = m.blocks.find((b) => b.type === "gallery") as { images: { src: string; alt: string; category?: string }[] } | undefined;
  pages.push({
    slug: "gallery",
    title: "Gallery",
    status: "published",
    banner: { enabled: true, title: m.h1, eyebrow: "Moments & milestones", intro: "A look at our teams in the field — training, calibration and inspection projects across Pakistan, plus the moments we celebrate together.", image: m.heroImage || "", align: "left" },
    sections: [{ type: "gallery", images: (g?.images ?? []).map((i) => ({ src: i.src, alt: i.alt || "", category: i.category || "" })) }],
    seo: seoOf(r, "Photos from MH Group projects: LPT training, ISO 9001 training, equipment and weighbridge calibration, offshore lifting gear inspection, PRV testing and team events."),
    show_cta: true,
    is_system: false,
    legacy_wp_id: r.id,
  });
}

// ───────────────────────────── Contact Us ─────────────────────────────
{
  const r = raw("contact-us");
  const m = buildPageModel(r, NAV_LABELS);
  pages.push({
    slug: "contact-us",
    title: "Contact Us",
    status: "published",
    banner: { enabled: true, title: m.h1, eyebrow: "Get In Touch With Us!", intro: "Want to get in touch? We’d love to hear from you. Here’s how you can reach us…", image: `${U}/2023/10/banner01-1.jpg`, align: "left" },
    sections: [{ type: "contact", officesEyebrow: "Our offices", officesHeading: "Visit us in Karachi", formHeading: "Drop Us A Message", formText: "We’d love to hear from you! Drop us a message and we’ll get back to you as soon as possible." }],
    seo: seoOf(r, "Contact MH Group in Karachi — call (+92) 213 4819992, email info@mhgroup.com.pk or send us a message. Our line is open 24/7, 365 days a year."),
    show_cta: false,
    is_system: false,
    legacy_wp_id: r.id,
  });
}

// ───────────────────────────── Blog (listing page) ─────────────────────────────
{
  const r = raw("blog");
  pages.push({
    slug: "blog",
    title: "Blog",
    status: "published",
    banner: { enabled: true, title: "Our Blogs", eyebrow: "Insights & updates", intro: "Practical guides and industry insight on calibration, inspection, lifting equipment safety, logistics and transportation across Pakistan.", image: "", align: "left" },
    sections: [],
    seo: seoOf(r, "Insights from MH Group on calibration, inspection, LEEA lifting equipment safety, logistics, coastal transportation and industrial services across Pakistan."),
    show_cta: true,
    is_system: true,
    legacy_wp_id: r.id,
  });
}

// ───────────────────────────── Team (not in the menu yet) ─────────────────────────────
pages.push({
  slug: "team",
  title: "Our Team",
  status: "published",
  banner: { enabled: true, title: "Our Team", eyebrow: "The people behind MH Group", intro: "A family of professionals, innovators and forward-thinkers — united by commitment, care and vision for every client we serve.", image: `${U}/2023/10/banner01-1.jpg`, align: "left" },
  sections: [
    {
      type: "story",
      heading: "Our Pioneers",
      bannerText: "",
      html: '<p>The story of MH Group began with the vision and determination of our pioneers, the late Mr. Muhammad Hussain and the late Mr. Syed Mubbashir Hussain Naqvi. Their legacy still guides how we work today.</p><p><a href="/about-us/">Read our story →</a></p>',
      background: "mist",
      people: [
        { name: "Late Mr. Syed Mubbashir Hussain Naqvi", image: `${U}/elementor/thumbs/WhatsApp-Image-2024-11-22-at-10.57.28-AM-qxj0xrg5esayeovd02xnhbczu4oa54in5lqw6rh15c.jpeg` },
        { name: "Late Mr. Muhammad Hussain", image: `${U}/2025/09/09b2f67c-d918-4fc3-bbef-5ced5f955d17-1.jpg` },
      ],
    },
    { type: "team_members", emptyHeading: "Team profiles coming soon", emptyText: "We’re putting together profiles of the people behind MH Group. In the meantime, our team is just a call or message away." },
  ],
  seo: { title: "Our Team - MHGroup", description: "Meet the MH Group team — the engineers, inspectors, logistics specialists and leaders behind our calibration, inspection, logistics and marketing services in Pakistan.", canonical: "", image: "", noindex: true },
  show_cta: true,
  is_system: false,
  legacy_wp_id: null,
});

for (const p of pages) p.search_text = pageText(p.title, p.banner, p.sections);

// ───────────────────────────── Menus ─────────────────────────────

const pageSlugs = new Set(pages.map((p) => p.slug));
const BUSINESS_IMAGES: Record<string, string> = {
  "/mh-engineering/": `${U}/2023/08/1.webp`,
  "/mh-logistics/": `${U}/2023/08/2.webp`,
  "/mh-marketing/": `${U}/2023/08/3.webp`,
  "/minerals/": pages.find((p) => p.slug === "minerals")?.banner.image as string,
};

type SeedItem = { label: string; page_slug?: string; url?: string; description?: string; image?: string; display?: "dropdown" | "mega"; children?: SeedItem[] };
const toItem = (n: NavItem, mega = false): SeedItem => {
  const slug = n.href === "/" ? "home" : n.href.replace(/^\/|\/$/g, "");
  return {
    label: n.label,
    ...(pageSlugs.has(slug) && !n.href.includes("?") && !n.href.includes("#") ? { page_slug: slug } : { url: n.href }),
    ...(n.description ? { description: n.description } : {}),
    ...(BUSINESS_IMAGES[n.href] ? { image: BUSINESS_IMAGES[n.href] } : {}),
    ...(mega ? { display: "mega" as const } : {}),
    ...(n.children ? { children: n.children.map((c) => toItem(c)) } : {}),
  };
};

const menus = [
  { key: "main", name: "Main menu", items: mainNav.map((n) => toItem(n, n.children === businesses)) },
  {
    key: "footer_businesses",
    name: "Our Businesses",
    items: [
      { label: "MH Engineering", href: "/mh-engineering/" },
      { label: "MH Logistics (PVT) LTD", href: "/mh-logistics/" },
      { label: "MH Marketing", href: "/mh-marketing/" },
      { label: "Transportation", href: "/transportation/" },
      { label: "Minerals", href: "/minerals/" },
      { label: "Our Projects", href: "/our-projects/" },
    ].map((n) => toItem(n)),
  },
  {
    key: "footer_links",
    name: "Useful Links",
    items: [
      { label: "About Us", href: "/about-us/" },
      { label: "Calibration", href: "/calibration/" },
      { label: "Inspection Services", href: "/inspection-services/" },
      { label: "Gallery", href: "/gallery/" },
      { label: "Blog", href: "/blog/" },
      { label: "Careers", href: "/contact-us/?subject=Careers#contact-form" },
      { label: "Contact Us", href: "/contact-us/" },
    ].map((n) => toItem(n)),
  },
];

fs.writeFileSync(path.join(ROOT, "content", "cms-seed.json"), JSON.stringify({ version: 1, pages, menus }, null, 1));
console.log(`✔ content/cms-seed.json: ${pages.length} pages, ${menus.length} menus`);
