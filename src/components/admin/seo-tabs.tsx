"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Braces, Code2, Shuffle } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/seo/", label: "Tracking & Verification", Icon: BarChart3, exact: true },
  { href: "/admin/seo/redirects/", label: "Redirects", Icon: Shuffle },
  { href: "/admin/seo/schema/", label: "Schema Markup", Icon: Braces },
  { href: "/admin/seo/code/", label: "Header & Footer Code", Icon: Code2 },
];

export function SeoTabs() {
  const pathname = usePathname() || "";
  return (
    <nav aria-label="SEO Settings" className="mb-8 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-sm ring-1 ring-border">
      {TABS.map(({ href, label, Icon, exact }) => {
        const active = exact ? pathname === href || pathname === href.slice(0, -1) : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition", active ? "bg-ink text-white" : "text-neutral-600 hover:bg-muted hover:text-ink")}>
            <Icon className="size-4" aria-hidden /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
