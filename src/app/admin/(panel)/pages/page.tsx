import Link from "next/link";
import { Copy, ExternalLink, FilePlus2, Menu as MenuIcon, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { routeOf } from "@/lib/cms/data";
import { PageHeader, Notice, fmtDateTime } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deletePageAction, duplicatePageAction, setPageStatusAction } from "@/app/admin/cms-actions";
import { cn } from "@/lib/utils";

export const metadata = { title: "Pages" };

type Row = { id: number; slug: string; title: string; status: "draft" | "published"; is_system: number; updated_at: Date; by_name: string | null; in_menu: number };

export default async function PagesList({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; deleted?: string; error?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 100);
  const status = sp.status === "draft" || sp.status === "published" ? sp.status : "";
  const where: string[] = [];
  const args: unknown[] = [];
  // Every word must match the title or the address.
  for (const w of q.split(/\s+/).filter(Boolean).slice(0, 6)) {
    where.push("(p.title LIKE ? OR p.slug LIKE ?)");
    args.push(`%${w}%`, `%${w}%`);
  }
  if (status) {
    where.push("p.status = ?");
    args.push(status);
  }
  const rows = await query<Row>(
    `SELECT p.id, p.slug, p.title, p.status, p.is_system, p.updated_at, u.name AS by_name,
            EXISTS(SELECT 1 FROM menu_items m WHERE m.page_id = p.id AND m.is_active = 1) AS in_menu
     FROM pages p LEFT JOIN users u ON u.id = p.updated_by
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY p.is_system DESC, p.title`,
    args,
  );
  const counts = await query<{ status: string; n: number }>("SELECT status, COUNT(*) n FROM pages GROUP BY status");
  const total = counts.reduce((a, c) => a + Number(c.n), 0);
  const qs = (o: Record<string, string>) => `/admin/pages/?${new URLSearchParams(Object.entries({ q, status, ...o }).filter(([, v]) => v))}`;

  return (
    <>
      <PageHeader
        title="Pages"
        description={`${total} pages on the website. Every page is edited here; add them to the navigation in Menus.`}
        actions={
          <>
            <Link href="/admin/menus/" className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-semibold text-ink hover:bg-muted"><MenuIcon className="size-4" /> Menus</Link>
            <Link href="/admin/pages/new/" className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue px-4 text-sm font-semibold text-white hover:bg-navy"><FilePlus2 className="size-4" /> New page</Link>
          </>
        }
      />
      {sp.deleted && <Notice>Page deleted, and removed from the menus.</Notice>}
      {sp.error === "system" && <Notice tone="error">The home and blog pages can’t be deleted.</Notice>}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-border">
          {[["", "All"], ["published", "Published"], ["draft", "Drafts"]].map(([v, l]) => (
            <Link key={v} href={qs({ status: v })} className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", status === v ? "bg-ink text-white" : "text-neutral-600 hover:bg-muted")}>
              {l} {v && <span className="opacity-60">({counts.find((c) => c.status === v)?.n ?? 0})</span>}
            </Link>
          ))}
        </div>
        <form className="flex items-center gap-2 rounded-xl bg-white px-3 shadow-sm ring-1 ring-border">
          {status && <input type="hidden" name="status" value={status} />}
          <Search className="size-4 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder="Search pages…" aria-label="Search pages" className="h-10 w-56 bg-transparent text-sm outline-none" />
        </form>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Page</th>
              <th className="px-4 py-3">Status</th>
              <th className="hidden px-4 py-3 md:table-cell">Last updated</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3">
                  <Link href={`/admin/pages/${r.id}/`} className="font-medium text-ink hover:text-maroon">{r.title}</Link>
                  <p className="font-mono text-xs text-muted-foreground">
                    {routeOf(r.slug)}
                    {!!r.in_menu && <span className="ml-2 rounded bg-mist px-1.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wide text-ink">In menu</span>}
                    {!!r.is_system && <span className="ml-1 rounded bg-mist px-1.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wide text-ink">Fixed</span>}
                  </p>
                </td>
                <td className="px-4 py-3">
                  {r.is_system ? (
                    <Badge>Published</Badge>
                  ) : (
                    <form action={setPageStatusAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="status" value={r.status === "published" ? "draft" : "published"} />
                      <button type="submit" title={r.status === "published" ? "Unpublish (make draft)" : "Publish"}>
                        <Badge variant={r.status === "published" ? "default" : "secondary"}>{r.status === "published" ? "Published" : "Draft"}</Badge>
                      </button>
                    </form>
                  )}
                </td>
                <td className="hidden px-4 py-3 text-xs text-neutral-600 md:table-cell">
                  {fmtDateTime(r.updated_at)}
                  {r.by_name && <span className="block text-muted-foreground">by {r.by_name}</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/admin/pages/${r.id}/`} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue hover:bg-blue/10">Edit</Link>
                    {r.status === "published" && (
                      <a href={routeOf(r.slug)} target="_blank" rel="noopener" className="grid size-8 place-items-center rounded-lg text-neutral-500 hover:bg-muted hover:text-ink" aria-label={`View ${r.title} on the website`} title="View"><ExternalLink className="size-4" /></a>
                    )}
                    <form action={duplicatePageAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="grid size-8 place-items-center rounded-lg text-neutral-500 hover:bg-muted hover:text-ink" aria-label={`Duplicate ${r.title}`} title="Duplicate"><Copy className="size-4" /></button>
                    </form>
                    {!r.is_system && <ConfirmSubmit action={deletePageAction} id={r.id} title={`Delete “${r.title}”?`} description={`The page ${routeOf(r.slug)} will be removed from the website and from every menu. Visitors to its address will see “page not found” unless you add a redirect in SEO Settings. This cannot be undone.`} />}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">No pages match.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
