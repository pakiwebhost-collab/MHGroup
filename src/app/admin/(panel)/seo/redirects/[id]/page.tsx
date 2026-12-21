import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { RedirectForm } from "@/components/admin/redirect-form";
import { fmtDateTime } from "@/components/admin/page-header";

export const metadata = { title: "Edit redirect" };

export default async function EditRedirectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("admin");
  const { id } = await params;
  const r = await queryOne<{ id: number; source_path: string; destination: string; status_code: number; is_active: number; note: string | null; hits: number; created_at: Date; updated_at: Date; by_name: string | null }>(
    "SELECT r.*, u.name AS by_name FROM redirects r LEFT JOIN users u ON u.id = r.updated_by WHERE r.id = ?",
    [Number(id) || 0],
  );
  if (!r) notFound();
  return (
    <>
      <Link href="/admin/seo/redirects/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> All redirects</Link>
      <RedirectForm initial={{ id: r.id, source: r.source_path, destination: r.destination, status_code: r.status_code, is_active: !!r.is_active, note: r.note || "" }} />
      <p className="mt-4 text-xs text-muted-foreground">
        Used {r.hits.toLocaleString()} times · created {fmtDateTime(r.created_at)} · last changed {fmtDateTime(r.updated_at)}{r.by_name ? ` by ${r.by_name}` : ""}
      </p>
    </>
  );
}
