"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Building2, ExternalLink, FileText, Files, Inbox, KeyRound, LayoutDashboard, ListTree, LogOut, Menu, SearchCheck, Users, UserCog, X } from "lucide-react";
import { logoutAction } from "@/app/admin/actions";
import type { SessionUser } from "@/lib/auth";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

export function AdminShell({ user, unread, children }: { user: SessionUser; unread: number; children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const [open, setOpen] = useState(false);
  const nav = [
    { href: "/admin/", label: "Dashboard", Icon: LayoutDashboard, exact: true },
    { href: "/admin/pages/", label: "Pages", Icon: Files },
    { href: "/admin/menus/", label: "Menus", Icon: ListTree },
    { href: "/admin/posts/", label: "Blog Posts", Icon: FileText },
    { href: "/admin/team/", label: "Team", Icon: Users },
    { href: "/admin/messages/", label: "Enquiries", Icon: Inbox, badge: unread },
    ...(user.role === "admin"
      ? [
          { href: "/admin/site-info/", label: "Site Info", Icon: Building2 },
          { href: "/admin/seo/", label: "SEO Settings", Icon: SearchCheck },
          { href: "/admin/users/", label: "Users", Icon: UserCog },
        ]
      : []),
    { href: "/admin/account/", label: "My Account", Icon: KeyRound },
  ];
  const active = (h: string, exact?: boolean) => (exact ? pathname === h || pathname === h.slice(0, -1) : pathname.startsWith(h));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Link href="/admin/" className="flex items-center gap-2">
          <Image src={site.logo} alt="MHGroup" width={768} height={101} className="h-5 w-auto" />
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/70">CMS</span>
        </Link>
        <button type="button" className="text-white/70 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
          <X className="size-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Admin">
        {nav.map(({ href, label, Icon, exact, badge }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition", active(href, exact) ? "bg-blue text-white shadow-lg shadow-blue/30" : "text-white/70 hover:bg-white/5 hover:text-white")}
          >
            <Icon className="size-4.5" aria-hidden />
            <span className="flex-1">{label}</span>
            {!!badge && <span className="rounded-full bg-maroon px-2 py-0.5 text-[11px] font-semibold text-white">{badge}</span>}
          </Link>
        ))}
      </nav>
      <div className="space-y-1 border-t border-white/10 p-3">
        <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/5 hover:text-white">
          <ExternalLink className="size-4" /> View website
        </a>
        <form action={logoutAction}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/5 hover:text-white">
            <LogOut className="size-4" /> Sign out
          </button>
        </form>
        <div className="mt-2 rounded-xl bg-white/5 px-3 py-3">
          <p className="truncate text-sm font-medium text-white">{user.name}</p>
          <p className="truncate text-xs text-white/50">
            {user.email} · {user.role}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-muted/60">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-navy lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-navy">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-white/90 px-4 backdrop-blur lg:hidden">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="grid size-10 place-items-center rounded-lg hover:bg-muted">
            <Menu className="size-5" />
          </button>
          <span className="font-semibold text-ink">MH Group CMS</span>
        </header>
        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
