"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, Eye, EyeOff, GripVertical, Loader2, Pencil, Plus, Save, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { saveMenuAction } from "@/app/admin/cms-actions";
import type { FormState } from "@/app/admin/actions";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { MAX_DEPTH, depthOf, dropProblem, moveNode, pathTo, type DropPos } from "@/lib/cms/menu-tree";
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

// Tree helpers: every edit is addressed by the path of indexes to the item.
type Path = number[];
const getList = (tree: MenuNode[], parent: Path): MenuNode[] => parent.reduce((list, i) => list[i].children, tree);
function edit(tree: MenuNode[], parent: Path, fn: (list: MenuNode[]) => MenuNode[]): MenuNode[] {
  if (!parent.length) return fn(tree);
  const [i, ...rest] = parent;
  return tree.map((n, j) => (j === i ? { ...n, children: edit(n.children, rest, fn) } : n));
}

type Drop = { target: string; pos: DropPos; problem: string | null };
type Drag = { key: string; label: string; x: number; y: number; drop: Drop | null };
const parentKeys = (list: MenuNode[]): string[] => list.flatMap((n) => (n.children.length ? [n._key, ...parentKeys(n.children)] : []));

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

  // Items whose sub-items are folded away (only in this editor; the website isn't affected).
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const unfold = (key: string) => setFolded((f) => (f.has(key) ? new Set([...f].filter((k) => k !== key)) : f));
  const toggleFold = (key: string) => setFolded((f) => (f.has(key) ? new Set([...f].filter((k) => k !== key)) : new Set([...f, key])));

  // ── Drag and drop ──
  const listRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [moved, setMoved] = useState<string | null>(null); // briefly highlighted after a drop
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDrag.current?.(), []);

  const startDrag = (e: React.PointerEvent, node: MenuNode) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const tree = items; // can't change while dragging
    const from = { x: e.clientX, y: e.clientY };
    let at = from;
    let active = false;
    let frame = 0;
    let drop: Drop | null = null;
    let hover = { key: "", since: 0 };

    const findDrop = (): Drop | null => {
      const box = listRef.current?.getBoundingClientRect();
      if (!box || at.x < box.left - 60 || at.x > box.right + 60) return null; // outside the menu: cancel
      const rows = [...listRef.current!.querySelectorAll<HTMLElement>("[data-menu-row]")];
      const gap = (r: DOMRect) => (at.y < r.top ? r.top - at.y : at.y > r.bottom ? at.y - r.bottom : 0);
      let best: { row: HTMLElement; rect: DOMRect } | null = null;
      for (const row of rows) {
        const rect = row.getBoundingClientRect();
        if (!best || gap(rect) < gap(best.rect)) best = { row, rect };
      }
      if (!best || gap(best.rect) > 80) return null;
      let target = best.row.dataset.menuRow!;
      const part = (at.y - best.rect.top) / best.rect.height;
      let pos: DropPos = part < 0.3 ? "before" : part > 0.7 ? "after" : "last";
      if (pos === "after") {
        if (best.row.dataset.unfolded) pos = "first"; // just under an open parent = its first sub-item
        else {
          // After the last sub-item, moving the mouse left steps out to the parent's level.
          const path = pathTo(tree, target);
          let left = best.rect.left;
          while (path.length > 1 && path.at(-2)!.children.at(-1)!._key === path.at(-1)!._key && at.x < left) {
            path.pop();
            target = path.at(-1)!._key;
            left = rows.find((r) => r.dataset.menuRow === target)?.getBoundingClientRect().left ?? 0;
          }
        }
      }
      return { target, pos, problem: dropProblem(tree, node._key, target, pos) };
    };
    const tick = () => {
      // Scroll when held near the top or bottom of the window.
      const edge = 90;
      const by = at.y < edge ? at.y - edge : at.y > window.innerHeight - edge ? at.y - (window.innerHeight - edge) : 0;
      if (by) window.scrollBy(0, by / 5);
      drop = findDrop();
      // Holding over a folded item opens it.
      const over = drop?.pos === "last" ? drop.target : "";
      if (over !== hover.key) hover = { key: over, since: Date.now() };
      else if (over && Date.now() - hover.since > 700) unfold(over);
      setDrag({ key: node._key, label: node.label, x: at.x, y: at.y, drop });
      frame = requestAnimationFrame(tick);
    };
    const onMove = (ev: PointerEvent) => {
      at = { x: ev.clientX, y: ev.clientY };
      if (active || Math.hypot(at.x - from.x, at.y - from.y) < 5) return;
      active = true;
      setOpen(null);
      document.body.style.cursor = "grabbing";
      frame = requestAnimationFrame(tick);
    };
    const end = () => {
      cancelAnimationFrame(frame);
      document.body.style.cursor = "";
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("keydown", onKey);
      stopDrag.current = null;
      setDrag(null);
    };
    const onUp = (ev: PointerEvent) => {
      at = { x: ev.clientX, y: ev.clientY };
      drop = active ? findDrop() : null;
      end();
      if (!drop || drop.target === node._key) return;
      if (drop.problem) return void toast.error(drop.problem);
      setItems(moveNode(tree, node._key, drop.target, drop.pos));
      if (drop.pos === "last" || drop.pos === "first") unfold(drop.target);
      setMoved(node._key);
      setTimeout(() => setMoved((k) => (k === node._key ? null : k)), 1600);
    };
    const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && end();
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", end);
    window.addEventListener("keydown", onKey);
    stopDrag.current = end;
  };
  const labelOf = (key: string) => pathTo(items, key).at(-1)?.label || "(no label)";
  const dropText = (d: Drop | null, key: string) =>
    !d || d.target === key ? "Release to leave it where it is" : d.problem ? d.problem : d.pos === "before" ? `Above “${labelOf(d.target)}”` : d.pos === "after" ? `Below “${labelOf(d.target)}”` : `Inside “${labelOf(d.target)}”${d.pos === "first" ? " (first)" : ""}`;

  const strip = (list: MenuNode[]): unknown[] => list.map(({ children, ...n }) => ({ ...n, _key: undefined, children: strip(children) }));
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
    t = edit(t, [...parent, i - 1], (l) => [...l, { ...node, display: "dropdown" }]);
    unfold(list[i - 1]._key);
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
        const hasKids = n.children.length > 0;
        const isFolded = folded.has(n._key);
        const drop = drag && drag.key !== n._key && drag.drop?.target === n._key && !drag.drop.problem ? drag.drop.pos : null;
        const line = "pointer-events-none absolute inset-x-0 z-10 h-1 rounded-full bg-maroon";
        const page = n.pageId ? pageById.get(n.pageId) : null;
        const href = page ? page.route : n.url;
        const set = (p: Partial<MenuNode>) => change(edit(items, parent, (l) => l.map((x, j) => (j === i ? { ...x, ...p } : x))));
        const btn = "grid size-7 place-items-center rounded-md text-neutral-500 hover:bg-muted hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
        return (
          <li key={n._key} className={cn("relative", drag?.key === n._key && "opacity-40")}>
            {drop === "before" && <span className={cn(line, "-top-1.5")} aria-hidden />}
            {drop === "after" && <span className={cn(line, "-bottom-1.5")} aria-hidden />}
            <div
              data-menu-row={n._key}
              data-unfolded={hasKids && !isFolded ? "true" : undefined}
              className={cn(
                "relative rounded-xl border bg-white shadow-sm transition-colors",
                isOpen ? "border-maroon/40" : "border-border",
                !n.active && "opacity-60",
                (drop === "last" || drop === "first") && "border-maroon bg-maroon/5 ring-2 ring-maroon/40",
                moved === n._key && "border-emerald-500 bg-emerald-50",
              )}
            >
              {drop === "first" && <span className={cn(line, "-bottom-1.5 left-6")} aria-hidden />}
              <div className="flex flex-wrap items-center gap-2 px-2 py-2.5">
                <span onPointerDown={(e) => startDrag(e, n)} data-menu-grip={n.label} title="Drag to move" aria-hidden className="grid h-7 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-md text-neutral-400 hover:bg-muted hover:text-ink active:cursor-grabbing">
                  <GripVertical className="size-4" />
                </span>
                {hasKids ? (
                  <button type="button" onClick={() => toggleFold(n._key)} className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-ink" aria-expanded={!isFolded} aria-label={`${isFolded ? "Show" : "Hide"} the sub-items of ${n.label}`} title={isFolded ? "Show sub-items" : "Hide sub-items"}>
                    <ChevronDown className={cn("size-4 transition", isFolded && "-rotate-90")} />
                  </button>
                ) : (
                  <span className="size-6 shrink-0" aria-hidden />
                )}
                <button type="button" onClick={() => setOpen(isOpen ? null : n._key)} className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-expanded={isOpen} title="Edit this item">
                  <span className="truncate text-sm font-semibold text-ink">{n.label || "(no label)"}</span>
                  <span className="min-w-0 shrink-[50] truncate font-mono text-xs text-muted-foreground">{href || "no link"}</span>
                  {page && page.status !== "published" && <span className="shrink-0 rounded bg-amber-50 px-1.5 text-[10px] font-semibold uppercase text-amber-700">Draft page — hidden</span>}
                  {n.display === "mega" && <span className="shrink-0 rounded bg-mist px-1.5 text-[10px] font-semibold uppercase text-ink">Wide menu</span>}
                  {!n.active && <span className="shrink-0 rounded bg-muted px-1.5 text-[10px] font-semibold uppercase text-muted-foreground">Hidden</span>}
                  {hasKids && <span className="shrink-0 rounded-full bg-muted px-2 text-[11px] font-medium text-muted-foreground" title={`${n.children.length} sub-item${n.children.length === 1 ? "" : "s"}`}>{n.children.length}</span>}
                </button>
                <span className="flex shrink-0 items-center gap-0.5">
                  <button type="button" className={cn(btn, isOpen && "bg-muted text-ink")} onClick={() => setOpen(isOpen ? null : n._key)} title="Edit" aria-label={`Edit ${n.label}`}><Pencil className="size-3.5" /></button>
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
                        unfold(n._key);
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
            {hasKids && !isFolded && renderList(n.children, path)}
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
        {parentKeys(items).length > 0 && (
          <div className="flex gap-4 text-xs font-medium">
            <button type="button" onClick={() => setFolded(new Set(parentKeys(items)))} className="text-maroon hover:underline">Collapse all</button>
            <button type="button" onClick={() => setFolded(new Set())} className="text-maroon hover:underline">Expand all</button>
          </div>
        )}
        {items.length ? <div ref={listRef} className={cn(drag && "select-none")}>{renderList(items, [])}</div> : <p className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-muted-foreground">This menu is empty. Add pages from the panel.</p>}
        <p className="text-xs text-muted-foreground">
          Drag <GripVertical className="inline size-3" /> with the mouse to move an item and everything under it: drop it on a line to place it there, or onto an item to make it a sub-item. To step out of a sub-menu, drop below its last item with the mouse further left. Press Esc to cancel. Or use <ArrowUp className="inline size-3" /> <ArrowDown className="inline size-3" /> to reorder, <ArrowRight className="inline size-3" /> to make an item a sub-item of the one above (a dropdown), and <ArrowLeft className="inline size-3" /> to move it back out. Up to {MAX_DEPTH} levels.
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
          {dirty && !pending && (
            <button
              type="button"
              onClick={() => {
                if (!confirm("Undo every change since the last save?")) return;
                const last = JSON.parse(saved) as { name: string; items: MenuNode[] };
                setName(last.name);
                setItems(last.items);
                setOpen(null);
              }}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-medium hover:bg-muted"
            >
              <Undo2 className="size-4" /> Undo changes
            </button>
          )}
        </div>
      </aside>
      {drag && (
        <div className="pointer-events-none fixed z-[80] max-w-xs rounded-lg bg-ink px-3 py-2 text-white shadow-xl" style={{ left: drag.x + 14, top: drag.y + 12 }} role="status">
          <p className="truncate text-sm font-semibold">{drag.label || "(no label)"}</p>
          <p className={cn("text-xs", drag.drop?.problem ? "text-red-300" : "text-white/75")}>{dropText(drag.drop, drag.key)}</p>
        </div>
      )}
    </form>
  );
}
