"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Copy, ImagePlus, Images, Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { BLOCK_TYPES, ICON_NAMES, blockDef, type Field } from "@/lib/cms/fields";
import { ICONS } from "@/lib/cms/icons";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RichEditor, uploadImage } from "@/components/admin/rich-editor";
import { cn } from "@/lib/utils";

export type Obj = Record<string, unknown> & { _key?: string };

let keySeq = 0;
export const newKey = () => `k${Date.now().toString(36)}${(keySeq++).toString(36)}`;

/** Gives every object in nested lists a stable key for React (dropped by the server when saving). */
export function withKeys<T>(v: T): T {
  if (Array.isArray(v)) return v.map((x) => (x && typeof x === "object" ? { _key: newKey(), ...withKeys(x as object) } : x)) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withKeys(x)])) as T;
  return v;
}

const deepCopy = <T,>(v: T): T => withKeys(JSON.parse(JSON.stringify(v, (k, x) => (k === "_key" ? undefined : x))));

export const inputCls = "h-10 bg-white";
const label = "text-[13px] font-medium text-ink";

/** Renders the fields of one object (a section, a block, a list item). */
export function FieldsForm({ fields, value, onChange, single }: { fields: Field[]; value: Obj; onChange: (v: Obj) => void; single?: boolean }) {
  const set = (k: string, v: unknown) => onChange({ ...value, [k]: v });
  // Short fields side by side, long ones full width.
  const short = (f: Field) => ["text", "url", "number", "select", "icon"].includes(f.type);
  return (
    <div className={cn("grid gap-4", !single && "sm:grid-cols-2")}>
      {fields.map((f) => (
        <div key={f.key} className={cn("space-y-1.5", !single && !short(f) && "sm:col-span-2")}>
          <FieldInput f={f} v={value[f.key]} set={(v) => set(f.key, v)} />
        </div>
      ))}
    </div>
  );
}

function Help({ text }: { text?: string }) {
  return text ? <p className="text-xs text-muted-foreground">{text}</p> : null;
}

function FieldInput({ f, v, set }: { f: Field; v: unknown; set: (v: unknown) => void }) {
  const str = typeof v === "string" ? v : typeof v === "number" ? String(v) : "";
  switch (f.type) {
    case "text":
    case "url":
      return (
        <label className="block space-y-1.5">
          <span className={label}>{f.label}</span>
          <Input value={str} onChange={(e) => set(e.target.value)} placeholder={"placeholder" in f ? f.placeholder : undefined} list={f.type === "url" ? "cms-page-links" : undefined} spellCheck={f.type !== "url"} className={inputCls} />
          <Help text={f.help} />
        </label>
      );
    case "number":
      return (
        <label className="block space-y-1.5">
          <span className={label}>{f.label}</span>
          <Input type="number" value={str} onChange={(e) => set(e.target.value === "" ? "" : Number(e.target.value))} className={inputCls} />
          <Help text={f.help} />
        </label>
      );
    case "textarea":
      return (
        <label className="block space-y-1.5">
          <span className={label}>{f.label}</span>
          <Textarea value={str} onChange={(e) => set(e.target.value)} rows={3} placeholder={"placeholder" in f ? f.placeholder : undefined} className="bg-white" />
          <Help text={f.help} />
        </label>
      );
    case "richtext":
      return (
        <div className="space-y-1.5">
          <span className={label}>{f.label}</span>
          <RichEditor defaultValue={str} onChange={set} compact />
          <Help text={f.help} />
        </div>
      );
    case "select":
      return (
        <label className="block space-y-1.5">
          <span className={label}>{f.label}</span>
          <select value={str || f.options[0][0]} onChange={(e) => set(e.target.value)} className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm">
            {f.options.map(([o, l]) => (
              <option key={o} value={o}>
                {l}
              </option>
            ))}
          </select>
          <Help text={f.help} />
        </label>
      );
    case "icon":
      return <IconField label={f.label} value={str} onChange={set} />;
    case "boolean":
      return (
        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-white px-3 py-2.5 text-sm">
          <Switch checked={v === true} onCheckedChange={(c) => set(c)} />
          <span>{f.label}</span>
        </label>
      );
    case "strings":
      return (
        <label className="block space-y-1.5">
          <span className={label}>{f.label}</span>
          <Textarea value={Array.isArray(v) ? (v as string[]).join("\n") : str} onChange={(e) => set(e.target.value.split("\n"))} rows={Math.min(12, Math.max(4, Array.isArray(v) ? v.length + 1 : 4))} placeholder={"placeholder" in f ? f.placeholder : "One per line"} className="bg-white" />
          <Help text={f.help} />
        </label>
      );
    case "image":
      return <ImageField label={f.label} value={str} onChange={set} help={f.help} />;
    case "list":
      return <ListField f={f} items={Array.isArray(v) ? (v as Obj[]) : []} onChange={set} />;
    case "blocks":
      return <BlocksField items={Array.isArray(v) ? (v as Obj[]) : []} onChange={set} label={f.label} />;
  }
}

