import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { getPublishedPage } from "@/lib/cms/data";
import { getSiteInfo } from "@/lib/cms/site-info";
import { pageCrumbs } from "@/components/site/page-view";
import { SectionView } from "@/components/site/sections";
import { listCategories, listPublishedPosts } from "@/lib/posts";
import { buildMetadata } from "@/lib/seo";
import { PageHero } from "@/components/site/page-hero";
import { PostCard } from "@/components/site/post-card";
import { CtaBand } from "@/components/site/cta-band";
import { cn } from "@/lib/utils";

type SP = Promise<{ page?: string; category?: string; q?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const [p, info] = await Promise.all([getPublishedPage("blog"), getSiteInfo()]);
  const sp = await searchParams;
  const page = Number(sp.page) > 1 ? Number(sp.page) : 1;
  const filtered = Boolean(sp.category || sp.q);
  const meta = buildMetadata({
    title: p?.seo.title || `${p?.title || "Blog"} - ${info.name}`,
    absoluteTitle: true,
    description: p?.seo.description || p?.banner.intro || info.description,
    route: page > 1 ? `/blog/?page=${page}` : "/blog/",
    canonical: page > 1 ? null : p?.seo.canonical || null,
    image: p?.seo.image || p?.banner.image || info.ogImage,
    robots: filtered || p?.seo.noindex ? "noindex, follow" : null,
  });
  return meta;
}

export default async function BlogPage({ searchParams }: { searchParams: SP }) {
  await connection();
  const sp = await searchParams;
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const category = typeof sp.category === "string" ? sp.category.slice(0, 120) : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : undefined;
  const [{ posts, pages, total }, categories, p, info] = await Promise.all([listPublishedPosts({ page, perPage: 9, category, q }), listCategories(), getPublishedPage("blog"), getSiteInfo()]);
  const b = p?.banner;
  const [featured, ...rest] = posts;
  const showFeatured = page === 1 && !category && !q && featured;

  const href = (o: { page?: number; category?: string | null; q?: string | null }) => {
    const u = new URLSearchParams();
    const c = o.category === undefined ? category : o.category;
    const qq = o.q === undefined ? q : o.q;
    if (c) u.set("category", c);
    if (qq) u.set("q", qq);
    if (o.page && o.page > 1) u.set("page", String(o.page));
    const s = u.toString();
    return `/blog/${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHero title={b?.title || p?.title || "Blog"} eyebrow={b?.eyebrow} intro={b?.intro} image={b?.image || undefined} align={b?.align} crumbs={p ? await pageCrumbs(p) : [{ label: "Blog", href: "/blog/" }]}>
        <form action="/blog/" method="get" role="search" className="mt-8 flex max-w-xl items-center gap-2 rounded-full bg-white p-1.5 shadow-xl shadow-black/20">
          {category && <input type="hidden" name="category" value={category} />}
          <Search className="ml-3 size-5 shrink-0 text-neutral-400" aria-hidden />
          <label htmlFor="blog-q" className="sr-only">Search articles</label>
          <input id="blog-q" name="q" defaultValue={q} placeholder="Search articles…" className="h-11 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-neutral-400" />
          <button type="submit" className="h-11 rounded-full bg-maroon px-6 text-sm font-semibold text-white transition hover:bg-navy">Search</button>
        </form>
      </PageHero>

      <section className="container-site py-12 lg:py-16">
        <nav aria-label="Blog categories" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
          <Link href={href({ category: null, page: 1 })} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition", !category ? "border-maroon bg-maroon text-white" : "border-border bg-white text-neutral-700 hover:border-maroon hover:text-maroon")}>
            All articles
          </Link>
          {categories.map((c) => (
            <Link key={c.category} href={href({ category: c.category, page: 1 })} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition", category === c.category ? "border-maroon bg-maroon text-white" : "border-border bg-white text-neutral-700 hover:border-maroon hover:text-maroon")}>
              {c.category} <span className="opacity-60">({c.n})</span>
            </Link>
          ))}
        </nav>

        {(q || category) && (
          <p className="mt-6 text-sm text-neutral-600">
            {total} article{total === 1 ? "" : "s"} {q && <>matching “<strong className="text-ink">{q}</strong>”</>} {category && <>in <strong className="text-ink">{category}</strong></>} ·{" "}
            <Link href="/blog/" className="font-medium text-maroon hover:underline">Clear filters</Link>
          </p>
        )}

        {posts.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-dashed border-border p-16 text-center">
            <p className="text-lg font-semibold text-ink">No articles found.</p>
            <p className="mt-1 text-neutral-600">Try a different search, or browse all articles.</p>
            <Link href="/blog/" className="mt-6 inline-flex rounded-full bg-maroon px-6 py-3 text-sm font-semibold text-white">View all articles</Link>
          </div>
        ) : (
          <>
            {showFeatured && <PostCard post={featured} featured className="mt-10" />}
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {(showFeatured ? rest : posts).map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          </>
        )}

        {pages > 1 && (
          <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-2">
            {page > 1 ? (
              <Link href={href({ page: page - 1 })} rel="prev" className="inline-flex h-10 items-center gap-1 rounded-full border border-border px-4 text-sm font-medium hover:border-maroon hover:text-maroon">
                <ChevronLeft className="size-4" /> Prev
              </Link>
            ) : null}
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={href({ page: n })} aria-current={n === page ? "page" : undefined} className={cn("grid size-10 place-items-center rounded-full text-sm font-medium transition", n === page ? "bg-maroon text-white" : "border border-border hover:border-maroon hover:text-maroon")}>
                {n}
              </Link>
            ))}
            {page < pages ? (
              <Link href={href({ page: page + 1 })} rel="next" className="inline-flex h-10 items-center gap-1 rounded-full border border-border px-4 text-sm font-medium hover:border-maroon hover:text-maroon">
                Next <ChevronRight className="size-4" />
              </Link>
            ) : null}
          </nav>
        )}
      </section>
      {p?.sections.map((s, i) => <SectionView key={i} section={s} index={i + 1} ctx={{ page: p, info }} />)}
      {(p ? p.showCta : true) && <CtaBand info={info} />}
    </>
  );
}
