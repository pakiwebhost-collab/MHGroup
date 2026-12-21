import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { getMenu, getMenuNames } from "@/lib/cms/data";
import { telHref, type SiteInfo } from "@/lib/cms/site-info";
import { FacebookIcon, LinkedinIcon } from "./social-icons";

// Footer columns are the menus “footer_businesses” and “footer_links” (CMS → Menus); details come from Site Info.
export async function SiteFooter({ info }: { info: SiteInfo }) {
  const year = new Date().getFullYear();
  const [businessLinks, usefulLinks, names] = await Promise.all([getMenu("footer_businesses"), getMenu("footer_links"), getMenuNames()]);
  return (
    <footer className="relative isolate overflow-hidden bg-[#141414] text-white/75">
      {/* Same dark port photo as the original site's footer */}
      <Image src="/wp-content/uploads/2023/07/footer0very0final.png" alt="" fill sizes="100vw" className="-z-20 object-cover" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-black/70" aria-hidden />
      <div className="container-site relative grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <Link href="/" aria-label={`${info.name} — Home`}>
            <Image src={info.logo} alt={info.name} width={768} height={101} className="h-8 w-auto" />
          </Link>
          {info.footerText && <p className="mt-6 max-w-sm text-sm leading-relaxed">{info.footerText}</p>}
          <div className="mt-6 flex gap-3">
            {info.facebook && (
              <a href={info.facebook} target="_blank" rel="noopener noreferrer" aria-label={`${info.legalName} on Facebook`} className="grid size-10 place-items-center rounded-full bg-white/10 transition hover:bg-maroon">
                <FacebookIcon className="size-4" />
              </a>
            )}
            {info.linkedin && (
              <a href={info.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${info.legalName} on LinkedIn`} className="grid size-10 place-items-center rounded-full bg-white/10 transition hover:bg-maroon">
                <LinkedinIcon className="size-4" />
              </a>
            )}
          </div>
        </div>

        {businessLinks.length > 0 && <FooterList title={names.footer_businesses || "Our Businesses"} links={businessLinks} className="lg:col-span-2" />}
        {usefulLinks.length > 0 && <FooterList title={names.footer_links || "Useful Links"} links={usefulLinks} className="lg:col-span-2" />}

        <div className="lg:col-span-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-white">Get In Touch</h2>
          <ul className="mt-5 space-y-4 text-sm">
            {info.offices.map((o) => (
              <li key={o.name} className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-maroon" aria-hidden />
                <a href={o.mapUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  <span className="block text-xs uppercase tracking-wider text-white/50">{o.name}</span>
                  {o.address}
                </a>
              </li>
            ))}
            <li className="flex gap-3">
              <Phone className="mt-0.5 size-4 shrink-0 text-maroon" aria-hidden />
              <span className="flex flex-col">
                {info.phones.map((p) => (
                  <a key={p.label} href={telHref(p.label)} className="hover:text-white">
                    {p.label}
                  </a>
                ))}
              </span>
            </li>
            <li className="flex gap-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-maroon" aria-hidden />
              <a href={`mailto:${info.email}`} className="hover:text-white">
                {info.email}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/15">
        <div className="container-site flex flex-col items-center justify-between gap-3 py-6 text-xs text-white/55 sm:flex-row">
          <p>{info.copyright.replace("{year}", String(year))}</p>
          <p className="flex gap-5">
            <Link href="/sitemap.xml" className="hover:text-white" prefetch={false}>
              Sitemap
            </Link>
            <Link href="/contact-us/" className="hover:text-white">
              Contact
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterList({ title, links, className }: { title: string; links: { id: number; label: string; href: string; newTab: boolean }[]; className?: string }) {
  return (
    <div className={className}>
      <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-white">{title}</h2>
      <ul className="mt-5 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.id}>
            <Link href={l.href} {...(l.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="group inline-flex items-center gap-2 transition hover:text-white">
              <span className="h-px w-2.5 bg-maroon transition-all group-hover:w-4" aria-hidden />
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
