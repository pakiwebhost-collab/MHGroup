import Link from "next/link";
import { Inbox } from "lucide-react";
import { query } from "@/lib/db";
import { PageHeader, Notice, fmtDateTime } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const metadata = { title: "Enquiries" };

type Row = { id: number; name: string; email: string; subject: string | null; message: string; is_read: number; email_status: string; created_at: Date };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ filter?: string; deleted?: string; page?: string }> }) {
  const sp = await searchParams;
  const unreadOnly = sp.filter === "unread";
  const page = Math.max(1, Number(sp.page) || 1);
  const rows = await query<Row>(`SELECT id, name, email, subject, LEFT(message, 160) message, is_read, email_status, created_at FROM messages ${unreadOnly ? "WHERE is_read = 0" : ""} ORDER BY created_at DESC LIMIT 30 OFFSET ?`, [(page - 1) * 30]);
  const [{ n }] = await query<{ n: number }>(`SELECT COUNT(*) n FROM messages ${unreadOnly ? "WHERE is_read = 0" : ""}`);
  const pages = Math.max(1, Math.ceil(Number(n) / 30));
  return (
    <>
      <PageHeader title="Enquiries" description="Messages sent through the website’s contact form." />
      {sp.deleted && <Notice>Enquiry deleted.</Notice>}
      <div className="mb-4 flex gap-1 self-start rounded-xl bg-white p-1 shadow-sm ring-1 ring-border w-fit">
        <Link href="/admin/messages/" className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", !unreadOnly ? "bg-ink text-white" : "text-neutral-600 hover:bg-muted")}>All</Link>
        <Link href="/admin/messages/?filter=unread" className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", unreadOnly ? "bg-ink text-white" : "text-neutral-600 hover:bg-muted")}>Unread</Link>
      </div>
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center text-muted-foreground">
          <Inbox className="mx-auto size-10" />
          <p className="mt-3">No enquiries {unreadOnly ? "unread" : "yet"}.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
          {rows.map((m) => (
            <li key={m.id}>
              <Link href={`/admin/messages/${m.id}/`} className="flex gap-4 px-5 py-4 hover:bg-muted/40">
                <span className={cn("mt-2 size-2 shrink-0 rounded-full", m.is_read ? "bg-transparent" : "bg-blue")} aria-label={m.is_read ? undefined : "Unread"} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className={cn("text-sm", m.is_read ? "text-neutral-700" : "font-semibold text-ink")}>{m.name}</span>
                    <span className="text-xs text-muted-foreground">{m.email}</span>
                    {m.email_status === "failed" && <Badge variant="destructive">email failed</Badge>}
                  </div>
                  <p className="mt-0.5 truncate text-sm font-medium text-ink">{m.subject || "No subject"}</p>
                  <p className="truncate text-sm text-muted-foreground">{m.message}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{fmtDateTime(m.created_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <div className="mt-4 flex justify-center gap-1">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link key={p} href={`/admin/messages/?${unreadOnly ? "filter=unread&" : ""}page=${p}`} className={cn("grid size-9 place-items-center rounded-lg text-sm", p === page ? "bg-ink text-white" : "bg-white ring-1 ring-border")}>{p}</Link>
          ))}
        </div>
      )}
    </>
  );
}
