// Field definitions for the CMS page builder. One definition drives three things:
// the editing form in the CMS, the server-side clean-up of what is saved, and the
// website components that render it. Client-safe (no server imports).

export type Field =
  | { key: string; label: string; type: "text" | "textarea" | "url" | "image" | "richtext" | "number" | "icon"; help?: string; placeholder?: string; required?: boolean }
  | { key: string; label: string; type: "select"; options: [string, string][]; help?: string }
  | { key: string; label: string; type: "boolean"; help?: string }
  | { key: string; label: string; type: "strings"; help?: string; placeholder?: string }
  | { key: string; label: string; type: "list"; fields: Field[]; itemLabel: string; titleKey?: string; help?: string }
  | { key: string; label: string; type: "blocks"; help?: string };

export type TypeDef = { type: string; label: string; description: string; fields: Field[]; defaults: Record<string, unknown> };

export type Section = { type: string; [k: string]: unknown };

/** Icon names the CMS offers (the icons themselves are in icons.ts). */
export const ICON_NAMES = ["award", "badge-check", "briefcase", "building", "calendar-check", "check", "clipboard-check", "clipboard-list", "clock", "factory", "forklift", "gauge", "globe", "graduation-cap", "handshake", "hard-hat", "leaf", "lightbulb", "mail", "map-pin", "megaphone", "package", "phone", "settings", "shield-check", "ship", "shopping-bag", "star", "target", "truck", "user-check", "users", "wrench", "zap"];

// ───────────────────────────── Shared field sets ─────────────────────────────

const heading = (label = "Heading"): Field => ({ key: "heading", label, type: "text" });
const eyebrow: Field = { key: "eyebrow", label: "Small label above the heading", type: "text", placeholder: "e.g. What we do" };
const background: Field = {
  key: "background",
  label: "Background",
  type: "select",
  options: [
    ["white", "White"],
    ["mist", "Light grey"],
    ["grey", "Grey"],
    ["image", "Photo (dark)"],
    ["dark", "Charcoal"],
  ],
};
const headingStyle: Field = {
  key: "headingStyle",
  label: "Heading style",
  type: "select",
  options: [
    ["eyebrow", "Small label + heading"],
    ["rule", "Heading with red underline"],
  ],
};
const button: Field[] = [
  { key: "buttonText", label: "Button text", type: "text" },
  { key: "buttonHref", label: "Button link", type: "url", placeholder: "/services/" },
];

// ───────────────────────────── Content blocks (inside a “Content” section) ─────────────────────────────

