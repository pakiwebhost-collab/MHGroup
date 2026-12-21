import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUp, ExternalLink, UserPlus, UserRound } from "lucide-react";
import { adminListTeam } from "@/lib/team";
import { PageHeader, Notice } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteTeamMemberAction, moveTeamMemberAction } from "@/app/admin/actions";

export const metadata = { title: "Team" };

export default async function TeamAdminPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const sp = await searchParams;
  const rows = await adminListTeam();
  return (
    <>
      <PageHeader
        title="Team"
        description="Members shown on the public Team page."
        actions={
          <>
            <a href="/team/" target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-semibold text-ink hover:bg-muted"><ExternalLink className="size-4" /> View page</a>
            <Link href="/admin/team/new/" className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue px-4 text-sm font-semibold text-white hover:bg-navy"><UserPlus className="size-4" /> Add member</Link>
          </>
        }
      />
      {sp.deleted && <Notice>Team member deleted.</Notice>}
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
          <UserRound className="mx-auto size-10 text-muted-foreground" />
          <p className="mt-4 font-semibold text-ink">No team members yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Add your first team member — they’ll appear on the website’s Team page.</p>
          <Link href="/admin/team/new/" className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-blue px-4 text-sm font-semibold text-white hover:bg-navy"><UserPlus className="size-4" /> Add member</Link>
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
          {rows.map((m, i) => (
            <li key={m.id} className="flex items-center gap-4 px-4 py-3">
              <div className="flex flex-col">
                <form action={moveTeamMemberAction}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="dir" value="up" /><button disabled={i === 0} className="grid size-6 place-items-center rounded text-neutral-400 hover:bg-muted hover:text-ink disabled:opacity-30" aria-label={`Move ${m.name} up`}><ArrowUp className="size-3.5" /></button></form>
                <form action={moveTeamMemberAction}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="dir" value="down" /><button disabled={i === rows.length - 1} className="grid size-6 place-items-center rounded text-neutral-400 hover:bg-muted hover:text-ink disabled:opacity-30" aria-label={`Move ${m.name} down`}><ArrowDown className="size-3.5" /></button></form>
              </div>
              <div className="relative size-12 shrink-0 overflow-hidden rounded-full bg-muted">
                {m.photo ? <Image src={m.photo} alt="" fill sizes="48px" className="object-cover" /> : <UserRound className="m-3 size-6 text-muted-foreground" />}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/team/${m.id}/`} className="font-medium text-ink hover:text-blue">{m.name}</Link>
                <p className="truncate text-sm text-muted-foreground">{m.designation}{m.department ? ` · ${m.department}` : ""}</p>
              </div>
              <div className="hidden gap-1.5 sm:flex">
                {!!m.is_featured && <Badge variant="outline">Leadership</Badge>}
                <Badge variant={m.status === "published" ? "default" : "secondary"}>{m.status}</Badge>
              </div>
              <Link href={`/admin/team/${m.id}/`} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue hover:bg-blue/10">Edit</Link>
              <ConfirmSubmit action={deleteTeamMemberAction} id={m.id} title="Delete this team member?" description={`${m.name} will be permanently removed from the website. This cannot be undone.`} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
