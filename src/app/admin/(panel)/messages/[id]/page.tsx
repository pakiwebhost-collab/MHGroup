import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, Reply } from "lucide-react";
import { execute, queryOne } from "@/lib/db";
import { PageHeader, fmtDateTime } from "@/components/admin/page-header";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteMessageAction, setMessageReadAction } from "@/app/admin/actions";

export const metadata = { title: "Enquiry" };

type M = { id: number; name: string; email: string; phone: string | null; subject: string | null; message: string; source_page: string | null; ip: string | null; user_agent: string | null; is_read: number; email_status: string; created_at: Date };

export default async function MessagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = await queryOne<M>("SELECT * FROM messages WHERE id = ?", [Number(id) || 0]);
  if (!m) notFound();
  if (!m.is_read) await execute("UPDATE messages SET is_read = 1 WHERE id = ?", [m.id]);
  const reply = `mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || "Your enquiry to MH Group"}`)}`;
  return (
    <>
      <Link href="/admin/messages/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> Enquiries</Link>
      <PageHeader
        title={m.subject || "No subject"}
        description={`Received ${fmtDateTime(m.created_at)}`}
        actions={
          <>
            <a href={reply} className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue px-4 text-sm font-semibold text-white hover:bg-navy"><Reply className="size-4" /> Reply by email</a>
            <form action={setMessageReadAction}>
              <input type="hidden" name="id" value={m.id} />
              <input type="hidden" name="read" value="0" />
              <button className="inline-flex h-10 items-center rounded-xl border border-border bg-white px-4 text-sm font-semibold text-ink hover:bg-muted">Mark unread</button>
            </form>
            <ConfirmSubmit action={deleteMessageAction} id={m.id} label="Delete" title="Delete this enquiry?" description="The enquiry will be permanently deleted. This cannot be undone." />
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-white p-6 shadow-sm lg:col-span-2">
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-neutral-700">{m.message}</p>
        </div>
        <dl className="space-y-4 rounded-2xl border border-border bg-white p-6 text-sm shadow-sm">
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">From</dt><dd className="mt-1 font-medium text-ink">{m.name}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Email</dt><dd className="mt-1"><a href={`mailto:${m.email}`} className="inline-flex items-center gap-1.5 text-blue hover:underline"><Mail className="size-3.5" />{m.email}</a></dd></div>
          {m.phone && <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Phone</dt><dd className="mt-1"><a href={`tel:${m.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 text-blue hover:underline"><Phone className="size-3.5" />{m.phone}</a></dd></div>}
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Sent from</dt><dd className="mt-1 text-neutral-700">{m.source_page || "—"}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Email notification</dt><dd className="mt-1 text-neutral-700">{m.email_status === "sent" ? "Delivered to inbox" : m.email_status === "failed" ? "Failed — check SMTP settings" : "Not sent (SMTP not configured)"}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">IP address</dt><dd className="mt-1 font-mono text-xs text-neutral-600">{m.ip || "—"}</dd></div>
        </dl>
      </div>
    </>
  );
}