export const BLOCK_TYPES: TypeDef[] = [
  { type: "heading", label: "Heading", description: "A section heading.", fields: [{ key: "text", label: "Text", type: "text", required: true }, { key: "level", label: "Size", type: "select", options: [["2", "Large (H2)"], ["3", "Medium (H3)"], ["4", "Small (H4)"]] }, { key: "href", label: "Link (optional)", type: "url" }], defaults: { text: "", level: "2" } },
  { type: "html", label: "Text", description: "Paragraphs, lists, links and inline images.", fields: [{ key: "html", label: "Text", type: "richtext" }], defaults: { html: "" } },
  { type: "image", label: "Image", description: "A single image.", fields: [{ key: "src", label: "Image", type: "image", required: true }, { key: "alt", label: "Alt text (describe the image)", type: "text" }, { key: "caption", label: "Caption", type: "text" }], defaults: { src: "", alt: "" } },
  { type: "images", label: "Image grid", description: "Two or more images side by side.", fields: [{ key: "images", label: "Images", type: "list", itemLabel: "image", titleKey: "alt", fields: [{ key: "src", label: "Image", type: "image" }, { key: "alt", label: "Alt text", type: "text" }] }], defaults: { images: [] } },
  { type: "gallery", label: "Gallery / slider", description: "A photo slider, or a filterable gallery with lightbox.", fields: [{ key: "variant", label: "Style", type: "select", options: [["slider", "Slider"], ["filter", "Filterable grid"]] }, { key: "images", label: "Images", type: "list", itemLabel: "image", titleKey: "alt", fields: [{ key: "src", label: "Image", type: "image" }, { key: "alt", label: "Alt text", type: "text" }, { key: "category", label: "Category (filterable grid)", type: "text" }] }], defaults: { variant: "slider", images: [] } },
  { type: "list", label: "Bullet list", description: "Short items with a red tick; each can link somewhere.", fields: [{ key: "items", label: "Items", type: "list", itemLabel: "item", titleKey: "text", fields: [{ key: "text", label: "Text", type: "text" }, { key: "href", label: "Link (optional)", type: "url" }] }], defaults: { items: [] } },
  { type: "checklist", label: "Checklist boxes", description: "Items in boxes, two per row. “Title: description” shows the title in bold.", fields: [{ key: "items", label: "Items (one per line)", type: "strings" }], defaults: { items: [] } },
  { type: "features", label: "Feature cards", description: "Cards with a title, text, optional image and link.", fields: [{ key: "items", label: "Cards", type: "list", itemLabel: "card", titleKey: "title", fields: [{ key: "title", label: "Title", type: "text" }, { key: "subtitle", label: "Subtitle", type: "text" }, { key: "text", label: "Text", type: "textarea" }, { key: "image", label: "Image", type: "image" }, { key: "href", label: "Link", type: "url" }] }], defaults: { items: [] } },
  { type: "stats", label: "Numbers", description: "Animated counters on a dark band.", fields: [{ key: "items", label: "Numbers", type: "list", itemLabel: "number", titleKey: "title", fields: [{ key: "value", label: "Number", type: "number" }, { key: "suffix", label: "After the number (e.g. +)", type: "text" }, { key: "title", label: "Label", type: "text" }] }], defaults: { items: [] } },
  { type: "faq", label: "FAQ", description: "Questions that open to show the answer (also marked up for Google).", fields: [{ key: "items", label: "Questions", type: "list", itemLabel: "question", titleKey: "q", fields: [{ key: "q", label: "Question", type: "text" }, { key: "a", label: "Answer", type: "textarea" }] }], defaults: { items: [] } },
  { type: "button", label: "Button", description: "A red call-to-action button.", fields: [{ key: "text", label: "Text", type: "text" }, { key: "href", label: "Link", type: "url" }], defaults: { text: "", href: "/contact-us/" } },
  { type: "video", label: "YouTube video", description: "An embedded YouTube video.", fields: [{ key: "url", label: "YouTube address", type: "url", placeholder: "https://www.youtube.com/watch?v=…" }], defaults: { url: "" } },
  { type: "slides", label: "Link cards", description: "Cards with a title, text and “Read More” link.", fields: [{ key: "slides", label: "Cards", type: "list", itemLabel: "card", titleKey: "title", fields: [{ key: "title", label: "Title", type: "text" }, { key: "text", label: "Text", type: "textarea" }, { key: "href", label: "Link", type: "url" }] }], defaults: { slides: [] } },
  { type: "industries", label: "Industries", description: "Icon tiles for industries served.", fields: [{ key: "items", label: "Industries (one per line)", type: "strings" }], defaults: { items: [] } },
  { type: "testimonial", label: "Quote", description: "A highlighted quote.", fields: [{ key: "text", label: "Quote", type: "textarea" }, { key: "name", label: "Name", type: "text" }], defaults: { text: "", name: "" } },
  { type: "eyebrow", label: "Small label", description: "A small red label.", fields: [{ key: "text", label: "Text", type: "text" }], defaults: { text: "" } },
];

// ───────────────────────────── Page sections ─────────────────────────────

const ICON_CARD_FIELDS: Field[] = [
  { key: "title", label: "Title", type: "text" },
  { key: "text", label: "Text", type: "textarea" },
  { key: "icon", label: "Icon", type: "icon" },
  { key: "image", label: "Image", type: "image" },
  { key: "href", label: "Link", type: "url" },
];

