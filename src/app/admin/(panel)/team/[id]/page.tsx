import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { query } from "@/lib/db";
import { getTeamMember } from "@/lib/team";
import { PageHeader, Notice } from "@/components/admin/page-header";
import { TeamForm } from "@/components/admin/team-form";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteTeamMemberAction } from "@/app/admin/actions";

export const metadata = { title: "Edit team member" };

export default async function EditMemberPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const m = await getTeamMember(Number(id) || 0);
  if (!m) notFound();
  const deps = await query<{ department: string }>("SELECT DISTINCT department FROM team_members WHERE department IS NOT NULL AND department <> '' ORDER BY department");
  return (
    <>
      <Link href="/admin/team/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> Team</Link>
      <PageHeader title={m.name} description={m.designation} actions={<ConfirmSubmit action={deleteTeamMemberAction} id={m.id} label="Delete" title="Delete this team member?" description={`${m.name} will be permanently removed from the website. This cannot be undone.`} />} />
      {sp.saved && <Notice>Team member added.</Notice>}
      <TeamForm
        departments={deps.map((d) => d.department)}
        member={{ id: m.id, name: m.name, designation: m.designation, department: m.department ?? "", bio: m.bio ?? "", email: m.email ?? "", phone: m.phone ?? "", linkedin: m.linkedin ?? "", sort_order: m.sort_order, is_featured: !!m.is_featured, status: m.status, photo: m.photo }}
      />
    </>
  );
}
