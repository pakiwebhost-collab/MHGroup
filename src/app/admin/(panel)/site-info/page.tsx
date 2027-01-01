import { requireUser } from "@/lib/auth";
import { SITE_INFO_DEFAULTS, getSiteInfo } from "@/lib/cms/site-info";
import { PageHeader } from "@/components/admin/page-header";
import { SiteInfoForm } from "@/components/admin/cms/site-info-form";

export const metadata = { title: "Site Info" };

export default async function SiteInfoPage() {
  await requireUser("admin");
  const info = await getSiteInfo();
  return (
    <>
      <PageHeader title="Site Info" description="Company details, favicon, contact information, social links, footer text and the call-to-action band — shown across the whole website." />
      <SiteInfoForm initial={info as unknown as Record<string, unknown>} fallbackIcon={SITE_INFO_DEFAULTS.favicon} />
    </>
  );
}
