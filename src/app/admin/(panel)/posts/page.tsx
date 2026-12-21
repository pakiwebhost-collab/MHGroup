import Image from "next/image";
import Link from "next/link";
import { ExternalLink, PenSquare, Search } from "lucide-react";
import { adminListPosts } from "@/lib/posts";
import { PageHeader, Notice, fmtDateTime } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deletePostAction, setPostStatusAction } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

export const metadata = { title: "Blog Posts" };

export default async function PostsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string; deleted?: string }> }) {
  const sp = await searchParams;
  const { rows, total, page, pages } = await adminListPosts({ q: sp.q?.slice(0, 100), status: sp.status, page: Number(sp.page) || 1 });
  const qs = (o: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    const all = { q: sp.q, status: sp.status, ...o };
    for (const [k, v] of Object.entries(all)) if (v) u.set(k, String(v));
    return `/admin/posts/?${u}`;
  };
  return (
    <>
      <PageHeader title="Blog Posts" description={`${total} post${total === 1 ? "" : "s"}`} actions={<Link href="/admin/posts/new/" className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue px-4 text-sm font-semibold text-white hover:bg-navy"><PenSquare className="size-4" /> New post</Link>} />
      {sp.deleted && <Notice>Post deleted.</Notice>}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-border">
          {[["", "All"], ["published", "Published"], ["draft", "Drafts"]].map(([v, l]) => (
            <Link key={v} href={qs({ status: v || undefined, page: undefined })} className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", (sp.status || "") === v ? "bg-ink text-white" : "text-neutral-600 hover:bg-muted")}>{l}</Link>
          ))}
        </div>
        <form className="flex items-center gap-2 rounded-xl bg-white px-3 shadow-sm ring-1 ring-border">
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <Search className="size-4 text-muted-foreground" />
          <input name="q" defaultValue={sp.q} placeholder="Search posts…" aria-label="Search posts" className="h-10 w-56 bg-transparent text-sm outline-none" />
        </form>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Post</th>
                <th className="hidden px-4 py-3 md:table-cell">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="hidden px-4 py-3 lg:table-cell">Published</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">No posts found.</td></tr>
              )}
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                        {p.featured_image && <Image src={p.featured_image} alt="" fill sizes="48px" className="object-cover" />}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/admin/posts/${p.id}/`} className="line-clamp-1 font-medium text-ink hover:text-blue">{p.title}</Link>
                        <p className="truncate text-xs text-muted-foreground">/{p.slug}/</p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 text-neutral-600 md:table-cell">{p.category || "—"}</td>
                  <td className="px-4 py-3"><Badge variant={p.status === "published" ? "default" : "secondary"}>{p.status}</Badge></td>
                  <td className="hidden whitespace-nowrap px-4 py-3 text-neutral-600 lg:table-cell">{fmtDateTime(p.published_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {p.status === "published" && (
                        <a href={`/${p.slug}/`} target="_blank" rel="noopener" className="grid size-8 place-items-center rounded-lg text-neutral-500 hover:bg-muted hover:text-ink" aria-label="View on website"><ExternalLink className="size-4" /></a>
                      )}
                      <form action={setPostStatusAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="status" value={p.status === "published" ? "draft" : "published"} />
                        <button className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:bg-muted hover:text-ink">{p.status === "published" ? "Unpublish" : "Publish"}</button>
                      </form>
                      <Link href={`/admin/posts/${p.id}/`} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue hover:bg-blue/10">Edit</Link>
                      <ConfirmSubmit action={deletePostAction} id={p.id} title="Delete this post?" description={`“${p.title}” will be permanently deleted. This cannot be undone.`} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {pages > 1 && (
        <div className="mt-4 flex justify-center gap-1">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={qs({ page: n })} className={cn("grid size-9 place-items-center rounded-lg text-sm", n === page ? "bg-ink text-white" : "bg-white ring-1 ring-border hover:bg-muted")}>{n}</Link>
          ))}
        </div>
      )}
    </>
  );
}