// ───────────────────────────── Icons ─────────────────────────────

function IconField({ label: l, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const Current = value ? ICONS[value] : null;
  return (
    <label className="block space-y-1.5">
      <span className={label}>{l}</span>
      <span className="flex items-center gap-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-md border border-input bg-white text-maroon">{Current ? <Current className="size-5" aria-hidden /> : <span className="text-xs text-muted-foreground">—</span>}</span>
        <select value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm">
          <option value="">No icon</option>
          {ICON_NAMES.map((n) => (
            <option key={n} value={n}>
              {n.replace(/-/g, " ")}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}

// ───────────────────────────── Images ─────────────────────────────

export function ImageField({ label: l, value, onChange, help }: { label: string; value: string; onChange: (v: string) => void; help?: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadImage(file));
      toast.success("Image uploaded.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };
  return (
    <div className="space-y-1.5">
      <span className={label}>{l}</span>
      <div className="flex gap-3">
        <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg border border-input bg-muted">
          {value ? <Image src={value} alt="" fill sizes="80px" className="object-cover" unoptimized={value.startsWith("/media/")} /> : <ImagePlus className="size-6 text-muted-foreground" aria-hidden />}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="/wp-content/uploads/… or upload" spellCheck={false} className={cn(inputCls, "font-mono text-xs")} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-medium hover:bg-muted disabled:opacity-60">
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />} Upload
            </button>
            <button type="button" onClick={() => setPicking(true)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-medium hover:bg-muted">
              <Images className="size-3.5" /> Choose from library
            </button>
            {value && (
              <button type="button" onClick={() => onChange("")} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground hover:text-red-600">
                <X className="size-3.5" /> Remove
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
        </div>
      </div>
      <Help text={help} />
      {picking && <MediaPicker onPick={(u) => (onChange(u), setPicking(false))} onClose={() => setPicking(false)} />}
    </div>
  );
}

let mediaCache: { url: string; name: string; uploaded: boolean }[] | null = null;

function MediaPicker({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
  const [items, setItems] = useState(mediaCache);
  const [q, setQ] = useState("");
  useEffect(() => {
    if (mediaCache) return;
    fetch("/api/admin/media", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((j) => setItems((mediaCache = j.images || [])))
      .catch(() => setItems([]));
  }, []);
  const shown = (items || []).filter((i) => !q || i.name.toLowerCase().includes(q.toLowerCase())).slice(0, 240);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-hidden sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Choose an image</DialogTitle>
        </DialogHeader>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by file name…" className={inputCls} autoFocus />
        <div className="-mx-1 grid max-h-[60vh] auto-rows-max grid-cols-3 gap-2 overflow-y-auto px-1 py-1 sm:grid-cols-5">
          {items === null && <p className="col-span-full py-10 text-center text-sm text-muted-foreground">Loading…</p>}
          {items !== null && !shown.length && <p className="col-span-full py-10 text-center text-sm text-muted-foreground">No images found.</p>}
          {shown.map((i) => (
            <button key={i.url} type="button" onClick={() => onPick(i.url)} title={i.name} className="group relative h-28 w-full overflow-hidden rounded-lg border border-border bg-muted hover:ring-2 hover:ring-maroon">
              <Image src={i.url} alt={i.name} fill sizes="160px" className="object-cover" unoptimized={i.url.startsWith("/media/")} />
              {i.uploaded && <span className="absolute left-1 top-1 rounded bg-white/90 px-1.5 text-[10px] font-semibold text-maroon">Uploaded</span>}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ───────────────────────────── Lists ─────────────────────────────

/** Move/duplicate/remove buttons shared by lists, blocks and sections. */
export function ItemTools({ i, count, onMove, onCopy, onRemove, what }: { i: number; count: number; onMove: (to: number) => void; onCopy: () => void; onRemove: () => void; what: string }) {
  const btn = "grid size-7 place-items-center rounded-md text-neutral-500 hover:bg-muted hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <span className="flex shrink-0 items-center gap-0.5">
      <button type="button" className={btn} disabled={i === 0} onClick={() => onMove(i - 1)} aria-label={`Move ${what} up`} title="Move up">
        <ArrowUp className="size-3.5" />
      </button>
      <button type="button" className={btn} disabled={i === count - 1} onClick={() => onMove(i + 1)} aria-label={`Move ${what} down`} title="Move down">
        <ArrowDown className="size-3.5" />
      </button>
      <button type="button" className={btn} onClick={onCopy} aria-label={`Duplicate ${what}`} title="Duplicate">
        <Copy className="size-3.5" />
      </button>
      <button type="button" className={cn(btn, "hover:bg-red-50 hover:text-red-600")} onClick={() => confirm(`Remove this ${what}?`) && onRemove()} aria-label={`Remove ${what}`} title="Remove">
        <Trash2 className="size-3.5" />
      </button>
    </span>
  );
}

export function moveItem<T>(arr: T[], from: number, to: number) {
  const a = [...arr];
  const [x] = a.splice(from, 1);
  a.splice(to, 0, x);
  return a;
}

function summary(o: Obj, key?: string) {
  const v = key ? o[key] : undefined;
  const s = typeof v === "string" ? v.replace(/<[^>]+>/g, " ").trim() : "";
  return s.length > 70 ? `${s.slice(0, 70)}…` : s;
}

function ListField({ f, items, onChange }: { f: Extract<Field, { type: "list" }>; items: Obj[]; onChange: (v: Obj[]) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const update = (i: number, v: Obj) => onChange(items.map((x, j) => (j === i ? v : x)));
  return (
    <div className="space-y-2">
      <span className={label}>
        {f.label} <span className="font-normal text-muted-foreground">({items.length})</span>
      </span>
      <Help text={f.help} />
      <div className="space-y-2">
        {items.map((it, i) => {
          const k = it._key || String(i);
          const isOpen = open === k;
          return (
            <div key={k} className="rounded-lg border border-border bg-muted/30">
              <div className="flex items-center gap-2 px-3 py-2">
                <button type="button" onClick={() => setOpen(isOpen ? null : k)} className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm" aria-expanded={isOpen}>
                  <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition", !isOpen && "-rotate-90")} />
                  <span className="shrink-0 font-medium capitalize text-ink">
                    {f.itemLabel} {i + 1}
                  </span>
                  <span className="truncate text-muted-foreground">{summary(it, f.titleKey)}</span>
                </button>
                <ItemTools i={i} count={items.length} what={f.itemLabel} onMove={(to) => onChange(moveItem(items, i, to))} onCopy={() => onChange([...items.slice(0, i + 1), deepCopy(it), ...items.slice(i + 1)])} onRemove={() => onChange(items.filter((_, j) => j !== i))} />
              </div>
              {isOpen && (
                <div className="border-t border-border bg-white p-3">
                  <FieldsForm fields={f.fields} value={it} onChange={(v) => update(i, v)} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => {
          const key = newKey();
          onChange([...items, { _key: key }]);
          setOpen(key);
        }}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-dashed border-border px-3 text-xs font-medium text-neutral-700 hover:border-maroon hover:text-maroon"
      >
        <Plus className="size-3.5" /> Add {f.itemLabel}
      </button>
    </div>
  );
}

// ───────────────────────────── Content blocks ─────────────────────────────

function blockSummary(b: Obj) {
  const first = ["text", "html", "alt", "url", "src"].map((k) => b[k]).find((x) => typeof x === "string" && x.trim()) as string | undefined;
  if (first) return summary({ x: first }, "x");
  const list = ["items", "images", "slides"].map((k) => b[k]).find(Array.isArray) as unknown[] | undefined;
  return list ? `${list.length} item${list.length === 1 ? "" : "s"}` : "";
}

function BlocksField({ items, onChange, label: l }: { items: Obj[]; onChange: (v: Obj[]) => void; label: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const insert = (at: number, type: string) => {
    const def = blockDef(type)!;
    const key = newKey();
    onChange([...items.slice(0, at), { _key: key, type, ...withKeys(def.defaults) }, ...items.slice(at)]);
    setOpen(key);
    setAdding(null);
  };
  const picker = (at: number) => (
    <div className="rounded-xl border border-maroon/30 bg-white p-3 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Add a block</span>
        <button type="button" onClick={() => setAdding(null)} className="text-muted-foreground hover:text-ink" aria-label="Cancel">
          <X className="size-4" />
        </button>
      </div>
      <div className="grid gap-1.5 sm:grid-cols-3">
        {BLOCK_TYPES.map((t) => (
          <button key={t.type} type="button" onClick={() => insert(at, t.type)} title={t.description} className="rounded-lg border border-border px-3 py-2 text-left text-sm hover:border-maroon hover:bg-mist">
            <span className="font-medium text-ink">{t.label}</span>
            <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">{t.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <div className="space-y-2">
      <span className={label}>
        {l} <span className="font-normal text-muted-foreground">({items.length} blocks)</span>
      </span>
      {items.map((b, i) => {
        const def = blockDef(String(b.type));
        const k = b._key || String(i);
        const isOpen = open === k;
        return (
          <div key={k}>
            <div className={cn("rounded-lg border bg-white", isOpen ? "border-maroon/40 shadow-sm" : "border-border")}>
              <div className="flex items-center gap-2 px-3 py-2">
                <button type="button" onClick={() => setOpen(isOpen ? null : k)} className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm" aria-expanded={isOpen}>
                  <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition", !isOpen && "-rotate-90")} />
                  <span className="shrink-0 rounded bg-mist px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink">{def?.label ?? String(b.type)}</span>
                  <span className="truncate text-muted-foreground">{blockSummary(b)}</span>
                </button>
                <ItemTools i={i} count={items.length} what="block" onMove={(to) => onChange(moveItem(items, i, to))} onCopy={() => onChange([...items.slice(0, i + 1), deepCopy(b), ...items.slice(i + 1)])} onRemove={() => onChange(items.filter((_, j) => j !== i))} />
              </div>
              {isOpen && def && (
                <div className="border-t border-border p-3">
                  <FieldsForm fields={def.fields} value={b} onChange={(v) => onChange(items.map((x, j) => (j === i ? v : x)))} />
                </div>
              )}
            </div>
            {adding === i + 1 ? (
              <div className="mt-2">{picker(i + 1)}</div>
            ) : (
              <div className="group/add flex h-3 items-center justify-center">
                <button type="button" onClick={() => setAdding(i + 1)} className="hidden items-center gap-1 rounded-full border border-border bg-white px-2 text-[11px] font-medium text-muted-foreground hover:text-maroon group-hover/add:inline-flex" aria-label="Add a block here">
                  <Plus className="size-3" /> block
                </button>
              </div>
            )}
          </div>
        );
      })}
      {adding === items.length && items.length === 0 ? picker(0) : null}
      {adding !== items.length && (
        <button type="button" onClick={() => setAdding(items.length)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-border px-3 text-sm font-medium text-neutral-700 hover:border-maroon hover:text-maroon">
          <Plus className="size-4" /> Add block
        </button>
      )}
      {adding === items.length && items.length > 0 && picker(items.length)}
    </div>
  );
}
