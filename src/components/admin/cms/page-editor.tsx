"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import { ChevronDown, ExternalLink, Eye, Loader2, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { savePageAction } from "@/app/admin/cms-actions";
import type { FormState } from "@/app/admin/actions";
import { BANNER_FIELDS, SECTION_TYPES, SEO_FIELDS, sectionDef } from "@/lib/cms/fields";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { FieldsForm, ItemTools, inputCls, moveItem, newKey, withKeys, type Obj } from "./fields-form";

export type EditorPage = {
  id?: number;
  title: string;
  slug: string;
  status: "draft" | "published";
  banner: Obj;
  sections: Obj[];
  seo: Obj;
  showCta: boolean;
  isSystem: boolean;
  loadedAt: number;
  siteUrl: string;
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

function sectionSummary(s: Obj) {
  const v = ["heading", "title", "officesHeading"].map((k) => s[k]).find((x) => typeof x === "string" && x.trim()) as string | undefined;
  if (v) return v;
  const list = ["blocks", "items", "images"].map((k) => s[k]).find(Array.isArray) as unknown[] | undefined;
  return list ? `${list.length} item${list.length === 1 ? "" : "s"}` : "";
}

export function PageEditor({ initial, pageLinks }: { initial: EditorPage; pageLinks: { route: string; title: string }[] }) {
  const [page, setPage] = useState<EditorPage>(() => ({ ...initial, banner: withKeys(initial.banner), sections: withKeys(initial.sections), seo: withKeys(initial.seo) }));
  const [slugTouched, setSlugTouched] = useState(!!initial.id);
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const content = JSON.stringify(page);
  const [savedContent, setSavedContent] = useState(content);
  const [loadedAt, setLoadedAt] = useState(initial.loadedAt);
  const dirty = content !== savedContent;
  // Saving: on success, remember what was saved (for “unsaved changes”) and when.
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const res = await savePageAction(prev, fd);
    if (res?.ok) {
      setSavedContent(String(fd.get("content") || ""));
      setLoadedAt(Date.now());
    }
    return res;
  }, null);

  const update = (p: Partial<EditorPage>) => setPage((x) => ({ ...x, ...p }));

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message, { duration: 8000 });
  }, [state]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const route = page.slug === "home" ? "/" : `/${page.slug || "…"}/`;
  const json = useMemo(() => JSON.stringify({ ...page, loadedAt }), [page, loadedAt]);
  const e = state?.errors ?? {};

  const addSection = (at: number, type: string) => {
    const def = sectionDef(type)!;
    const key = newKey();
    update({ sections: [...page.sections.slice(0, at), { _key: key, type, ...withKeys(def.defaults) }, ...page.sections.slice(at)] });
    setOpen(key);
    setAdding(null);
  };

  const picker = (at: number) => (
    <div className="rounded-2xl border border-maroon/30 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-ink">Add a section</span>
        <button type="button" onClick={() => setAdding(null)} className="text-muted-foreground hover:text-ink" aria-label="Cancel">
          <X className="size-4" />
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {SECTION_TYPES.map((t) => (
          <button key={t.type} type="button" onClick={() => addSection(at, t.type)} className="rounded-xl border border-border p-3 text-left hover:border-maroon hover:bg-mist">
            <span className="text-sm font-semibold text-ink">{t.label}</span>
            <span className="mt-1 block text-xs leading-snug text-muted-foreground">{t.description}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const seoTitle = String(page.seo.title || "") || `${page.title || "Page title"} - MHGroup`;
  const seoDesc = String(page.seo.description || "") || String(page.banner.intro || "") || "Add a meta description so Google shows a useful summary.";

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <input type="hidden" name="data" value={json} />
      <input type="hidden" name="content" value={content} />
      <datalist id="cms-page-links">
        {pageLinks.map((p) => (
          <option key={p.route} value={p.route}>
            {p.title}
          </option>
        ))}
      </datalist>

      <div className="min-w-0 space-y-6">
        {/* Title & address */}
        <section className="space-y-4 rounded-2xl border border-border bg-white p-6 shadow-sm">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-ink">Page title *</span>
            <Input
              value={page.title}
              onChange={(ev) => update({ title: ev.target.value, ...(slugTouched || page.isSystem ? {} : { slug: slugify(ev.target.value) }) })}
              placeholder="e.g. Pressure Calibration"
              className="h-11 bg-white text-base"
              maxLength={255}
            />
            <span className="block text-xs text-muted-foreground">Used in the CMS, menus and breadcrumbs, and as the banner heading unless you set one.</span>
            {e.title && <span className="block text-xs text-destructive">{e.title}</span>}
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-ink">Address</span>
            <span className="flex items-center rounded-md border border-input bg-muted/40 pl-3 text-sm">
              <span className="shrink-0 text-muted-foreground">{page.siteUrl}/</span>
              <input
                value={page.slug === "home" ? "" : page.slug}
                disabled={page.isSystem}
                onChange={(ev) => {
                  setSlugTouched(true);
                  update({ slug: slugify(ev.target.value) || ev.target.value.toLowerCase() });
                }}
                className="h-10 min-w-0 flex-1 bg-white px-2 font-mono text-sm outline-none disabled:bg-transparent"
                aria-label="Address"
                spellCheck={false}
              />
              <span className="pr-3 text-muted-foreground">/</span>
            </span>
            <span className="block text-xs text-muted-foreground">{page.isSystem ? "This page’s address can’t change." : initial.id ? "Changing it adds a redirect from the old address automatically." : "Created from the title; you can change it."}</span>
            {e.slug && <span className="block text-xs text-destructive">{e.slug}</span>}
          </label>
        </section>

        {/* Banner */}
        <Collapsible title="Banner" subtitle={page.banner.enabled ? String(page.banner.title || page.title || "") : "No banner"} defaultOpen={!initial.id}>
          <FieldsForm fields={BANNER_FIELDS} value={page.banner} onChange={(v) => update({ banner: v })} />
        </Collapsible>

        {/* Sections */}
        <div className="space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-lg font-semibold text-ink">Sections</h2>
              <p className="text-sm text-muted-foreground">The page is built from these, top to bottom.</p>
            </div>
          </div>
          {e.content && <pre className="whitespace-pre-wrap rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">{e.content}</pre>}
          {page.sections.length === 0 && adding === null && <p className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-muted-foreground">No sections yet. Add one to start building the page.</p>}
          {page.sections.map((s, i) => {
            const def = sectionDef(String(s.type));
            const k = s._key || String(i);
            const isOpen = open === k;
            return (
              <div key={k}>
                <div className={cn("rounded-2xl border bg-white shadow-sm", isOpen ? "border-maroon/40" : "border-border")}>
                  <div className="flex items-center gap-2 px-4 py-3">
                    <button type="button" onClick={() => setOpen(isOpen ? null : k)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={isOpen}>
                      <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition", !isOpen && "-rotate-90")} />
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white">{i + 1}</span>
                      <span className="shrink-0 text-sm font-semibold text-ink">{def?.label ?? String(s.type)}</span>
                      <span className="truncate text-sm text-muted-foreground">{sectionSummary(s)}</span>
                    </button>
                    <ItemTools
                      i={i}
                      count={page.sections.length}
                      what="section"
                      onMove={(to) => update({ sections: moveItem(page.sections, i, to) })}
                      onCopy={() => update({ sections: [...page.sections.slice(0, i + 1), withKeys(JSON.parse(JSON.stringify(s, (key, x) => (key === "_key" ? undefined : x)))), ...page.sections.slice(i + 1)] })}
                      onRemove={() => update({ sections: page.sections.filter((_, j) => j !== i) })}
                    />
                  </div>
                  {isOpen && def && (
                    <div className="border-t border-border p-4">
                      <p className="mb-4 text-xs text-muted-foreground">{def.description}</p>
                      <FieldsForm fields={def.fields} value={s} onChange={(v) => update({ sections: page.sections.map((x, j) => (j === i ? v : x)) })} />
                    </div>
                  )}
                </div>
                {adding === i + 1 ? (
                  <div className="mt-3">{picker(i + 1)}</div>
                ) : (
                  <div className="group/add flex h-4 items-center justify-center">
                    <button type="button" onClick={() => setAdding(i + 1)} className="hidden items-center gap-1 rounded-full border border-border bg-white px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground shadow-sm hover:text-maroon group-hover/add:inline-flex">
                      <Plus className="size-3" /> Insert section here
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {adding === page.sections.length || (adding === 0 && page.sections.length === 0) ? (
            picker(page.sections.length)
          ) : (
            <button type="button" onClick={() => setAdding(page.sections.length)} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-white py-4 text-sm font-semibold text-neutral-700 hover:border-maroon hover:text-maroon">
              <Plus className="size-4" /> Add section
            </button>
          )}
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border bg-white px-4 py-3 text-sm shadow-sm">
            <Switch checked={page.showCta} onCheckedChange={(c) => update({ showCta: c })} />
            <span>
              Show the call-to-action band at the bottom <span className="text-muted-foreground">(text from Site Info)</span>
            </span>
          </label>
        </div>
      </div>

      {/* Side panel */}
      <aside className="space-y-6">
        <div className="relative z-10 space-y-4 rounded-2xl border border-border bg-white p-5 shadow-sm lg:sticky lg:top-6">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-ink">Status</span>
            <select value={page.status} disabled={page.isSystem} onChange={(ev) => update({ status: ev.target.value as "draft" | "published" })} className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm disabled:bg-muted">
              <option value="published">Published — visible on the website</option>
              <option value="draft">Draft — hidden from visitors</option>
            </select>
            {e.status && <span className="block text-xs text-destructive">{e.status}</span>}
          </label>
          <button type="submit" disabled={pending} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue text-sm font-semibold text-white hover:bg-navy disabled:opacity-70">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {initial.id ? "Save page" : "Create page"}
          </button>
          {dirty && <p className="text-center text-xs text-amber-700">You have unsaved changes.</p>}
          {initial.id && initial.status === "published" && (
            <a href={route} target="_blank" rel="noopener" className="flex items-center justify-center gap-1.5 text-sm font-medium text-maroon hover:underline">
              <ExternalLink className="size-4" /> View on website
            </a>
          )}
          {initial.id && initial.status === "draft" && (
            <a href={`/admin/preview/${initial.id}/`} target="_blank" rel="noopener" className="flex items-center justify-center gap-1.5 text-sm font-medium text-maroon hover:underline">
              <Eye className="size-4" /> Preview draft
            </a>
          )}
        </div>

        <Collapsible title="SEO" subtitle="How the page appears in Google" defaultOpen>
          <div className="mb-4 rounded-xl border border-border bg-white p-3">
            <p className="truncate text-xs text-[#006621]">
              {page.siteUrl}
              {route}
            </p>
            <p className="mt-0.5 line-clamp-1 text-[15px] text-[#1a0dab]">{seoTitle}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-neutral-600">{seoDesc}</p>
            <p className={cn("mt-2 text-[11px]", seoTitle.length > 60 ? "text-amber-700" : "text-muted-foreground")}>
              Title {seoTitle.length}/60 · Description {String(page.seo.description || "").length}/160
            </p>
          </div>
          <FieldsForm single fields={SEO_FIELDS} value={page.seo} onChange={(v) => update({ seo: v })} />
        </Collapsible>

        <p className="px-1 text-xs text-muted-foreground">
          To show this page in the navigation, add it in{" "}
          <Link href="/admin/menus/" className="font-medium text-maroon hover:underline">
            Menus
          </Link>
          .
        </p>
      </aside>
    </form>
  );
}

function Collapsible({ title, subtitle, defaultOpen, children }: { title: string; subtitle?: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <section className="rounded-2xl border border-border bg-white shadow-sm">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 px-5 py-4 text-left" aria-expanded={open}>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition", !open && "-rotate-90")} />
        <span className="font-semibold text-ink">{title}</span>
        {subtitle && <span className="truncate text-sm text-muted-foreground">{subtitle}</span>}
      </button>
      {open && <div className="border-t border-border p-5">{children}</div>}
    </section>
  );
}

export { inputCls };
