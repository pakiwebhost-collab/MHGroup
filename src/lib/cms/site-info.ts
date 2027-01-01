import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { isDbConfigured, queryOne } from "../db";
import { site } from "../site";
import { CMS_TAG } from "./data";

/** Company details used across the website (header, footer, contact page, structured data). Edited in CMS → Site Info. */
export type SiteInfo = {
  name: string;
  legalName: string;
  description: string;
  logo: string;
  favicon: string;
  faviconBackground: string;
  ogImage: string;
  email: string;
  phones: { label: string }[];
  whatsapp: string;
  hours: string;
  offices: { name: string; address: string; mapUrl: string }[];
  mapEmbed: string;
  facebook: string;
  linkedin: string;
  instagram: string;
  youtube: string;
  footerText: string;
  copyright: string;
  ctaHeading: string;
  ctaText: string;
  ctaButtonText: string;
  ctaButtonHref: string;
  callbackHeading: string;
  callbackText: string;
};

/** What the website had before Site Info was edited in the CMS. */
export const SITE_INFO_DEFAULTS: SiteInfo = {
  name: site.name,
  legalName: site.legalName,
  description: site.description,
  logo: site.logo,
  favicon: site.schemaLogo,
  faviconBackground: "charcoal", // the MH mark is white
  ogImage: site.ogImage,
  email: site.email,
  phones: site.phones.map((p) => ({ label: p.label })),
  whatsapp: site.whatsapp.number,
  hours: site.hours,
  offices: site.offices.map((o) => ({ ...o })),
  mapEmbed: site.mapEmbed,
  facebook: site.social.facebook,
  linkedin: site.social.linkedin,
  instagram: "",
  youtube: "",
  footerText:
    "We share your passion for transporting cargo safely, efficiently and sustainably around the world. As a global leader in container shipping our ships transport all types of goods all over the world, meeting critical deadlines for a huge range of customers.",
  copyright: "© All right reserved {year} MHGroup",
  ctaHeading: "Let’s talk about your next project",
  ctaText: "Calibration, inspection, training, logistics or marketing — one call connects you to the right MH Group team.",
  ctaButtonText: "Request a Call Back",
  ctaButtonHref: "/contact-us/#contact-form",
  callbackHeading: "Request a Call Back",
  callbackText: "Tell us what you need and our team will get back to you with the right solution.",
};

/** Phone number as a tel: link. */
export const telHref = (label: string) => `tel:${label.replace(/[^\d+]/g, "").replace(/^\(?\+?/, "+").replace(/^\+0/, "0")}`;

const load = unstable_cache(
  async (): Promise<Partial<SiteInfo>> => {
    const r = await queryOne<{ setting_value: string }>("SELECT setting_value FROM site_settings WHERE setting_key = 'siteInfo'");
    return r ? JSON.parse(r.setting_value) : {};
  },
  ["cms-site-info-v1"],
  { tags: [CMS_TAG], revalidate: 3600 },
);

export const getSiteInfo = cache(async (): Promise<SiteInfo> => {
  if (!isDbConfigured()) return SITE_INFO_DEFAULTS;
  try {
    const saved = await load();
    const out = { ...SITE_INFO_DEFAULTS };
    for (const [k, v] of Object.entries(saved)) {
      // Empty fields fall back to the defaults, except optional links that may be left blank on purpose.
      if (v !== "" && v !== null && v !== undefined && !(Array.isArray(v) && !v.length)) (out as Record<string, unknown>)[k] = v;
      else if (k === "instagram" || k === "youtube") (out as Record<string, unknown>)[k] = "";
    }
    // No image chosen: the MH mark, with the background it needs to be visible.
    if (!saved.favicon) out.faviconBackground = SITE_INFO_DEFAULTS.faviconBackground;
    return out;
  } catch (e) {
    console.error("[site-info] unavailable:", (e as Error).message);
    return SITE_INFO_DEFAULTS;
  }
});
