// Content shapes shared by the website renderer and the CMS (client-safe).

export type Seo = {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string | null;
  ogType: string;
  publishedTime: string | null;
  modifiedTime: string | null;
};

export type Block =
  | { type: "heading"; level: number; text: string; href?: string }
  | { type: "eyebrow"; text: string }
  | { type: "html"; html: string }
  | { type: "image"; src: string; alt: string; caption?: string }
  | { type: "list"; items: { text: string; href?: string }[] }
  | { type: "feature"; title: string; text: string; subtitle?: string; image?: string; href?: string; variant?: string }
  | { type: "button"; text: string; href: string }
  | { type: "video"; url: string }
  | { type: "faq"; items: { q: string; a: string }[] }
  | { type: "counter"; value: string; suffix: string; title: string }
  | { type: "gallery"; variant?: string; categories?: string[]; images: { src: string; alt: string; category?: string }[] }
  | { type: "slides"; slides: { title: string; text: string; href: string; image?: string }[] }
  | { type: "industries"; items: string[] }
  | { type: "testimonial"; text: string; name: string }
  | { type: "unknown"; widget: string; text?: string; src?: string };

// Blocks after normalisation (adds grouped forms used by the renderer)
export type RenderBlock =
  | Exclude<Block, { type: "list" } | { type: "counter" } | { type: "feature" } | { type: "unknown" }>
  | { type: "list"; items: { text: string; href?: string }[] }
  | { type: "checklist"; items: string[] }
  | { type: "features"; items: Extract<Block, { type: "feature" }>[] }
  | { type: "stats"; items: { value: string; suffix: string; title: string }[] }
  | { type: "images"; images: { src: string; alt: string }[] };
