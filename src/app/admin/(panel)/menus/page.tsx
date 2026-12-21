import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { routeOf } from "@/lib/cms/data";
import { PageHeader } from "@/components/admin/page-header";
import { MenuEditor, type MenuNode } from "@/components/admin/cms/menu-editor";
import { cn } from "@/lib/utils";

export const metadata = { title: "Menus" };

const WHERE: Record<string, string> = {
  main: "The navigation at the top of every page (and the mobile menu). Items with sub-items open as dropdowns; the wide menu shows businesses in columns.",
  footer_businesses: "The first column of links in the footer.",
  footer_links: "The second column of links in the footer.",
};

type ItemRow = { id: number; parent_id: number | null; label: string; page_id: number | null; url: string | null; description: string | null; image: string | null; display: "dropdown" | "mega"; new_tab: number; is_active: number };

export default async function MenusPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const menus = await query<{ id: number; menu_key: string; name: string; n: number }>("SELECT m.id, m.menu_key, m.name, (SELECT COUNT(*) FROM menu_items i WHERE i.menu_id = m.id) AS n FROM menus m ORDER BY m.id");
  const current = menus.find((m) => m.menu_key === sp.m) ?? menus[0];
  if (!current) return <PageHeader title="Menus" description="No menus yet. Run npm run db:seed to create them." />;

  const [rows, pages] = await Promise.all([
    query<ItemRow>("SELECT id, parent_id, label, page_id, url, description, image, display, new_tab, is_active FROM menu_items WHERE menu_id = ? ORDER BY sort_order, id", [current.id]),
    query<{ id: number; title: string; slug: string; status: string }>("SELECT id, title, slug, status FROM pages ORDER BY title"),
  ]);
  const build = (parent: number | null): MenuNode[] =>
    rows
      .filter((r) => r.parent_id === parent)
      .map((r) => ({
        _key: `i${r.id}`,
        label: r.label,
        pageId: r.page_id,
        url: r.url || "",
        description: r.description || "",
        image: r.image || "",
        display: r.display,
        newTab: !!r.new_tab,
        active: !!r.is_active,
        children: build(r.id),
      }));

  return (
    <>
      <PageHeader title="Menus" description="Choose what appears in the website’s navigation and footer, in what order, and what opens as a dropdown." />
      <nav aria-label="Menus" className="mb-6 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-sm ring-1 ring-border">
        {menus.map((m) => (
          <Link key={m.id} href={`/admin/menus/?m=${m.menu_key}`} aria-current={m.id === current.id ? "page" : undefined} className={cn("shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium", m.id === current.id ? "bg-ink text-white" : "text-neutral-600 hover:bg-muted")}>
            {m.menu_key === "main" ? "Main menu" : `Footer: ${m.name}`} <span className="opacity-60">({m.n})</span>
          </Link>
        ))}
      </nav>
      <p className="mb-6 text-sm text-muted-foreground">{WHERE[current.menu_key] ?? ""}</p>
      <MenuEditor
        key={current.id}
        menuId={current.id}
        initialName={current.name}
        initialItems={build(null)}
        pages={pages.map((p) => ({ id: p.id, title: p.title, route: routeOf(p.slug), status: p.status }))}
        isMain={current.menu_key === "main"}
      />
    </>
  );
}
