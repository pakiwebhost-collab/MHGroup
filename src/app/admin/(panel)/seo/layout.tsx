import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/admin/page-header";
import { SeoTabs } from "@/components/admin/seo-tabs";

// Administrators only: these settings put code on every public page.
export default async function SeoLayout({ children }: { children: React.ReactNode }) {
  await requireUser("admin");
  return (
    <>
      <PageHeader title="SEO Settings" description="Redirects, structured data, analytics and verification codes for the website — no code changes needed." />
      <SeoTabs />
      {children}
    </>
  );
}