export const SECTION_TYPES: TypeDef[] = [
  {
    type: "content",
    label: "Content",
    description: "The main article: headings, text, images, lists, cards, FAQs and more, with an optional sidebar of related pages.",
    fields: [{ key: "sidebar", label: "Show the sidebar (related pages from the menu, and the call-back box)", type: "boolean" }, { key: "blocks", label: "Content", type: "blocks" }],
    defaults: { sidebar: true, blocks: [] },
  },
  {
    type: "hero_video",
    label: "Video hero",
    description: "Full-screen YouTube background video with a heading (the home page top).",
    fields: [{ key: "title", label: "Heading", type: "text" }, { key: "subtitle", label: "Text under the heading", type: "text" }, { key: "videoId", label: "YouTube video ID or address", type: "text" }, ...button],
    defaults: { title: "", subtitle: "", videoId: "", buttonText: "Details", buttonHref: "#core-services" },
  },
  {
    type: "highlights",
    label: "Highlights strip",
    description: "A row of short facts with icons.",
    fields: [{ key: "items", label: "Highlights", type: "list", itemLabel: "highlight", titleKey: "title", fields: [{ key: "icon", label: "Icon", type: "icon" }, { key: "title", label: "Title", type: "text" }, { key: "text", label: "Text", type: "text" }] }],
    defaults: { items: [] },
  },
  {
    type: "card_grid",
    label: "Cards",
    description: "A heading with a grid of cards (services, reasons, features).",
    fields: [
      { key: "anchor", label: "Anchor name (for #links)", type: "text", help: "Optional, e.g. core-services" },
      eyebrow,
      heading(),
      headingStyle,
      { key: "intro", label: "Intro text", type: "richtext" },
      { key: "style", label: "Card style", type: "select", options: [["image", "Photo cards"], ["numbered", "Numbered cards"], ["glass", "Icon cards on a photo"], ["outline", "Icon cards"]] },
      { key: "align", label: "Heading position", type: "select", options: [["center", "Centred"], ["left", "Left, button on the right"]] },
      background,
      { key: "backgroundImage", label: "Background photo", type: "image" },
      ...button,
      { key: "linkText", label: "Link text on each card", type: "text", placeholder: "Read More" },
      { key: "items", label: "Cards", type: "list", itemLabel: "card", titleKey: "title", fields: ICON_CARD_FIELDS },
    ],
    defaults: { headingStyle: "eyebrow", style: "numbered", align: "center", background: "white", linkText: "Read More", items: [] },
  },
  {
    type: "stats",
    label: "Numbers",
    description: "Animated counters (e.g. 180+ projects completed).",
    fields: [heading(), { key: "style", label: "Style", type: "select", options: [["plain", "Red numbers"], ["icons", "With icons"]] }, { key: "items", label: "Numbers", type: "list", itemLabel: "number", titleKey: "label", fields: [{ key: "value", label: "Number", type: "number" }, { key: "suffix", label: "After the number (e.g. +)", type: "text" }, { key: "label", label: "Label", type: "text" }, { key: "icon", label: "Icon", type: "icon" }] }],
    defaults: { style: "plain", items: [] },
  },
  {
    type: "split_intro",
    label: "Intro (heading beside text)",
    description: "A large heading on the left and text on the right.",
    fields: [heading(), { key: "html", label: "Text", type: "richtext" }, background],
    defaults: { background: "mist" },
  },
  {
    type: "text_image",
    label: "Text and image",
    description: "Text beside a picture.",
    fields: [eyebrow, heading(), headingStyle, { key: "html", label: "Text", type: "richtext" }, { key: "image", label: "Image", type: "image" }, { key: "imageAlt", label: "Image alt text", type: "text" }, { key: "imagePosition", label: "Image position", type: "select", options: [["right", "Right"], ["left", "Left"]] }, background],
    defaults: { headingStyle: "rule", imagePosition: "right", background: "white" },
  },
  {
    type: "story",
    label: "Story with photos",
    description: "A heading, a red banner line, text, and captioned photos (e.g. founders).",
    fields: [heading(), { key: "bannerText", label: "Red banner text", type: "text" }, { key: "html", label: "Text", type: "richtext" }, { key: "people", label: "Photos", type: "list", itemLabel: "photo", titleKey: "name", fields: [{ key: "name", label: "Caption", type: "text" }, { key: "image", label: "Photo", type: "image" }] }, background],
    defaults: { background: "mist", people: [] },
  },
  {
    type: "text_two_images",
    label: "Text with two photos",
    description: "Text with a sub-heading on the left and two tall photos plus extra text on the right.",
    fields: [eyebrow, heading(), { key: "html", label: "Text", type: "richtext" }, { key: "subheading", label: "Sub-heading", type: "text" }, { key: "html2", label: "Text under the sub-heading", type: "richtext" }, { key: "images", label: "Photos", type: "list", itemLabel: "photo", titleKey: "alt", fields: [{ key: "src", label: "Photo", type: "image" }, { key: "alt", label: "Alt text", type: "text" }] }, { key: "asideHtml", label: "Text under the photos", type: "richtext" }],
    defaults: { images: [] },
  },
  {
    type: "checklist",
    label: "Checklist",
    description: "Heading and text beside a list of ticked points, with a highlighted note.",
    fields: [eyebrow, heading(), { key: "html", label: "Text", type: "richtext" }, { key: "items", label: "Points (one per line)", type: "strings" }, { key: "note", label: "Highlighted note", type: "richtext" }],
    defaults: { items: [] },
  },
  {
    type: "projects",
    label: "Projects",
    description: "Project cards. Leave a card’s image empty to use the linked page’s banner photo.",
    fields: [eyebrow, heading(), { key: "intro", label: "Intro text", type: "richtext" }, { key: "layout", label: "Layout", type: "select", options: [["mosaic", "Photo mosaic (home page)"], ["grid", "Card grid"]] }, ...button, { key: "items", label: "Projects", type: "list", itemLabel: "project", titleKey: "title", fields: [{ key: "title", label: "Title", type: "text" }, { key: "text", label: "Short description", type: "textarea" }, { key: "href", label: "Link", type: "url" }, { key: "image", label: "Image (optional)", type: "image" }] }],
    defaults: { layout: "grid", items: [] },
  },
  {
    type: "industries",
    label: "Industries",
    description: "Icon tiles for the industries you serve, on a dark band.",
    fields: [eyebrow, heading(), { key: "intro", label: "Intro text", type: "textarea" }, { key: "items", label: "Industries (one per line)", type: "strings" }],
    defaults: { items: [] },
  },
  {
    type: "faq",
    label: "FAQ",
    description: "Questions and answers, with an optional highlight box and button beside them.",
    fields: [eyebrow, heading(), { key: "text", label: "Text", type: "textarea" }, { key: "highlightValue", label: "Highlight number (e.g. 99.99%)", type: "text" }, { key: "highlightText", label: "Highlight text", type: "text" }, { key: "highlightImage", label: "Highlight image", type: "image" }, ...button, { key: "items", label: "Questions", type: "list", itemLabel: "question", titleKey: "q", fields: [{ key: "q", label: "Question", type: "text" }, { key: "a", label: "Answer", type: "textarea" }] }],
    defaults: { items: [] },
  },
  {
    type: "flip_cards",
    label: "Flip cards",
    description: "Photo cards that reveal text on hover or tap.",
    fields: [heading(), { key: "items", label: "Cards", type: "list", itemLabel: "card", titleKey: "title", fields: [{ key: "title", label: "Title", type: "text" }, { key: "subtitle", label: "Subtitle", type: "text" }, { key: "text", label: "Text", type: "textarea" }, { key: "image", label: "Photo", type: "image" }] }],
    defaults: { items: [] },
  },
  {
    type: "gallery",
    label: "Photo gallery",
    description: "A filterable photo grid with a lightbox. Categories become the filter buttons.",
    fields: [{ key: "images", label: "Photos", type: "list", itemLabel: "photo", titleKey: "alt", fields: [{ key: "src", label: "Photo", type: "image" }, { key: "alt", label: "Alt text", type: "text" }, { key: "category", label: "Category", type: "text" }] }],
    defaults: { images: [] },
  },
  {
    type: "business_list",
    label: "Businesses (from the menu)",
    description: "Lists the businesses in the wide menu with their sub-pages. Edit them in Menus.",
    fields: [{ key: "buttonText", label: "Button text", type: "text" }],
    defaults: { buttonText: "Want to Know More" },
  },
  {
    type: "latest_posts",
    label: "Latest blog posts",
    description: "The newest published blog posts.",
    fields: [eyebrow, heading(), { key: "count", label: "How many", type: "number" }, ...button],
    defaults: { count: 3, buttonText: "More Blogs", buttonHref: "/blog/" },
  },
  {
    type: "offices",
    label: "Offices and map",
    description: "Office addresses and contact details (from Site Info) beside a map.",
    fields: [eyebrow, heading()],
    defaults: {},
  },
  {
    type: "contact",
    label: "Contact details and form",
    description: "Contact cards, office addresses, the enquiry form and a map. Details come from Site Info.",
    fields: [{ key: "officesEyebrow", label: "Offices label", type: "text" }, { key: "officesHeading", label: "Offices heading", type: "text" }, { key: "formHeading", label: "Form heading", type: "text" }, { key: "formText", label: "Form text", type: "textarea" }],
    defaults: {},
  },
  {
    type: "team_members",
    label: "Team members",
    description: "Team profiles from CMS → Team, grouped by department.",
    fields: [{ key: "emptyHeading", label: "Heading when there are no profiles yet", type: "text" }, { key: "emptyText", label: "Text when there are no profiles yet", type: "textarea" }],
    defaults: { emptyHeading: "Team profiles coming soon", emptyText: "" },
  },
  {
    type: "cta",
    label: "Call to action",
    description: "A red band with a heading, text and buttons.",
    fields: [heading(), { key: "text", label: "Text", type: "textarea" }, ...button],
    defaults: { buttonText: "Request a Call Back", buttonHref: "/contact-us/#contact-form" },
  },
];

