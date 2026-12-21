import type { Metadata } from "next";
import { SITE_URL, absoluteUrl, site } from "./site";
import type { Page } from "./cms/data";
import type { SiteInfo } from "./cms/site-info";

type MetaInput = {
  title: string;
  description?: string | null;
  route: string;
  canonical?: string | null;
  image?: string | null;
  type?: "website" | "article";
  robots?: string | null;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  /** When true the title is used verbatim (no " - MHGroup" suffix). */
  absoluteTitle?: boolean;
};

/** Canonical URLs from the old site point at https://mhgroup.com.pk — keep them, but on staging use SITE_URL. */
export function canonicalFor(route: string, legacy?: string | null) {
  if (legacy) {
    try {
      const u = new URL(legacy);
      return absoluteUrl(u.pathname);
    } catch {}
  }
  return absoluteUrl(route);
}

export function buildMetadata(m: MetaInput): Metadata {
  const canonical = canonicalFor(m.route, m.canonical);
  const image = m.image ? absoluteUrl(m.image) : absoluteUrl(site.ogImage);
  const noindex = m.robots ? /noindex/i.test(m.robots) : false;
  return {
    title: m.absoluteTitle ? { absolute: m.title } : m.title,
    description: m.description || undefined,
    alternates: { canonical },
    robots: noindex
      ? { index: false, follow: true }
      : { index: true, follow: true, googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 } },
    openGraph: {
      type: m.type ?? "website",
      locale: "en_US",
      siteName: site.name,
      url: canonical,
      title: m.title,
      description: m.description || undefined,
      images: [{ url: image }],
      ...(m.type === "article" ? { publishedTime: m.publishedTime || undefined, modifiedTime: m.modifiedTime || undefined } : {}),
    },
    twitter: { card: "summary_large_image", title: m.title, description: m.description || undefined, images: [image] },
  };
}

const telIntl = (label?: string) => (label ? label.replace(/[^\d+]/g, "").replace(/^\+?(\d{2})(\d{2})(\d+)$/, "+$1-$2-$3") : undefined);
const sameAs = (i: SiteInfo) => [i.facebook, i.linkedin, i.instagram, i.youtube].filter(Boolean);
const street = (i: SiteInfo) => i.offices[0]?.address.replace(/,?\s*Karachi.*$/i, "").trim();

export const organizationJsonLd = (i: SiteInfo) => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: i.name,
  legalName: i.legalName,
  url: `${SITE_URL}/`,
  logo: absoluteUrl(site.schemaLogo),
  email: i.email,
  telephone: telIntl(i.phones[0]?.label),
  address: { "@type": "PostalAddress", streetAddress: street(i), addressLocality: "Karachi", addressCountry: "PK" },
  sameAs: sameAs(i),
  contactPoint: [{ "@type": "ContactPoint", telephone: telIntl(i.phones[0]?.label), contactType: "customer service", areaServed: "PK", availableLanguage: ["en", "ur"] }],
});

export const websiteJsonLd = (i: SiteInfo) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  url: `${SITE_URL}/`,
  name: i.name,
  publisher: { "@id": `${SITE_URL}/#organization` },
  inLanguage: "en-US",
  potentialAction: {
    "@type": "SearchAction",
    target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search/?q={search_term_string}` },
    "query-input": "required name=search_term_string",
  },
});

export const localBusinessJsonLd = (i: SiteInfo) => ({
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${SITE_URL}/#localbusiness`,
  name: i.legalName,
  image: absoluteUrl(i.ogImage),
  url: `${SITE_URL}/`,
  telephone: telIntl(i.phones[0]?.label),
  email: i.email,
  address: { "@type": "PostalAddress", streetAddress: street(i), addressLocality: "Karachi", addressRegion: "Sindh", addressCountry: "PK" },
  geo: { "@type": "GeoCoordinates", latitude: site.geo.lat, longitude: site.geo.lng },
  openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "00:00", closes: "23:59" }],
  parentOrganization: { "@id": `${SITE_URL}/#organization` },
});

/** Metadata for a CMS page: its SEO settings, falling back to the page title and banner. */
export function pageMetadata(p: Page, i: SiteInfo): Metadata {
  return buildMetadata({
    title: p.seo.title || (p.slug === "home" ? `${i.name} - ${i.description}`.slice(0, 70) : `${p.title} - ${i.name}`),
    absoluteTitle: true,
    description: p.seo.description || p.banner.intro || i.description,
    route: p.route,
    canonical: p.seo.canonical || null,
    image: p.seo.image || p.banner.image || i.ogImage,
    robots: p.seo.noindex ? "noindex, follow" : null,
    type: "website",
    modifiedTime: new Date(p.updatedAt).toISOString(),
  });
}

export const breadcrumbJsonLd = (items: { name: string; href: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.href) })),
});
