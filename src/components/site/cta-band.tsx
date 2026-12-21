import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { telHref, type SiteInfo } from "@/lib/cms/site-info";

/** The red call-to-action band. Text defaults to Site Info; a “Call to action” section can override it. */
export function CtaBand({ info, heading, text, buttonText, buttonHref }: { info: SiteInfo; heading?: string; text?: string; buttonText?: string; buttonHref?: string }) {
  const phone = info.phones[0];
  return (
    <section className="container-site py-16 lg:py-20">
      <div className="relative overflow-hidden rounded-3xl bg-maroon px-6 py-12 text-white sm:px-12 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:px-16">
        <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative max-w-2xl">
          <h2 className="text-2xl font-bold leading-tight sm:text-3xl">{heading || info.ctaHeading}</h2>
          {(text || info.ctaText) && <p className="mt-3 text-white/80">{text || info.ctaText}</p>}
        </div>
        <div className="relative mt-8 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:shrink-0">
          <Link href={buttonHref || info.ctaButtonHref || "/contact-us/"} className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-maroon transition hover:bg-mist">
            {buttonText || info.ctaButtonText} <ArrowRight className="size-4" />
          </Link>
          {phone && (
            <a href={telHref(phone.label)} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-6 py-3.5 text-sm font-semibold transition hover:bg-white/10">
              <Phone className="size-4" /> {phone.label}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
