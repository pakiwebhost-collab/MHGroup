import Link from "next/link";
import { UserPlus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { PageHeader, Notice, fmtDateTime } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteUserAction } from "@/app/admin/actions";

export const metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  const me = await requireUser("admin");
  const sp = await searchParams;
  const users = await query<{ id: number; name: string; email: string; role: string; is_active: number; last_login_at: Date | null }>("SELECT id, name, email, role, is_active, last_login_at FROM users ORDER BY role, name");
  return (
    <>
      <PageHeader title="Users" description="People who can sign in to this CMS." actions={<Link href="/admin/users/new/" className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue px-4 text-sm font-semibold text-white hover:bg-navy"><UserPlus className="size-4" /> Add user</Link>} />
      {sp.saved && <Notice>User created.</Notice>}
      {sp.deleted && <Notice>User deleted.</Notice>}
      {sp.error === "self" && <Notice tone="error">You can’t delete your own account.</Notice>}
      {sp.error === "lastadmin" && <Notice tone="error">At least one active administrator must remain.</Notice>}
      <div className="overflow-x-auto rounded-2xl border border-border bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs uppercase tracking-wider text-muted-foreground"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Role</th><th className="hidden px-4 py-3 md:table-cell">Last sign-in</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3"><p className="font-medium text-ink">{u.name}{u.id === me.id && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}</p><p className="text-xs text-muted-foreground">{u.email}</p></td>
                <td className="px-4 py-3"><div className="flex gap-1.5"><Badge variant={u.role === "admin" ? "default" : "secondary"}>{u.role}</Badge>{!u.is_active && <Badge variant="destructive">disabled</Badge>}</div></td>
                <td className="hidden px-4 py-3 text-neutral-600 md:table-cell">{fmtDateTime(u.last_login_at)}</td>
                <td className="px-4 py-3"><div className="flex justify-end gap-1"><Link href={`/admin/users/${u.id}/`} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue hover:bg-blue/10">Edit</Link>{u.id !== me.id && <ConfirmSubmit action={deleteUserAction} id={u.id} title="Delete this user?" description={`${u.name} will no longer be able to sign in. This cannot be undone.`} />}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
