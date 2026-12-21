import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ArrowRight, FileText, Newspaper, Search } from "lucide-react";
import { searchPages } from "@/lib/cms/data";
import { listPublishedPosts } from "@/lib/posts";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true }, alternates: { canonical: "/search/" } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; s?: string }> }) {
  await connection();
  const sp = await searchParams;
  const q = String(sp.q ?? sp.s ?? "").trim().slice(0, 100);
  const terms = q.toLowerCase().split(/\s+/).filter((t) => t.length > 1);

  let pages: Awaited<ReturnType<typeof searchPages>> = [];
  if (terms.length) {
    try {
      pages = await searchPages(terms);
    } catch {}
  }

  let posts: Awaited<ReturnType<typeof listPublishedPosts>>["posts"] = [];
  if (q) {
    try {
      posts = (await listPublishedPosts({ q, perPage: 12 })).posts;
    } catch {}
  }

  return (
    <>
      <PageHero title={q ? `Search results for “${q}”` : "Search"} crumbs={[{ label: "Search", href: "/search/" }]}>
        <form action="/search/" method="get" role="search" className="mt-8 flex max-w-xl items-center gap-2 rounded-full bg-white p-1.5 shadow-xl shadow-black/20">
          <Search className="ml-3 size-5 shrink-0 text-neutral-400" aria-hidden />
          <label htmlFor="site-q" className="sr-only">Search the website</label>
          <input id="site-q" name="q" defaultValue={q} placeholder="Search services, projects, articles…" autoFocus className="h-11 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-neutral-400" />
          <button type="submit" className="h-11 rounded-full bg-maroon px-6 text-sm font-semibold text-white transition hover:bg-navy">Search</button>
        </form>
      </PageHero>
      <section className="container-site max-w-4xl py-12 lg:py-16">
        {!q ? (
          <p className="text-neutral-600">Type a keyword above — for example “calibration”, “crane”, “container” or “LEEA”.</p>
        ) : pages.length + posts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border p-12 text-center">
            <p className="text-lg font-semibold text-ink">No results found.</p>
            <p className="mt-1 text-neutral-600">Try different keywords, or <Link href="/contact-us/" className="text-maroon hover:underline">ask our team</Link>.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {pages.length > 0 && (
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-ink"><FileText className="size-5 text-maroon" /> Services & pages ({pages.length})</h2>
                <ul className="mt-5 divide-y divide-border rounded-2xl border border-border bg-white">
                  {pages.map((p) => (
                    <li key={p.route}>
                      <Link href={p.route} className="group block p-5 transition hover:bg-mist">
                        <span className="flex items-center justify-between gap-3 font-semibold text-ink group-hover:text-maroon">{p.h1} <ArrowRight className="size-4 shrink-0 opacity-40" /></span>
                        <span className="mt-1 block text-sm text-neutral-600">{p.text}</span>
                        <span className="mt-1 block text-xs text-maroon/70">{p.route}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {posts.length > 0 && (
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-ink"><Newspaper className="size-5 text-maroon" /> Articles ({posts.length})</h2>
                <ul className="mt-5 divide-y divide-border rounded-2xl border border-border bg-white">
                  {posts.map((p) => (
                    <li key={p.id}>
                      <Link href={`/${p.slug}/`} className="group block p-5 transition hover:bg-mist">
                        <span className="font-semibold text-ink group-hover:text-maroon">{p.title}</span>
                        {p.excerpt && <span className="mt-1 line-clamp-2 block text-sm text-neutral-600">{p.excerpt}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
