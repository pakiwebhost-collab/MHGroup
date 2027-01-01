"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { MenuItem } from "@/lib/cms/data";
import { megaLayout, type MegaBlock, type MegaBusiness } from "@/lib/mega-layout";
import { cn } from "@/lib/utils";

const newTab = (i: MenuItem) => (i.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {});

/** The wide menu: every business, sub-section and service in one view. */
export function MegaMenu({ items, pathname }: { items: MenuItem[]; pathname: string }) {
  const { columns, areas } = megaLayout(items);
  if (!items.length) return null;
  return (
    // The ::before strip bridges the gap under the menu bar, so the menu stays open on the way down to it.
    <div className="invisible absolute inset-x-0 top-full z-50 pt-1 opacity-0 transition-all duration-200 before:absolute before:inset-x-0 before:-top-5 before:h-5 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 group-[.menu-closed]:invisible! group-[.menu-closed]:opacity-0!">
      <div className="container-site">
        <div className="max-h-[calc(100dvh-8.5rem)] overflow-y-auto overscroll-contain rounded-2xl border border-border border-t-[3px] border-t-maroon bg-white px-6 py-5 shadow-2xl shadow-black/30">
          <div className="grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {areas.map((a, i) => (
              <div key={a.businesses[0].item.id} className={cn("space-y-5", i > 0 && "border-l border-border pl-5", i < areas.length - 1 && "pr-5")} style={{ gridColumn: `span ${a.span}` }}>
                {a.businesses.map((b) => (
                  <Business key={b.item.id} b={b} pathname={pathname} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Business({ b, pathname }: { b: MegaBusiness<MenuItem>; pathname: string }) {
  const { item, columns } = b;
  const sectioned = columns.some((c) => c.some((x) => x.title));
  return (
    <section aria-label={item.label}>
      <Link href={item.href} {...newTab(item)} aria-current={pathname === item.href ? "page" : undefined} className="group/biz block border-b border-border pb-2">
        <span className="flex items-center gap-1.5 text-[15px] font-bold text-ink transition-colors group-hover/biz:text-maroon">
          {item.label} <ArrowRight className="size-3.5 shrink-0 text-maroon" aria-hidden />
        </span>
        {item.description && (
          <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
            {item.description}
          </span>
        )}
      </Link>
      <div className="mt-2.5 grid gap-x-5" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
        {columns.map((col, i) => (
          <div key={i} className="space-y-2.5">
            {col.map((block) => (
              <Block key={(block.title ?? block.links[0]).id} block={block} strong={sectioned && !block.title && block.links.length <= 3} pathname={pathname} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

const titleCls = "block py-0.5 text-[13px] font-semibold leading-snug transition-colors hover:text-maroon";

/** `strong`: a few plain links among titled sub-sections (e.g. Training Services) look like titles too. */
function Block({ block, strong, pathname }: { block: MegaBlock<MenuItem>; strong: boolean; pathname: string }) {
  const here = (i: MenuItem) => pathname === i.href;
  return (
    <div>
      {block.title && (
        <Link href={block.title.href} {...newTab(block.title)} aria-current={here(block.title) ? "page" : undefined} className={cn(titleCls, here(block.title) ? "text-maroon" : "text-ink")}>
          {block.title.label}
        </Link>
      )}
      <ul className={cn(strong && "space-y-1.5")}>
        {block.links.map((l) => (
          <li key={l.id}>
            <Link
              href={l.href}
              {...newTab(l)}
              aria-current={here(l) ? "page" : undefined}
              className={strong ? cn(titleCls, here(l) ? "text-maroon" : "text-ink") : cn("block py-[3px] text-[12.5px] leading-snug transition-colors hover:text-maroon", here(l) ? "font-medium text-maroon" : "text-neutral-600")}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
