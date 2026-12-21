import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { WhatsappButton } from "@/components/site/whatsapp-button";
import { JsonLd } from "@/components/site/json-ld";
import { CustomCode, CustomSchema, TrackingScripts } from "@/components/site/seo-scripts";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { getSiteSeo } from "@/lib/seo-settings";
import { ID_PATTERNS } from "@/lib/seo-config";
import { getMenu } from "@/lib/cms/data";
import { getSiteInfo } from "@/lib/cms/site-info";

// SEO Settings are applied when pages are rendered. Saving them in the CMS refreshes every page
// straight away; this is a fallback, e.g. when the database was unavailable during a build.
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteSeo();
  const v = settings.verification;
  if (!v.enabled) return {};
  const google = ID_PATTERNS.verification.test(v.google) ? v.google : undefined;
  const bing = ID_PATTERNS.verification.test(v.bing) ? v.bing : undefined;
  if (!google && !bing) return {};
  return { verification: { google, other: bing ? { "msvalidate.01": bing } : undefined } };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [{ settings, schemas, headNodes, footerNodes }, menu, info] = await Promise.all([getSiteSeo(), getMenu("main"), getSiteInfo()]);
  return (
    <>
      <TrackingScripts
        gtm={settings.gtm.enabled ? settings.gtm.id : undefined}
        ga4={settings.ga4.enabled ? settings.ga4.id : undefined}
        metaPixel={settings.metaPixel.enabled ? settings.metaPixel.id : undefined}
      />
      <CustomCode nodes={headNodes} place="head" />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-navy">
        Skip to content
      </a>
      <SiteHeader menu={menu} info={info} />
      {settings.builtInSchema.enabled && (
        <>
          <JsonLd data={organizationJsonLd(info)} />
          <JsonLd data={websiteJsonLd(info)} />
        </>
      )}
      <CustomSchema blocks={schemas.map(({ id, targets, json }) => ({ id, targets, json }))} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter info={info} />
      <WhatsappButton number={info.whatsapp} />
      <CustomCode nodes={footerNodes} place="footer" />
    </>
  );
}
