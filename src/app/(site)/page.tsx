import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getPublishedPage } from "@/lib/cms/data";
import { getSiteInfo } from "@/lib/cms/site-info";
import { getSiteSeo } from "@/lib/seo-settings";
import { localBusinessJsonLd, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/site/json-ld";
import { PageView } from "@/components/site/page-view";

// The home page is the CMS page "home". Rendered per request so the latest blog posts are always shown.
export async function generateMetadata(): Promise<Metadata> {
  const [page, info] = await Promise.all([getPublishedPage("home"), getSiteInfo()]);
  return page ? pageMetadata(page, info) : {};
}

export default async function HomePage() {
  await connection();
  const [page, info, seo] = await Promise.all([getPublishedPage("home"), getSiteInfo(), getSiteSeo()]);
  if (!page) notFound();
  return (
    <>
      {seo.settings.builtInSchema.enabled && <JsonLd data={localBusinessJsonLd(info)} />}
      <PageView page={page} info={info} />
    </>
  );
}
