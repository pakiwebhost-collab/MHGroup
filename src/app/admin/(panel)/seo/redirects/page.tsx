import Link from "next/link";
import { ExternalLink, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { legacyRedirects } from "@/lib/redirects.mjs";
import { Notice, fmtDateTime } from "@/components/admin/page-header";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { RedirectForm } from "@/components/admin/redirect-form";
import { deleteRedirectAction, toggleRedirectAction } from "@/app/admin/seo-actions";
import { cn } from "@/lib/utils";

export const metadata = { title: "Redirects" };

type Row = { id: number; source_path: string; destination: string; status_code: number; is_active: number; note: string | null; hits: number; last_hit_at: Date | null; updated_at: Date };

export default async function RedirectsPage({ searchParams }: { searchParams: Promise<{ q?: string; saved?: string; deleted?: string; error?: string }> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 200);
  const rows = await query<Row>(
    `SELECT id, source_path, destination, status_code, is_active, note, hits, last_hit_at, updated_at FROM redirects
     ${q ? "WHERE source_path LIKE ? OR destination LIKE ? OR note LIKE ?" : ""} ORDER BY updated_at DESC LIMIT 500`,
    q ? [`%${q}%`, `%${q}%`, `%${q}%`] : [],
  );
  const activeCount = rows.filter((r) => r.is_active).length;

  return (
    <>
      {sp.saved && <Notice>Redirect for {sp.saved} saved. It is live on the website within 15 seconds.</Notice>}
      {sp.deleted && <Notice>Redirect deleted.</Notice>}
      {sp.error === "loop" && <Notice tone="error">That redirect can’t be switched on: it would create a loop with another redirect.</Notice>}

      <RedirectForm compact initial={{ source: "", destination: "", status_code: 301, is_active: true, note: "" }} />

      <div className="mb-4 mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-ink">
          Redirects <span className="text-sm font-normal text-muted-foreground">({activeCount} active{rows.length !== activeCount ? `, ${rows.length - activeCount} off` : ""})</span>
        </h2>
        <form className="flex items-center gap-2 rounded-xl bg-white px-3 shadow-sm ring-1 ring-border">
          <Search className="size-4 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder="Search redirects…" aria-label="Search redirects" className="h-10 w-56 bg-transparent text-sm outline-none" />
        </form>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center text-sm text-muted-foreground">{q ? "No redirects match your search." : "No redirects yet. Add one above when a page moves or is removed."}</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Old URL → New URL</th>
                <th className="px-4 py-3">Type</th>
                <th className="hidden px-4 py-3 md:table-cell">Used</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id} className={cn(!r.is_active && "bg-muted/30 text-muted-foreground")}>
                  <td className="max-w-md px-4 py-3">
                    <p className="break-all font-mono text-xs text-ink">{r.source_path}</p>
                    <p className="mt-0.5 flex items-center gap-1 break-all font-mono text-xs text-neutral-500">
                      → {r.destination}
                      {r.destination.startsWith("http") && <ExternalLink className="size-3 shrink-0" aria-label="external" />}
                    </p>
                    {r.note && <p className="mt-1 text-xs text-muted-foreground">{r.note}</p>}
                  </td>
                  <td className="px-4 py-3"><span className={cn("rounded-md px-2 py-0.5 text-xs font-semibold", r.status_code === 301 ? "bg-blue/10 text-blue" : "bg-amber-50 text-amber-700")}>{r.status_code}</span></td>
                  <td className="hidden px-4 py-3 text-xs text-neutral-600 md:table-cell">
                    {r.hits.toLocaleString()} {r.hits === 1 ? "time" : "times"}
                    {r.last_hit_at && <p className="text-muted-foreground">last {fmtDateTime(r.last_hit_at)}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <form action={toggleRedirectAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" title={r.is_active ? "Switch off" : "Switch on"} className={r.is_active ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100" : "rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:bg-neutral-200"}>
                        {r.is_active ? "Active" : "Off"}
                      </button>
                    </form>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/seo/redirects/${r.id}/`} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue hover:bg-blue/10">Edit</Link>
                      <ConfirmSubmit action={deleteRedirectAction} id={r.id} title="Delete this redirect?" description={`Visitors to ${r.source_path} will no longer be sent to ${r.destination}.`} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-6 text-xs text-muted-foreground">
        Also built in: {legacyRedirects.length} permanent redirects for old WordPress addresses (feeds, categories, nested service URLs), uppercase URLs to lowercase, and removed spam pages answering 410 Gone. Redirects you add here take priority.
      </p>
    </>
  );
}