export const BANNER_FIELDS: Field[] = [
  { key: "enabled", label: "Show a banner at the top of the page", type: "boolean" },
  { key: "title", label: "Page heading (H1)", type: "text", help: "The main heading. Leave empty to use the page title." },
  { key: "eyebrow", label: "Small label above the heading", type: "text" },
  { key: "intro", label: "Text under the heading", type: "textarea" },
  { key: "image", label: "Banner photo", type: "image", help: "Leave empty for the default banner photo." },
  { key: "align", label: "Layout", type: "select", options: [["left", "Heading on the left"], ["center", "Centred (larger)"]] },
];

export const SEO_FIELDS: Field[] = [
  { key: "title", label: "SEO title", type: "text", help: "Shown in Google and the browser tab. About 50–60 characters. Leave empty to use “Page title - MHGroup”." },
  { key: "description", label: "Meta description", type: "textarea", help: "Shown under the title in Google. About 150–160 characters." },
  { key: "canonical", label: "Canonical URL", type: "url", help: "Only if this content’s main address is elsewhere. Usually leave empty." },
  { key: "image", label: "Social sharing image", type: "image", help: "Shown when the page is shared on Facebook, LinkedIn or WhatsApp." },
  { key: "noindex", label: "Hide from search engines (noindex)", type: "boolean" },
];

