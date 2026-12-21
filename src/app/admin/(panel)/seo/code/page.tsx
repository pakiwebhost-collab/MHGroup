import { requireUser } from "@/lib/auth";
import { getSeoSettings } from "@/lib/seo-settings";
import { CustomCodeForm } from "@/components/admin/custom-code-form";
import { LastSaved } from "@/components/admin/seo-fields";

export const metadata = { title: "Header & Footer Code" };

export default async function SeoCodePage() {
  await requireUser("admin");
  const { settings, updated } = await getSeoSettings();
  const last = [updated.headCode, updated.footerCode].filter(Boolean).sort((a, b) => +new Date(b!.at) - +new Date(a!.at))[0];
  return (
    <>
      <div className="mb-4 flex justify-end">
        <LastSaved at={last?.at} by={last?.by} />
      </div>
      <CustomCodeForm s={{ headCode: settings.headCode, footerCode: settings.footerCode }} />
    </>
  );
}
