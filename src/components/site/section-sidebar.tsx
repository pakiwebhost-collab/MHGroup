import Link from "next/link";
import { ArrowRight, Clock, Mail, Phone } from "lucide-react";
import type { MenuItem } from "@/lib/cms/data";
import { telHref, type SiteInfo } from "@/lib/cms/site-info";
import { cn } from "@/lib/utils";

export function SectionSidebar({ group, current, info }: { group?: { title: string; href: string; items: MenuItem[] } | null; current: string; info: SiteInfo }) {
  return (
    <aside className="space-y-6 lg:sticky lg:top-28">
      {group && group.items.length > 0 && (
        <nav aria-label={group.title} className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
          <Link href={group.href} className="block bg-ink px-5 py-4 text-sm font-semibold uppercase tracking-wider text-white hover:bg-navy">
            {group.title}
          </Link>
          <ul className="divide-y divide-border">
            {group.items.map((item) => {
              const active = item.href === current;
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn("group flex items-center justify-between gap-3 px-5 py-3 text-sm transition", active ? "bg-mist font-semibold text-maroon" : "text-neutral-700 hover:bg-mist hover:text-maroon")}
                  >
                    {item.label}
                    <ArrowRight className={cn("size-4 shrink-0 transition", active ? "text-maroon" : "text-neutral-300 group-hover:translate-x-0.5 group-hover:text-maroon")} aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      <CallbackCard info={info} />
    </aside>
  );
}

export function CallbackCard({ info }: { info: SiteInfo }) {
  const phone = info.phones[0];
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy to-ink p-6 text-white">
      <h2 className="relative text-lg font-semibold">{info.callbackHeading}</h2>
      {info.callbackText && <p className="relative mt-2 text-sm text-white/75">{info.callbackText}</p>}
      <ul className="relative mt-5 space-y-3 text-sm">
        {phone && (
          <li>
            <a href={telHref(phone.label)} className="flex items-center gap-3 hover:text-white">
              <span className="grid size-9 place-items-center rounded-full bg-white/10"><Phone className="size-4" aria-hidden /></span>
              {phone.label}
            </a>
          </li>
        )}
        <li>
          <a href={`mailto:${info.email}`} className="flex items-center gap-3 hover:text-white">
            <span className="grid size-9 place-items-center rounded-full bg-white/10"><Mail className="size-4" aria-hidden /></span>
            {info.email}
          </a>
        </li>
        {info.hours && (
          <li className="flex items-center gap-3 text-white/70">
            <span className="grid size-9 place-items-center rounded-full bg-white/10"><Clock className="size-4" aria-hidden /></span>
            {info.hours}
          </li>
        )}
      </ul>
      <Link href="/contact-us/#contact-form" className="relative mt-6 flex items-center justify-center gap-2 rounded-full bg-maroon px-5 py-3 text-sm font-semibold transition hover:bg-[#b51e31]">
        Contact Us <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}
