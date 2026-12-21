import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import type { PostCard as PostCardT } from "@/lib/posts";
import { cn } from "@/lib/utils";

export const fmtDate = (d: Date | string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" }) : "";

export const readingTime = (words: number) => `${Math.max(1, Math.round(Number(words || 0) / 220))} min read`;

export function PostCard({ post, featured = false, className }: { post: PostCardT; featured?: boolean; className?: string }) {
  const href = `/${post.slug}/`;
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-navy/10", featured && "lg:flex-row", className)}>
      <div className={cn("relative aspect-[16/10] overflow-hidden bg-navy", featured && "lg:aspect-auto lg:w-3/5")}>
        {post.featured_image ? (
          <Image src={post.featured_image} alt={post.featured_alt || post.title} fill sizes={featured ? "(min-width:1024px) 60vw, 100vw" : "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"} className="object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <div className="bg-grid absolute inset-0" aria-hidden />
            {/* eslint-disable-next-line @next/next/no-img-element -- small decorative logo */}
            <img src="/wp-content/uploads/2023/07/mh-logo-768x101.webp" alt="" aria-hidden className="relative w-2/5 max-w-56 opacity-80" />
          </div>
        )}
        {post.category && <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-maroon shadow">{post.category}</span>}
      </div>
      <div className={cn("flex flex-1 flex-col p-6", featured && "lg:justify-center lg:p-10")}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden />
            <time dateTime={post.published_at ? new Date(post.published_at).toISOString() : undefined}>{fmtDate(post.published_at)}</time>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden /> {readingTime(post.words)}
          </span>
        </div>
        <h3 className={cn("mt-3 font-semibold leading-snug text-ink transition group-hover:text-maroon", featured ? "text-2xl lg:text-3xl" : "text-lg")}>
          <Link href={href} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        {post.excerpt && <p className={cn("mt-3 text-sm leading-relaxed text-neutral-600", featured ? "line-clamp-4" : "line-clamp-3")}>{post.excerpt}</p>}
        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-maroon">
          Read article <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
        </span>
      </div>
    </article>
  );
}
