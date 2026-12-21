import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { RenderBlock } from "@/lib/content-types";
import { sanitizeRichText } from "@/lib/sanitize";
import { cn } from "@/lib/utils";
import { Counter } from "./counter";
import { Faq } from "./faq";
import { GalleryGrid } from "./gallery-grid";
import { ImageSlider } from "./image-slider";
import { IndustryGrid } from "./industries";

function youtubeId(url: string) {
  return url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1] ?? null;
}

export function Blocks({ blocks, title }: { blocks: RenderBlock[]; title: string }) {
  return (
    <div className="space-y-7">
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} title={title} />
      ))}
    </div>
  );
}

function BlockView({ block: b, title }: { block: RenderBlock; title: string }) {
  switch (b.type) {
    case "heading": {
      const Tag = (`h${Math.min(Math.max(b.level || 2, 2), 4)}`) as "h2" | "h3" | "h4";
      const cls = Tag === "h2" ? "text-2xl sm:text-[1.75rem] font-bold text-ink leading-snug pt-4" : Tag === "h3" ? "text-xl font-semibold text-ink pt-2" : "text-lg font-semibold text-ink";
      const inner = b.href ? <Link href={b.href} className="hover:text-maroon">{b.text}</Link> : b.text;
      return <Tag className={cls}>{inner}</Tag>;
    }
    case "eyebrow":
      return <p className="eyebrow">{b.text}</p>;
    case "html":
      return <div className="prose-mh" dangerouslySetInnerHTML={{ __html: sanitizeRichText(b.html) }} />;
    case "image":
      return (
        <figure className="overflow-hidden rounded-2xl bg-muted shadow-lg shadow-navy/5">
          <Image src={b.src} alt={b.alt || title} width={1200} height={750} sizes="(min-width:1024px) 60vw, 100vw" className="h-auto w-full" />
          {b.caption && <figcaption className="px-4 py-2 text-sm text-muted-foreground">{b.caption}</figcaption>}
        </figure>
      );
    case "images":
      return (
        <div className={cn("grid gap-4", b.images.length === 2 ? "sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>
          {b.images.map((im) => (
            <div key={im.src} className="overflow-hidden rounded-2xl bg-muted">
              <Image src={im.src} alt={im.alt || title} width={700} height={500} sizes="(min-width:768px) 33vw, 50vw" className="aspect-[4/3] h-full w-full object-cover" />
            </div>
          ))}
        </div>
      );
    case "checklist":
      return (
        <ul className="grid gap-3 sm:grid-cols-2">
          {b.items.map((t) => {
            const [head, ...rest] = t.split(/:\s+/);
            return (
              <li key={t} className="flex gap-3 rounded-xl border border-border bg-mist/60 p-4 text-[15px] text-neutral-700">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-maroon" aria-hidden />
                <span>{rest.length ? (<><strong className="font-semibold text-ink">{head}:</strong> {rest.join(": ")}</>) : t}</span>
              </li>
            );
          })}
        </ul>
      );
    case "list":
      return (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {b.items.map((it) => (
            <li key={it.text} className="flex gap-3 text-[15px] text-neutral-700">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-maroon" aria-hidden />
              {it.href ? <Link href={it.href} className="hover:text-maroon hover:underline">{it.text}</Link> : <span>{it.text}</span>}
            </li>
          ))}
        </ul>
      );
    case "features":
      return <FeatureGrid items={b.items} />;
    case "stats":
      return (
        <div className="grid grid-cols-2 gap-4 rounded-2xl bg-navy p-6 text-white sm:grid-cols-4">
          {b.items.map((s) => (
            <div key={s.title} className="text-center">
              <Counter value={Number(s.value) || 0} suffix={s.suffix} className="block text-3xl font-bold text-white sm:text-4xl" />
              <span className="mt-1 block text-xs uppercase tracking-wider text-white/70">{s.title}</span>
            </div>
          ))}
        </div>
      );
    case "button":
      return (
        <div>
          <Link href={b.href} className="inline-flex items-center gap-2 rounded-full bg-maroon px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-maroon/25 transition hover:bg-navy">
            {b.text.replace(/\s+/g, " ")} <ArrowRight className="size-4" />
          </Link>
        </div>
      );
    case "faq":
      return <Faq items={b.items} />;
    case "gallery":
      return b.variant === "filter" ? <GalleryGrid images={b.images} categories={b.categories} title={title} /> : b.images.length === 1 ? (
        <figure className="overflow-hidden rounded-2xl bg-muted shadow-lg shadow-navy/5">
          <Image src={b.images[0].src} alt={b.images[0].alt || title} width={1200} height={750} sizes="(min-width:1024px) 60vw, 100vw" className="h-auto w-full" />
        </figure>
      ) : (
        <ImageSlider images={b.images} alt={title} />
      );
    case "slides":
      return (
        <div className="grid gap-5 sm:grid-cols-2">
          {b.slides.map((s) => (
            <Link key={s.title} href={s.href || "/our-projects/"} className="group flex flex-col rounded-2xl border border-border bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-maroon/40 hover:shadow-xl hover:shadow-navy/10">
              <h3 className="text-lg font-semibold text-ink group-hover:text-maroon">{s.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-600">{s.text}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-maroon">
                Read More <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      );
    case "industries":
      return <IndustryGrid items={b.items} />;
    case "video": {
      const id = youtubeId(b.url);
      if (!id) return null;
      return (
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-navy">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
            title={`${title} video`}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 size-full"
          />
        </div>
      );
    }
    case "testimonial":
      return (
        <blockquote className="rounded-2xl border-l-4 border-maroon bg-mist p-6 italic text-neutral-700">
          “{b.text}”<footer className="mt-3 text-sm font-semibold not-italic text-ink">— {b.name}</footer>
        </blockquote>
      );
    default:
      return null;
  }
}

export function FeatureGrid({ items, className }: { items: { title: string; text: string; subtitle?: string; image?: string; href?: string; variant?: string }[]; className?: string }) {
  return (
    <div className={cn("grid gap-5 sm:grid-cols-2", items.length >= 3 && "lg:grid-cols-3", className)}>
      {items.map((f, i) => {
        const body = (
          <>
            {f.image ? (
              <div className="relative -mx-6 -mt-6 mb-5 aspect-[4/3] overflow-hidden rounded-t-2xl bg-muted">
                <Image src={f.image} alt={f.title.replace(/:$/, "")} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition duration-500 group-hover:scale-105" />
              </div>
            ) : (
              <span className="mb-4 grid size-11 place-items-center rounded-xl bg-maroon/10 font-bold text-maroon">{String(i + 1).padStart(2, "0")}</span>
            )}
            <h3 className="text-lg font-semibold leading-snug text-ink group-hover:text-maroon">{f.title.replace(/:$/, "")}</h3>
            {f.subtitle && <p className="mt-1 text-sm font-medium text-maroon">{f.subtitle}</p>}
            {f.text && <p className="mt-2 text-sm leading-relaxed text-neutral-600">{f.text}</p>}
            {f.href && (
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-maroon">
                Read More <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </span>
            )}
          </>
        );
        const cls = "group flex flex-col rounded-2xl border border-border bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-maroon/30 hover:shadow-xl hover:shadow-navy/10";
        return f.href ? (
          <Link key={f.title + i} href={f.href} className={cls}>
            {body}
          </Link>
        ) : (
          <div key={f.title + i} className={cls}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
