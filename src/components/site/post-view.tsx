import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, CalendarDays, Clock, Tag, UserRound } from "lucide-react";
import { adjacentPosts, relatedPosts, type Post } from "@/lib/posts";
import { absoluteUrl, site } from "@/lib/site";
import { buildMetadata, canonicalFor } from "@/lib/seo";
import { getMegaMenuItem } from "@/lib/cms/data";
import { getSiteInfo } from "@/lib/cms/site-info";
import { JsonLd } from "./json-ld";
import { Breadcrumbs, banners } from "./page-hero";
import { PostCard, fmtDate, readingTime } from "./post-card";
import { ShareButtons } from "./share-buttons";
import { CallbackCard } from "./section-sidebar";
import { CtaBand } from "./cta-band";

export function postMetadata(post: Post): Metadata {
  return buildMetadata({
    title: post.seo_title || `${post.title} - ${site.name}`,
    absoluteTitle: true,
    description: post.seo_description || post.excerpt,
    route: `/${post.slug}/`,
    canonical: post.canonical_url,
    image: post.featured_image,
    type: "article",
    robots: post.noindex ? "noindex" : null,
    publishedTime: post.published_at ? new Date(post.published_at).toISOString() : null,
    modifiedTime: new Date(post.updated_at).toISOString(),
  });
}

export async function PostView({ post }: { post: Post }) {
  const route = `/${post.slug}/`;
  const [related, adj, info, mega] = await Promise.all([relatedPosts(post, 3), adjacentPosts(post), getSiteInfo(), getMegaMenuItem()]);
  const businesses = mega?.children ?? [];
  const words = post.content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  const url = canonicalFor(route, post.canonical_url);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.seo_description || post.excerpt || undefined,
          image: post.featured_image ? absoluteUrl(post.featured_image) : undefined,
          datePublished: post.published_at ? new Date(post.published_at).toISOString() : undefined,
          dateModified: new Date(post.updated_at).toISOString(),
          author: { "@type": "Organization", name: info.name, url: absoluteUrl("/") },
          publisher: { "@id": `${absoluteUrl("/")}#organization` },
          mainEntityOfPage: url,
          wordCount: words,
        }}
      />
      {/* The featured image is the banner (the live site's default header photo when a post has none). */}
      <section className="relative isolate overflow-hidden bg-[#1c1c1c] pb-16 pt-32 text-white lg:pb-24 lg:pt-44">
        <Image
          src={post.featured_image || banners.field}
          alt={post.featured_image ? post.featured_alt || post.title : ""}
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover"
        />
        <div className={post.featured_image ? "absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/60 to-black/45" : "absolute inset-0 -z-10 bg-black/25"} aria-hidden />
        <div className="container-site relative max-w-4xl">
          <Breadcrumbs items={[{ label: "Blog", href: "/blog/" }, { label: post.title.length > 48 ? post.title.slice(0, 46) + "…" : post.title, href: route }]} />
          {post.category && (
            <Link href={`/blog/?category=${encodeURIComponent(post.category)}`} className="mt-8 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white/80 hover:bg-white/20">
              {post.category}
            </Link>
          )}
          <h1 className="mt-4 text-balance text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">{post.title}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/70">
            <span className="inline-flex items-center gap-2">
              <UserRound className="size-4" aria-hidden /> {post.author_name || info.name}
            </span>
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="size-4" aria-hidden />
              <time dateTime={post.published_at ? new Date(post.published_at).toISOString() : undefined}>{fmtDate(post.published_at)}</time>
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock className="size-4" aria-hidden /> {readingTime(words)}
            </span>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-maroon" aria-hidden />
      </section>

      <div className="container-site grid gap-12 py-12 lg:grid-cols-12 lg:py-16">
        <article className="min-w-0 lg:col-span-8">
          {/* Content is sanitised when saved in the CMS (and when imported). */}
          <div className="prose-mh text-[1.05rem]" dangerouslySetInnerHTML={{ __html: post.content }} />

          {post.tags && (
            <div className="mt-10 flex flex-wrap items-center gap-2">
              <Tag className="size-4 text-neutral-400" aria-hidden />
              {post.tags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                <span key={t} className="rounded-full bg-mist px-3 py-1 text-xs font-medium text-ink">{t}</span>
              ))}
            </div>
          )}
          <div className="mt-10 flex flex-col gap-4 border-y border-border py-6 sm:flex-row sm:items-center sm:justify-between">
            <ShareButtons url={url} title={post.title} />
            <Link href="/blog/" className="inline-flex items-center gap-2 text-sm font-semibold text-maroon hover:underline">
              <ArrowLeft className="size-4" /> All articles
            </Link>
          </div>
          {(adj.prev || adj.next) && (
            <nav aria-label="More articles" className="mt-8 grid gap-4 sm:grid-cols-2">
              {adj.prev ? (
                <Link href={`/${adj.prev.slug}/`} className="group rounded-xl border border-border p-5 transition hover:border-maroon/40 hover:shadow-md">
                  <span className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-muted-foreground"><ArrowLeft className="size-3.5" /> Previous</span>
                  <span className="mt-2 line-clamp-2 block font-semibold text-ink group-hover:text-maroon">{adj.prev.title}</span>
                </Link>
              ) : <span />}
              {adj.next && (
                <Link href={`/${adj.next.slug}/`} className="group rounded-xl border border-border p-5 text-right transition hover:border-maroon/40 hover:shadow-md">
                  <span className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">Next <ArrowRight className="size-3.5" /></span>
                  <span className="mt-2 line-clamp-2 block font-semibold text-ink group-hover:text-maroon">{adj.next.title}</span>
                </Link>
              )}
            </nav>
          )}
        </article>

        <aside className="space-y-6 lg:col-span-4">
          <div className="space-y-6 lg:sticky lg:top-28">
            {businesses.length > 0 && (
            <nav aria-label={mega!.label} className="rounded-2xl border border-border bg-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">{mega!.label}</h2>
              <ul className="mt-4 space-y-1">
                {businesses.map((b) => (
                  <li key={b.id}>
                    <Link href={b.href} className="group flex items-center justify-between rounded-lg px-2 py-2 text-sm text-neutral-700 hover:bg-mist hover:text-maroon">
                      {b.label}
                      <ArrowRight className="size-4 text-neutral-300 group-hover:text-maroon" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            )}
            <CallbackCard info={info} />
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related" className="bg-mist py-16">
          <div className="container-site">
            <div className="flex items-end justify-between gap-4">
              <h2 id="related" className="text-2xl font-bold text-ink sm:text-3xl">Related articles</h2>
              <Link href="/blog/" className="hidden text-sm font-semibold text-maroon hover:underline sm:inline">View all</Link>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => <PostCard key={p.id} post={p} />)}
            </div>
          </div>
        </section>
      )}
      <CtaBand info={info} />
    </>
  );
}
