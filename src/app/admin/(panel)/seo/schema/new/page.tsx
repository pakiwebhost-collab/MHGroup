import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { SchemaForm } from "@/components/admin/schema-form";

export const metadata = { title: "Add schema" };

export default async function NewSchemaPage() {
  await requireUser("admin");
  return (
    <>
      <Link href="/admin/seo/schema/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> All schema</Link>
      <SchemaForm initial={{ name: "", targets: "", json_ld: "", is_active: true }} />
    </>
  );
}
