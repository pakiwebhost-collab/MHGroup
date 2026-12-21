"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Mail, Menu, Phone, Search, X } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { MenuItem as NavItem } from "@/lib/cms/data";
import type { SiteInfo } from "@/lib/cms/site-info";
import { cn } from "@/lib/utils";
import { FacebookIcon, LinkedinIcon } from "./social-icons";

function isActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/") return pathname === "/";
  if (pathname === item.href) return true;
  return item.children?.some((c) => isActive(pathname, c)) ?? false;
}

const tel = (label: string) => `tel:${label.replace(/[^\d+]/g, "")}`;
const linkProps = (item: NavItem) => (item.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {});

export function SiteHeader({ menu, info }: { menu: NavItem[]; info: SiteInfo }) {
  const pathname = usePathname() || "/";
  const overlay = pathname === "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const solid = !overlay || scrolled;

  // Desktop dropdowns open on hover/focus. After a link inside one is clicked, keep that menu
  // closed until the pointer leaves it, so it doesn't stay open over the new page.
  const [closedMenu, setClosedMenu] = useState<string | null>(null);
  const closeMenu = (label: string) => {
    setClosedMenu(label);
    (document.activeElement as HTMLElement | null)?.blur();
  };

  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-all duration-300", solid ? "bg-navy shadow-md shadow-black/20" : "bg-transparent")}>
      {/* Utility bar */}
      <div className={cn("hidden border-b border-white/10 text-white/80 transition-all duration-300 lg:block", scrolled ? "h-0 overflow-hidden opacity-0" : "h-10 opacity-100")}>
        <div className="container-site flex h-10 items-center justify-between text-xs">
          <div className="flex items-center gap-6">
            {info.phones[0] && (
              <a href={tel(info.phones[0].label)} className="flex items-center gap-2 hover:text-white">
                <Phone className="size-3.5" aria-hidden /> {info.phones[0].label}
              </a>
            )}
            <a href={`mailto:${info.email}`} className="flex items-center gap-2 hover:text-white">
              <Mail className="size-3.5" aria-hidden /> {info.email}
            </a>
            <span className="text-white/60">{info.hours}</span>
          </div>
          <div className="flex items-center gap-4">
            {info.facebook && (
              <a href={info.facebook} target="_blank" rel="noopener noreferrer" aria-label={`${info.legalName} on Facebook`} className="hover:text-white">
                <FacebookIcon className="size-3.5" />
              </a>
            )}
            {info.linkedin && (
              <a href={info.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${info.legalName} on LinkedIn`} className="hover:text-white">
                <LinkedinIcon className="size-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="container-site flex h-16 items-center justify-between gap-6 lg:h-20">
        <Link href="/" className="shrink-0" aria-label={`${info.name} — Home`}>
          <Image src={info.logo} alt={info.name} width={768} height={101} priority className="h-6 w-auto sm:h-7 lg:h-8" />
        </Link>

        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-1">
            {menu.map((item) => (
              <li
                key={item.id}
                className={cn("group", !(item.display === "mega" && item.children) && "relative", closedMenu === item.label && "menu-closed")}
                onMouseLeave={() => closedMenu === item.label && setClosedMenu(null)}
                onClickCapture={(e) => {
                  if ((e.target as HTMLElement).closest("a")) closeMenu(item.label);
                }}
              >
                <Link
                  href={item.href}
                  {...linkProps(item)}
                  className={cn(
                    "relative flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white",
                    isActive(pathname, item) && "text-white after:absolute after:inset-x-4 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-maroon",
                  )}
                  aria-haspopup={item.children ? "true" : undefined}
                >
                  {item.label}
                  {item.children && <ChevronDown className="size-3.5 opacity-70 transition group-hover:rotate-180 group-[.menu-closed]:rotate-0!" aria-hidden />}
                </Link>
                {item.children && item.display === "mega" ? <MegaMenu items={item.children} /> : item.children ? <Dropdown items={item.children} /> : null}
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/search/" aria-label="Search the website" className="grid size-10 place-items-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white">
            <Search className="size-5" />
          </Link>
          <Link href="/contact-us/" className="hidden rounded-full bg-maroon px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-maroon/30 transition hover:bg-maroon-dark sm:inline-flex">
            Get a Quote
          </Link>
          {/* keyed by path so the menu closes after navigating */}
          <MobileNav key={pathname} menu={menu} info={info} />
        </div>
      </div>
    </header>
  );
}

function Dropdown({ items }: { items: NavItem[] }) {
  return (
    <div className="invisible absolute left-0 top-full z-50 pt-3 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 group-[.menu-closed]:invisible! group-[.menu-closed]:opacity-0!">
      <ul className="min-w-64 rounded-2xl border border-white/10 bg-white p-2 shadow-2xl shadow-navy/25">
        {items.map((c) => (
          <li key={c.id}>
            <Link href={c.href} {...linkProps(c)} className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm text-ink transition hover:bg-mist hover:text-maroon">
              {c.label}
              {c.children && <ChevronRight className="size-3.5 opacity-40" aria-hidden />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MegaMenu({ items }: { items: NavItem[] }) {
  const [eng, ...others] = items;
  if (!eng) return null;
  return (
    <div className="invisible absolute inset-x-0 top-full z-50 pt-1 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 group-[.menu-closed]:invisible! group-[.menu-closed]:opacity-0!">
      <div className="container-site">
        <div className="grid grid-cols-12 gap-6 rounded-3xl border border-white/10 bg-white p-6 shadow-2xl shadow-navy/30">
          <div className="col-span-5 rounded-2xl bg-mist p-5">
            <Link href={eng.href} className="text-base font-semibold text-ink hover:text-maroon">
              {eng.label}
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">{eng.description}</p>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1">
              {(eng.children ?? []).map((c) => (
                <div key={c.id} className="py-1">
                  <Link href={c.href} className="text-sm font-medium text-ink hover:text-maroon">
                    {c.label}
                  </Link>
                  {/* Short sub-lists (e.g. the Elevator page under Maintenance) are listed; long ones show a count. */}
                  {c.children && c.children.length <= 3 ? (
                    <ul className="mt-0.5 space-y-0.5">
                      {c.children.map((g) => (
                        <li key={g.id}>
                          <Link href={g.href} className="text-[11px] text-muted-foreground hover:text-maroon">
                            {g.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    c.children && <p className="text-[11px] text-muted-foreground">{c.children.length} specialised services</p>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-7 grid grid-cols-2 gap-x-6 gap-y-5">
            {others.map((b) => (
              <div key={b.id}>
                <Link href={b.href} className="text-sm font-semibold text-ink hover:text-maroon">
                  {b.label}
                </Link>
                <p className="text-[11px] text-muted-foreground">{b.description}</p>
                <ul className="mt-2 space-y-1">
                  {(b.children ?? []).slice(0, 4).map((c) => (
                    <li key={c.id}>
                      <Link href={c.href} className="text-[13px] text-neutral-600 hover:text-maroon">
                        {c.label}
                      </Link>
                    </li>
                  ))}
                  {(b.children?.length ?? 0) > 4 && (
                    <li>
                      <Link href={b.href} className="text-[13px] font-medium text-maroon hover:underline">
                        View all {b.children!.length} →
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileNav({ menu, info }: { menu: NavItem[]; info: SiteInfo }) {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" className="grid size-10 place-items-center rounded-full text-white transition hover:bg-white/10 xl:hidden" aria-label="Open menu">
          <Menu className="size-6" />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full max-w-sm overflow-y-auto border-l-0 bg-navy p-0 text-white [&>button]:hidden">
        <SheetHeader className="flex flex-row items-center justify-between border-b border-white/10 p-5">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <Image src={info.logo} alt={info.name} width={768} height={101} className="h-6 w-auto" />
          <SheetClose className="grid size-9 place-items-center rounded-full bg-white/10" aria-label="Close menu">
            <X className="size-5" />
          </SheetClose>
        </SheetHeader>
        <nav
          aria-label="Mobile"
          className="p-3"
          onClickCapture={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOpen(false);
          }}
        >
          <MobileTree items={menu} pathname={pathname} />
        </nav>
        <div className="mx-5 mb-8 mt-4 space-y-3 rounded-2xl bg-white/5 p-5 text-sm">
          {info.phones[0] && (
            <a href={tel(info.phones[0].label)} className="flex items-center gap-3">
              <Phone className="size-4 text-white/70" /> {info.phones[0].label}
            </a>
          )}
          <a href={`mailto:${info.email}`} className="flex items-center gap-3">
            <Mail className="size-4 text-white/70" /> {info.email}
          </a>
          <Link href="/contact-us/" onClick={() => setOpen(false)} className="mt-2 flex justify-center rounded-full bg-maroon px-5 py-3 font-semibold">
            Get a Quote
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MobileTree({ items, pathname, depth = 0 }: { items: NavItem[]; pathname: string; depth?: number }) {
  return (
    <ul className={cn(depth > 0 && "ml-3 border-l border-white/10 pl-2")}>
      {items.map((item) => (
        <MobileItem key={item.id} item={item} pathname={pathname} depth={depth} />
      ))}
    </ul>
  );
}

function MobileItem({ item, pathname, depth }: { item: NavItem; pathname: string; depth: number }) {
  const active = isActive(pathname, item);
  const [open, setOpen] = useState(active && depth < 2);
  return (
    <li>
      <div className="flex items-center">
        <Link
          href={item.href}
          className={cn("flex-1 rounded-lg px-3 py-2.5 transition hover:bg-white/5", depth === 0 ? "text-[15px] font-medium" : "text-sm text-white/80", pathname === item.href && "text-white underline decoration-maroon decoration-2 underline-offset-8")}
        >
          {item.label}
        </Link>
        {item.children && (
          <button type="button" onClick={() => setOpen((o) => !o)} className="grid size-9 place-items-center rounded-lg hover:bg-white/5" aria-label={`${open ? "Collapse" : "Expand"} ${item.label}`} aria-expanded={open}>
            <ChevronDown className={cn("size-4 transition", open && "rotate-180")} />
          </button>
        )}
      </div>
      {item.children && open && <MobileTree items={item.children} pathname={pathname} depth={depth + 1} />}
    </li>
  );
}
