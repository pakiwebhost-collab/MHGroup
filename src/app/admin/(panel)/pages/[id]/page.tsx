import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { loadEditorPage, pageLinkOptions } from "@/lib/cms/admin";
import { Notice, PageHeader } from "@/components/admin/page-header";
import { PageEditor } from "@/components/admin/cms/page-editor";

export const metadata = { title: "Edit page" };

export default async function EditPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string; duplicated?: string }> }) {
  await requireUser();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const page = await loadEditorPage(Number(id) || 0);
  if (!page) notFound();
  return (
    <>
      <Link href="/admin/pages/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> All pages</Link>
      <PageHeader title={page.title} description={page.slug === "home" ? "The home page" : `/${page.slug}/`} />
      {sp.created && <Notice>Page created. {page.status === "draft" ? "It’s a draft: publish it when it’s ready, then add it to a menu." : "Add it to a menu so visitors can find it."}</Notice>}
      {sp.duplicated && <Notice>This is a copy (saved as a draft). Change its title and address, then publish it.</Notice>}
      <PageEditor key={page.loadedAt} initial={page} pageLinks={await pageLinkOptions()} />
    </>
  );
}
