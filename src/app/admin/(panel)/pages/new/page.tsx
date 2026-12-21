import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { newEditorPage, pageLinkOptions } from "@/lib/cms/admin";
import { PageHeader } from "@/components/admin/page-header";
import { PageEditor } from "@/components/admin/cms/page-editor";

export const metadata = { title: "New page" };

export default async function NewPage() {
  await requireUser();
  return (
    <>
      <Link href="/admin/pages/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> All pages</Link>
      <PageHeader title="New page" description="Build the page from sections, then add it to a menu so visitors can find it." />
      <PageEditor initial={newEditorPage()} pageLinks={await pageLinkOptions()} />
    </>
  );
}
