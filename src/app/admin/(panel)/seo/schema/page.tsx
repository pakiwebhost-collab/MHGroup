import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { getSeoSettings } from "@/lib/seo-settings";
import { Notice, fmtDateTime } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteSchemaAction, saveBuiltInSchemaAction, toggleSchemaAction } from "@/app/admin/seo-actions";

export const metadata = { title: "Schema Markup" };

function typesOf(json: string) {
  try {
    const d = JSON.parse(json);
    const items = (Array.isArray(d) ? d : [d]).flatMap((x) => (Array.isArray(x?.["@graph"]) ? x["@graph"] : [x]));
    return [...new Set(items.flatMap((x) => [x?.["@type"]].flat()).filter(Boolean).map(String))];
  } catch {
    return [];
  }
}

export default async function SchemaListPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const [{ settings }, rows] = await Promise.all([
    getSeoSettings(),
    query<{ id: number; name: string; target_paths: string | null; json_ld: string; is_active: number; updated_at: Date }>("SELECT id, name, target_paths, json_ld, is_active, updated_at FROM schema_markup ORDER BY name"),
  ]);

  return (
    <>
      {sp.saved === "builtin" && <Notice>Built-in schema setting saved and applied to the website.</Notice>}
      {sp.saved && sp.saved !== "builtin" && <Notice>Schema saved and live on the website ({sp.saved}).</Notice>}
      {sp.deleted && <Notice>Schema deleted.</Notice>}

      <section className="mb-6 rounded-2xl border border-border bg-white p-6 shadow-sm">
        <form action={saveBuiltInSchemaAction} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">Built-in schema</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              The website already describes MH Group to search engines: <b>Organization</b> and <b>WebSite</b> (with site search) on every page, and <b>LocalBusiness</b> on the home page. Breadcrumbs, blog articles and FAQs are always included. Switch this off only if you replace it with your own Organization schema below.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <Switch name="enabled" defaultChecked={settings.builtInSchema.enabled} /> {settings.builtInSchema.enabled ? "On" : "Off"}
            </label>
            <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">Save</button>
          </div>
        </form>
      </section>

      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-ink">Custom schema ({rows.length})</h2>
        <Link href="/admin/seo/schema/new/" className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue px-4 text-sm font-semibold text-white hover:bg-navy">
          <Plus className="size-4" /> Add schema
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center text-sm text-muted-foreground">
          No custom schema yet. Add FAQ, Service, Event or other structured data to help pages qualify for rich results in Google.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="hidden px-4 py-3 md:table-cell">Shown on</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => {
                const targets = (r.target_paths || "").split("\n").filter(Boolean);
                return (
                  <tr key={r.id}>
                    <td className="px-4 py-3">
                      <Link href={`/admin/seo/schema/${r.id}/`} className="font-medium text-ink hover:text-maroon">{r.name}</Link>
                      <p className="text-xs text-muted-foreground">Updated {fmtDateTime(r.updated_at)}</p>
                    </td>
                    <td className="px-4 py-3"><div className="flex flex-wrap gap-1">{typesOf(r.json_ld).map((t) => <Badge key={t} variant="secondary">{t}</Badge>)}</div></td>
                    <td className="hidden px-4 py-3 font-mono text-xs text-neutral-600 md:table-cell">{targets.length ? targets.slice(0, 3).join(", ") + (targets.length > 3 ? ` +${targets.length - 3}` : "") : <span className="font-sans">Every page</span>}</td>
                    <td className="px-4 py-3">
                      <form action={toggleSchemaAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" title={r.is_active ? "Switch off" : "Switch on"} className={r.is_active ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100" : "rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:bg-neutral-200"}>
                          {r.is_active ? "Active" : "Off"}
                        </button>
                      </form>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link href={`/admin/seo/schema/${r.id}/`} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue hover:bg-blue/10">Edit</Link>
                        <ConfirmSubmit action={deleteSchemaAction} id={r.id} title="Delete this schema?" description={`“${r.name}” will be removed from the website. This cannot be undone.`} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