export const SITE_INFO_FIELDS: Field[] = [
  { key: "name", label: "Website name", type: "text" },
  { key: "legalName", label: "Company name", type: "text" },
  { key: "description", label: "Short description (default for search engines)", type: "textarea" },
  { key: "logo", label: "Logo (white, for dark backgrounds)", type: "image" },
  { key: "favicon", label: "Favicon image", type: "image", help: "A square PNG works best, at least 192 × 192 pixels. Every size is made from it. Remove it to go back to the MH mark." },
  {
    key: "faviconBackground",
    label: "Background behind the image",
    type: "select",
    options: [
      ["charcoal", "Charcoal"],
      ["red", "Brand red"],
      ["white", "White"],
      ["none", "None (image as it is)"],
    ],
    help: "For images with a transparent background. A white image needs a dark one to be visible.",
  },
  { key: "ogImage", label: "Default social sharing image", type: "image" },
  { key: "email", label: "Email", type: "text" },
  { key: "phones", label: "Phone numbers", type: "list", itemLabel: "phone", titleKey: "label", fields: [{ key: "label", label: "Number as shown", type: "text", placeholder: "(+92) 213 4819992" }] },
  { key: "whatsapp", label: "WhatsApp number (international, digits only)", type: "text", placeholder: "923420044447" },
  { key: "hours", label: "Opening hours", type: "text" },
  { key: "offices", label: "Offices", type: "list", itemLabel: "office", titleKey: "name", fields: [{ key: "name", label: "Name", type: "text" }, { key: "address", label: "Address", type: "textarea" }, { key: "mapUrl", label: "Google Maps link", type: "url" }] },
  { key: "mapEmbed", label: "Map embed address", type: "url", help: "From Google Maps → Share → Embed a map (the src=\"…\" address)." },
  { key: "facebook", label: "Facebook page", type: "url" },
  { key: "linkedin", label: "LinkedIn page", type: "url" },
  { key: "instagram", label: "Instagram (optional)", type: "url" },
  { key: "youtube", label: "YouTube (optional)", type: "url" },
  { key: "footerText", label: "Footer text", type: "textarea" },
  { key: "copyright", label: "Copyright line", type: "text", help: "{year} is replaced with the current year." },
  { key: "ctaHeading", label: "Call-to-action band: heading", type: "text" },
  { key: "ctaText", label: "Call-to-action band: text", type: "textarea" },
  { key: "ctaButtonText", label: "Call-to-action band: button text", type: "text" },
  { key: "ctaButtonHref", label: "Call-to-action band: button link", type: "url" },
  { key: "callbackHeading", label: "Sidebar call-back box: heading", type: "text" },
  { key: "callbackText", label: "Sidebar call-back box: text", type: "textarea" },
];

export const sectionDef = (type: string) => SECTION_TYPES.find((t) => t.type === type);
export const blockDef = (type: string) => BLOCK_TYPES.find((t) => t.type === type);
