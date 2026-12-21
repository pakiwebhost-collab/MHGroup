import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { SchemaForm } from "@/components/admin/schema-form";

export const metadata = { title: "Edit schema" };

export default async function EditSchemaPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("admin");
  const { id } = await params;
  const row = await queryOne<{ id: number; name: string; target_paths: string | null; json_ld: string; is_active: number }>("SELECT id, name, target_paths, json_ld, is_active FROM schema_markup WHERE id = ?", [Number(id) || 0]);
  if (!row) notFound();
  return (
    <>
      <Link href="/admin/seo/schema/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> All schema</Link>
      <SchemaForm initial={{ id: row.id, name: row.name, targets: row.target_paths || "", json_ld: row.json_ld, is_active: !!row.is_active }} />
    </>
  );
}
