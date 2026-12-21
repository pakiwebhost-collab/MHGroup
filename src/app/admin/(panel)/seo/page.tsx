import { requireUser } from "@/lib/auth";
import { getSeoSettings } from "@/lib/seo-settings";
import { TrackingForm } from "@/components/admin/tracking-form";
import { LastSaved } from "@/components/admin/seo-fields";

export const metadata = { title: "SEO Settings" };

export default async function SeoTrackingPage() {
  await requireUser("admin");
  const { settings, updated } = await getSeoSettings();
  const last = [updated.ga4, updated.gtm, updated.metaPixel, updated.verification].filter(Boolean).sort((a, b) => +new Date(b!.at) - +new Date(a!.at))[0];
  return (
    <>
      <div className="mb-4 flex justify-end">
        <LastSaved at={last?.at} by={last?.by} />
      </div>
      <TrackingForm s={{ ga4: settings.ga4, gtm: settings.gtm, metaPixel: settings.metaPixel, verification: settings.verification }} />
    </>
  );
}
