import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { JsonLd } from "./json-ld";
import { breadcrumbJsonLd } from "@/lib/seo";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href: string };

/** Banner photos from the live site's page headers. They are already darkened, so they take a light overlay. */
export const banners = {
  team: "/wp-content/uploads/2023/10/banner01-1.jpg",
  field: "/wp-content/uploads/2023/07/banner03-1.jpg",
} as const;
const presetBanners: string[] = Object.values(banners);

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  const all = [{ label: "Home", href: "/" }, ...items];
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(all.map((c) => ({ name: c.label, href: c.href })))} />
      <nav aria-label="Breadcrumb" className={className}>
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-white/70 sm:text-sm">
          {all.map((c, i) => (
            <li key={c.href + i} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight className="size-3.5 opacity-60" aria-hidden />}
              {i === all.length - 1 ? (
                <span aria-current="page" className="font-medium text-white">
                  {c.label}
                </span>
              ) : (
                <Link href={c.href} className="inline-flex items-center gap-1 transition hover:text-white">
                  {i === 0 && <Home className="size-3.5" aria-hidden />}
                  {c.label}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}

export function PageHero({
  title,
  eyebrow,
  intro,
  image,
  crumbs,
  children,
  size = "md",
  align = "left",
}: {
  title: string;
  eyebrow?: string;
  intro?: string;
  image?: string;
  crumbs: Crumb[];
  children?: React.ReactNode;
  size?: "md" | "lg";
  align?: "left" | "center";
}) {
  if (align === "center") {
    // Centred banner (as on the live About Us page): larger, lighter overlay, breadcrumbs under the heading.
    return (
      <section className="relative isolate overflow-hidden bg-[#2b1d1d] pb-20 pt-40 text-center text-white lg:pb-24 lg:pt-52">
        <Image src={image || banners.field} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-black/20" aria-hidden />
        <div className="container-site">
          {eyebrow && eyebrow !== title && <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-white/85">{eyebrow}</p>}
          <h1 className="text-balance text-4xl font-bold sm:text-5xl">{title}</h1>
          {intro && <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">{intro}</p>}
          <Breadcrumbs items={crumbs} className="mt-4 flex justify-center [&_ol]:justify-center" />
          {children}
        </div>
      </section>
    );
  }
  // Every page gets a photo banner; pages without their own image use the live site's default header photo.
  const src = image || banners.field;
  const preset = presetBanners.includes(src);
  return (
    <section className={cn("relative isolate overflow-hidden text-white", "bg-[#1c1c1c]", size === "lg" ? "pb-20 pt-36 lg:pb-28 lg:pt-48" : "pb-14 pt-32 lg:pb-20 lg:pt-44")}>
      <Image src={src} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
      <div className={cn("absolute inset-0 -z-10", preset ? "bg-black/25" : "bg-black/60")} aria-hidden />
      <div className="container-site">
        <Breadcrumbs items={crumbs} />
        {eyebrow && eyebrow !== title && <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-white/80">{eyebrow}</p>}
        <h1 className={cn("max-w-4xl text-balance font-bold leading-[1.12]", eyebrow && eyebrow !== title ? "mt-3" : "mt-6", size === "lg" ? "text-4xl sm:text-5xl lg:text-6xl" : "text-3xl sm:text-4xl lg:text-5xl")}>{title}</h1>
        {intro && <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">{intro}</p>}
        {children}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-maroon" aria-hidden />
    </section>
  );
}
