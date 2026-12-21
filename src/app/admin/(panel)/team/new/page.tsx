import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { query } from "@/lib/db";
import { PageHeader } from "@/components/admin/page-header";
import { TeamForm } from "@/components/admin/team-form";

export const metadata = { title: "Add team member" };

export default async function NewMemberPage() {
  const deps = await query<{ department: string }>("SELECT DISTINCT department FROM team_members WHERE department IS NOT NULL AND department <> '' ORDER BY department");
  const max = await query<{ m: number | null }>("SELECT MAX(sort_order) m FROM team_members");
  return (
    <>
      <Link href="/admin/team/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> Team</Link>
      <PageHeader title="Add team member" />
      <TeamForm departments={deps.map((d) => d.department)} member={{ name: "", designation: "", department: "", bio: "", email: "", phone: "", linkedin: "", sort_order: Number(max[0]?.m || 0) + 10, is_featured: false, status: "published", photo: null }} />
    </>
  );
}
