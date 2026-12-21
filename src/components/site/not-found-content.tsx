import Image from "next/image";
import Link from "next/link";
import { banners } from "./page-hero";
import { ArrowRight, Home, Search } from "lucide-react";

const popular = [
  { label: "Calibration Services", href: "/calibration/" },
  { label: "Inspection Services", href: "/inspection-services/" },
  { label: "MH Logistics", href: "/mh-logistics/" },
  { label: "Transportation", href: "/transportation/" },
  { label: "Blog", href: "/blog/" },
  { label: "Contact Us", href: "/contact-us/" },
];

export function NotFoundContent() {
  return (
    <>
        <section className="relative isolate overflow-hidden bg-[#1c1c1c] pb-24 pt-40 text-white">
          <Image src={banners.field} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-black/40" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 h-1 bg-maroon" aria-hidden />
          <div className="container-site relative max-w-3xl text-center">
            <p className="text-7xl font-extrabold text-white/70 sm:text-8xl">404</p>
            <h1 className="mt-4 text-3xl font-bold sm:text-4xl">We couldn’t find that page</h1>
            <p className="mt-4 text-white/70">The page may have moved, or the link may be out of date. Try searching, or head to one of our popular pages.</p>
            <form action="/search/" method="get" role="search" className="mx-auto mt-8 flex max-w-lg items-center gap-2 rounded-full bg-white p-1.5">
              <Search className="ml-3 size-5 text-neutral-400" aria-hidden />
              <label htmlFor="nf-q" className="sr-only">Search</label>
              <input id="nf-q" name="q" placeholder="Search the website…" className="h-11 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none" />
              <button className="h-11 rounded-full bg-maroon px-6 text-sm font-semibold">Search</button>
            </form>
          </div>
        </section>
        <section className="container-site max-w-3xl py-14">
          <div className="grid gap-3 sm:grid-cols-2">
            {popular.map((p) => (
              <Link key={p.href} href={p.href} className="group flex items-center justify-between rounded-xl border border-border px-5 py-4 font-medium text-ink transition hover:border-maroon hover:text-maroon">
                {p.label} <ArrowRight className="size-4 opacity-40 group-hover:opacity-100" />
              </Link>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link href="/" className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-maroon">
              <Home className="size-4" /> Back to home
            </Link>
          </div>
        </section>
    </>
  );
}
