"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, Eye, EyeOff, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { saveMenuAction } from "@/app/admin/cms-actions";
import type { FormState } from "@/app/admin/actions";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ImageField, newKey } from "./fields-form";

export type MenuNode = {
  _key: string;
  label: string;
  pageId: number | null;
  url: string;
  description: string;
  image: string;
  display: "dropdown" | "mega";
  newTab: boolean;
  active: boolean;
  children: MenuNode[];
};

type PageOpt = { id: number; title: string; route: string; status: string };

const MAX_DEPTH = 4;

// Tree helpers: every edit is addressed by the path of indexes to the item.
type Path = number[];
const getList = (tree: MenuNode[], parent: Path): MenuNode[] => parent.reduce((list, i) => list[i].children, tree);
function edit(tree: MenuNode[], parent: Path, fn: (list: MenuNode[]) => MenuNode[]): MenuNode[] {
  if (!parent.length) return fn(tree);
  const [i, ...rest] = parent;
  return tree.map((n, j) => (j === i ? { ...n, children: edit(n.children, rest, fn) } : n));
}
const depthOf = (n: MenuNode): number => 1 + Math.max(0, ...n.children.map(depthOf));

export function MenuEditor({ menuId, initialName, initialItems, pages, isMain }: { menuId: number; initialName: string; initialItems: MenuNode[]; pages: PageOpt[]; isMain: boolean }) {
  const [name, setName] = useState(initialName);
  const [items, setItems] = useState<MenuNode[]>(initialItems);
  const [open, setOpen] = useState<string | null>(null);
  const snapshot = JSON.stringify({ name, items });
  const [saved, setSaved] = useState(snapshot);
  const dirty = snapshot !== saved;
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const res = await saveMenuAction(prev, fd);
    if (res?.ok) setSaved(String(fd.get("snapshot") || ""));
    return res;
  }, null);
  const pageById = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages]);

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message, { duration: 8000 });
  }, [state]);
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => dirty && e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const change = (t: MenuNode[]) => setItems(t);

  const strip = (list: MenuNode[]): unknown[] => list.map(({ _key, children, ...rest }) => ({ ...rest, children: strip(children) }));
  const json = JSON.stringify({ menuId, name, items: strip(items) });

  // Add from a page or a custom link
  const [addPage, setAddPage] = useState("");
  const [addLabel, setAddLabel] = useState("");
  const [addUrl, setAddUrl] = useState("");
  const blank = (p: Partial<MenuNode>): MenuNode => ({ _key: newKey(), label: "", pageId: null, url: "", description: "", image: "", display: "dropdown", newTab: false, active: true, children: [], ...p });

  const move = (parent: Path, i: number, to: number) =>
    change(
      edit(items, parent, (l) => {
        const a = [...l];
        const [x] = a.splice(i, 1);
        a.splice(to, 0, x);
        return a;
      }),
    );
  const indent = (parent: Path, i: number) => {
    // Becomes the last sub-item of the item above it.
    const list = getList(items, parent);
    const node = list[i];
    if (parent.length + 1 + depthOf(node) > MAX_DEPTH) return toast.error(`Menus can be at most ${MAX_DEPTH} levels deep.`);
    let t = edit(items, parent, (l) => l.filter((_, j) => j !== i));
    t = edit(t, [...parent, i - 1], (l) => [...l, node]);
    change(t);
  };
  const outdent = (parent: Path, i: number) => {
    // Moves out to sit right after its parent.
    const node = getList(items, parent)[i];
    const grand = parent.slice(0, -1);
    const pIndex = parent[parent.length - 1];
    let t = edit(items, parent, (l) => l.filter((_, j) => j !== i));
    t = edit(t, grand, (l) => [...l.slice(0, pIndex + 1), { ...node, display: "dropdown" }, ...l.slice(pIndex + 1)]);
    change(t);
  };

  const renderList = (list: MenuNode[], parent: Path) => (
    <ul className={cn("space-y-2", parent.length > 0 && "mt-2 border-l-2 border-dashed border-border pl-4 sm:pl-6")}>
      {list.map((n, i) => {
        const path = [...parent, i];
        const isOpen = open === n._key;
        const page = n.pageId ? pageById.get(n.pageId) : null;
        const href = page ? page.route : n.url;
        const set = (p: Partial<MenuNode>) => change(edit(items, parent, (l) => l.map((x, j) => (j === i ? { ...x, ...p } : x))));
        const btn = "grid size-7 place-items-center rounded-md text-neutral-500 hover:bg-muted hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
        return (
          <li key={n._key}>
            <div className={cn("rounded-xl border bg-white shadow-sm", isOpen ? "border-maroon/40" : "border-border", !n.active && "opacity-60")}>
              <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                <button type="button" onClick={() => setOpen(isOpen ? null : n._key)} className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-expanded={isOpen}>
                  <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition", !isOpen && "-rotate-90")} />
                  <span className="truncate text-sm font-semibold text-ink">{n.label || "(no label)"}</span>
                  <span className="truncate font-mono text-xs text-muted-foreground">{href || "no link"}</span>
                  {page && page.status !== "published" && <span className="shrink-0 rounded bg-amber-50 px-1.5 text-[10px] font-semibold uppercase text-amber-700">Draft page — hidden</span>}
                  {n.display === "mega" && <span className="shrink-0 rounded bg-mist px-1.5 text-[10px] font-semibold uppercase text-ink">Wide menu</span>}
                  {!n.active && <span className="shrink-0 rounded bg-muted px-1.5 text-[10px] font-semibold uppercase text-muted-foreground">Hidden</span>}
                  {n.children.length > 0 && <span className="shrink-0 text-xs text-muted-foreground">{n.children.length} sub-item{n.children.length === 1 ? "" : "s"}</span>}
                </button>
                <span className="flex shrink-0 items-center gap-0.5">
                  <button type="button" className={btn} disabled={i === 0} onClick={() => move(parent, i, i - 1)} title="Move up" aria-label={`Move ${n.label} up`}><ArrowUp className="size-3.5" /></button>
                  <button type="button" className={btn} disabled={i === list.length - 1} onClick={() => move(parent, i, i + 1)} title="Move down" aria-label={`Move ${n.label} down`}><ArrowDown className="size-3.5" /></button>
                  <button type="button" className={btn} disabled={parent.length === 0} onClick={() => outdent(parent, i)} title="Move out a level" aria-label={`Move ${n.label} out a level`}><ArrowLeft className="size-3.5" /></button>
                  <button type="button" className={btn} disabled={i === 0} onClick={() => indent(parent, i)} title="Make it a sub-item of the item above" aria-label={`Make ${n.label} a sub-item`}><ArrowRight className="size-3.5" /></button>
                  <button type="button" className={btn} onClick={() => set({ active: !n.active })} title={n.active ? "Hide from the menu" : "Show in the menu"} aria-label={n.active ? `Hide ${n.label}` : `Show ${n.label}`}>{n.active ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}</button>
                  <button
                    type="button"
                    className={cn(btn, "hover:bg-red-50 hover:text-red-600")}
                    onClick={() => confirm(n.children.length ? `Remove “${n.label}” and its ${n.children.length} sub-items from the menu?` : `Remove “${n.label}” from the menu?`) && change(edit(items, parent, (l) => l.filter((_, j) => j !== i)))}
                    title="Remove"
                    aria-label={`Remove ${n.label}`}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </span>
              </div>
              {isOpen && (
                <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-2">
                  <label className="space-y-1.5">
                    <span className="text-[13px] font-medium text-ink">Label *</span>
                    <Input value={n.label} onChange={(e) => set({ label: e.target.value })} className="h-10 bg-white" />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[13px] font-medium text-ink">Links to</span>
                    <select value={n.pageId ? String(n.pageId) : "custom"} onChange={(e) => (e.target.value === "custom" ? set({ pageId: null, url: n.url || href || "" }) : set({ pageId: Number(e.target.value), url: "" }))} className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm">
                      <option value="custom">Custom link…</option>
                      {pages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.route}){p.status !== "published" ? " — draft" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!n.pageId && (
                    <label className="space-y-1.5 sm:col-span-2">
                      <span className="text-[13px] font-medium text-ink">Custom link</span>
                      <Input value={n.url} onChange={(e) => set({ url: e.target.value })} placeholder="/contact-us/?subject=Careers  or  https://…" spellCheck={false} className="h-10 bg-white font-mono text-xs" />
                    </label>
                  )}
                  <label className="space-y-1.5 sm:col-span-2">
                    <span className="text-[13px] font-medium text-ink">Short description (optional)</span>
                    <Input value={n.description} onChange={(e) => set({ description: e.target.value })} maxLength={255} placeholder="Shown under the item in the wide menu" className="h-10 bg-white" />
                  </label>
                  <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-sm">
                    <Switch checked={n.newTab} onCheckedChange={(c) => set({ newTab: c })} /> Open in a new tab
                  </label>
                  {isMain && parent.length === 0 && (
                    <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-sm">
                      <Switch checked={n.display === "mega"} onCheckedChange={(c) => set({ display: c ? "mega" : "dropdown" })} /> Wide menu (like “Our Businesses”)
                    </label>
                  )}
                  {isMain && parent.length === 1 && (
                    <div className="sm:col-span-2">
                      <ImageField label="Image (shown on the Our Businesses page)" value={n.image} onChange={(v) => set({ image: v })} />
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      disabled={parent.length + 1 >= MAX_DEPTH}
                      onClick={() => {
                        const child = blank({ label: "New item", url: "/" });
                        change(edit(items, parent, (l) => l.map((x, j) => (j === i ? { ...x, children: [...x.children, child] } : x))));
                        setOpen(child._key);
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-dashed border-border px-3 text-xs font-medium hover:border-maroon hover:text-maroon disabled:opacity-40"
                    >
                      <Plus className="size-3.5" /> Add a sub-item
                    </button>
                  </div>
                </div>
              )}
            </div>
            {n.children.length > 0 && renderList(n.children, path)}
          </li>
        );
      })}
    </ul>
  );

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <input type="hidden" name="data" value={json} />
      <input type="hidden" name="snapshot" value={snapshot} />
      <div className="min-w-0 space-y-4">
        <label className="block max-w-md space-y-1.5">
          <span className="text-sm font-medium text-ink">Menu name</span>
          <Input value={name} onChange={(e) => setName(e.target.value)} className="h-10 bg-white" />
          {!isMain && <span className="block text-xs text-muted-foreground">Shown as the column heading in the footer.</span>}
        </label>
        {items.length ? renderList(items, []) : <p className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-muted-foreground">This menu is empty. Add pages from the panel.</p>}
        <p className="text-xs text-muted-foreground">
          Use <ArrowUp className="inline size-3" /> <ArrowDown className="inline size-3" /> to reorder, <ArrowRight className="inline size-3" /> to make an item a sub-item of the one above (a dropdown), and <ArrowLeft className="inline size-3" /> to move it back out. Up to {MAX_DEPTH} levels.
        </p>
      </div>

      <aside className="space-y-6">
        <div className="space-y-3 rounded-2xl border border-border bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-ink">Add to the menu</h2>
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-ink">A page</span>
            <select value={addPage} onChange={(e) => setAddPage(e.target.value)} className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm">
              <option value="">Choose a page…</option>
              {pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                  {p.status !== "published" ? " (draft)" : ""}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={!addPage}
            onClick={() => {
              const p = pageById.get(Number(addPage))!;
              const n = blank({ label: p.title, pageId: p.id });
              change([...items, n]);
              setAddPage("");
              toast.success(`“${p.title}” added at the end. Move it into place, then save.`);
            }}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-medium hover:border-maroon hover:text-maroon disabled:opacity-50"
          >
            <Plus className="size-4" /> Add page
          </button>
          <div className="border-t border-border pt-3" />
          <span className="text-[13px] font-medium text-ink">A custom link</span>
          <Input value={addLabel} onChange={(e) => setAddLabel(e.target.value)} placeholder="Label" className="h-9 bg-white" />
          <Input value={addUrl} onChange={(e) => setAddUrl(e.target.value)} placeholder="/page/ or https://…" spellCheck={false} className="h-9 bg-white font-mono text-xs" />
          <button
            type="button"
            disabled={!addLabel.trim() || !addUrl.trim()}
            onClick={() => {
              change([...items, blank({ label: addLabel.trim(), url: addUrl.trim() })]);
              setAddLabel("");
              setAddUrl("");
            }}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-medium hover:border-maroon hover:text-maroon disabled:opacity-50"
          >
            <Plus className="size-4" /> Add link
          </button>
        </div>
        <div className="relative z-10 space-y-2 rounded-2xl border border-border bg-white p-5 shadow-sm lg:sticky lg:top-6">
          <button type="submit" disabled={pending} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue text-sm font-semibold text-white hover:bg-navy disabled:opacity-70">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save menu
          </button>
          <p className="text-center text-xs text-muted-foreground">{dirty ? <span className="text-amber-700">You have unsaved changes.</span> : "Changes go live when you save."}</p>
        </div>
      </aside>
    </form>
  );
}
