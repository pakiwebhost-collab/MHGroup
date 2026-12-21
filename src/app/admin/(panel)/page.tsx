import Link from "next/link";
import { FileText, Inbox, PenSquare, UserPlus, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { PageHeader, Notice, fmtDateTime } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { mailConfigured } from "@/lib/mail";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const c = await queryOne<{ published: number; drafts: number; team: number; unread: number; total: number }>(
    `SELECT (SELECT COUNT(*) FROM posts WHERE status='published') published, (SELECT COUNT(*) FROM posts WHERE status='draft') drafts,
            (SELECT COUNT(*) FROM team_members) team, (SELECT COUNT(*) FROM messages WHERE is_read=0) unread, (SELECT COUNT(*) FROM messages) total`,
  );
  const messages = await query<{ id: number; name: string; subject: string | null; created_at: Date; is_read: number }>("SELECT id, name, subject, created_at, is_read FROM messages ORDER BY created_at DESC LIMIT 6");
  const posts = await query<{ id: number; title: string; status: string; updated_at: Date }>("SELECT id, title, status, updated_at FROM posts ORDER BY updated_at DESC LIMIT 6");
  const stats = [
    { label: "Published posts", value: c?.published, href: "/admin/posts/?status=published", Icon: FileText },
    { label: "Drafts", value: c?.drafts, href: "/admin/posts/?status=draft", Icon: PenSquare },
    { label: "Team members", value: c?.team, href: "/admin/team/", Icon: Users },
    { label: "Unread enquiries", value: c?.unread, href: "/admin/messages/", Icon: Inbox },
  ];
  return (
    <>
      <PageHeader
        title={`Welcome, ${user.name.split(" ")[0]}`}
        description="Here’s what’s happening on mhgroup.com.pk."
        actions={
          <>
            <Link href="/admin/posts/new/" className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue px-4 text-sm font-semibold text-white hover:bg-navy"><PenSquare className="size-4" /> New post</Link>
            <Link href="/admin/team/new/" className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-semibold text-ink hover:bg-muted"><UserPlus className="size-4" /> Add team member</Link>
          </>
        }
      />
      {sp.error === "forbidden" && <Notice tone="error">That section is only available to administrators.</Notice>}
      {!mailConfigured() && <Notice tone="error">Email delivery isn’t configured (SMTP settings missing). Enquiries are still saved here in the CMS.</Notice>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, href, Icon }) => (
          <Link key={label} href={href} className="rounded-2xl border border-border bg-white p-5 shadow-sm transition hover:border-blue/40 hover:shadow-md">
            <Icon className="size-5 text-blue" />
            <p className="mt-4 text-3xl font-bold text-ink">{Number(value || 0)}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </Link>
        ))}
      </div>
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <section className="rounded-2xl border border-border bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-semibold text-ink">Latest enquiries</h2>
            <Link href="/admin/messages/" className="text-sm font-medium text-blue hover:underline">View all</Link>
          </div>
          <ul className="divide-y divide-border">
            {messages.length === 0 && <li className="px-5 py-8 text-center text-sm text-muted-foreground">No enquiries yet.</li>}
            {messages.map((m) => (
              <li key={m.id}>
                <Link href={`/admin/messages/${m.id}/`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/50">
                  <span className="min-w-0">
                    <span className={`block truncate text-sm ${m.is_read ? "text-neutral-700" : "font-semibold text-ink"}`}>{m.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{m.subject || "No subject"}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{fmtDateTime(m.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-border bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-semibold text-ink">Recently edited posts</h2>
            <Link href="/admin/posts/" className="text-sm font-medium text-blue hover:underline">View all</Link>
          </div>
          <ul className="divide-y divide-border">
            {posts.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/posts/${p.id}/`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/50">
                  <span className="truncate text-sm text-ink">{p.title}</span>
                  <Badge variant={p.status === "published" ? "default" : "secondary"}>{p.status}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
