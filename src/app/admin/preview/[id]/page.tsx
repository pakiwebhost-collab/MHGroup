import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { getMenu, rowToPage } from "@/lib/cms/data";
import { getSiteInfo } from "@/lib/cms/site-info";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { PageView } from "@/components/site/page-view";

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

// Shows any page (drafts too) exactly as it will look, to signed-in CMS users only.
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const r = await queryOne<Parameters<typeof rowToPage>[0]>("SELECT id, slug, title, status, banner, sections, seo, show_cta, is_system, updated_at FROM pages WHERE id = ?", [Number(id) || 0]);
  if (!r) notFound();
  const page = rowToPage(r);
  const [menu, info] = await Promise.all([getMenu("main"), getSiteInfo()]);
  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-[70] bg-amber-400 px-4 py-2 text-center text-sm font-semibold text-ink">
        Preview{page.status === "draft" ? " of a draft — not visible to visitors" : ""}. <a href={`/admin/pages/${page.id}/`} className="underline">Back to editing</a>
      </div>
      <SiteHeader menu={menu} info={info} />
      <main id="main" className="flex-1">
        <PageView page={page} info={info} />
      </main>
      <SiteFooter info={info} />
    </>
  );
}
