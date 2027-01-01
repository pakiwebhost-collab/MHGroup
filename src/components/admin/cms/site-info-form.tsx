"use client";

import Image from "next/image";
import { useActionState, useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveSiteInfoAction } from "@/app/admin/cms-actions";
import type { FormState } from "@/app/admin/actions";
import { SITE_INFO_FIELDS } from "@/lib/cms/fields";
import { cn } from "@/lib/utils";
import { FieldsForm, withKeys, type Obj } from "./fields-form";

const FAVICON_FIELDS = SITE_INFO_FIELDS.filter((f) => f.key.startsWith("favicon"));
const OTHER_FIELDS = SITE_INFO_FIELDS.filter((f) => !f.key.startsWith("favicon"));

/** The icon as it will look in a light and a dark browser tab. */
function FaviconPreview({ image, background, name }: { image: string; background: string; name: string }) {
  const tile = { charcoal: "bg-[#232323]", red: "bg-maroon", white: "bg-white" }[background];
  return (
    <div className="flex flex-wrap items-center gap-3" aria-label="Favicon preview" role="group">
      {[
        ["Light tab", "bg-white text-neutral-800 border-border"],
        ["Dark tab", "bg-[#35363a] text-white border-[#35363a]"],
      ].map(([l, cls]) => (
        <div key={l}>
          <div className={cn("flex w-52 items-center gap-2 rounded-t-lg border px-3 py-2 text-xs", cls)}>
            <span className={cn("grid size-5 shrink-0 place-items-center overflow-hidden rounded-[4px]", tile)}>
              {/^\/(wp-content|media)\//.test(image) && <Image src={image} alt="" width={40} height={40} unoptimized className={cn("object-contain", tile ? "size-4" : "size-5")} />}
            </span>
            <span className="truncate">{name}</span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">{l}</p>
        </div>
      ))}
    </div>
  );
}

export function SiteInfoForm({ initial, fallbackIcon }: { initial: Obj; fallbackIcon: string }) {
  const [value, setValue] = useState<Obj>(() => withKeys(initial));
  const [state, action, pending] = useActionState<FormState, FormData>(saveSiteInfoAction, null);
  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message, { duration: 8000 });
  }, [state]);
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="data" value={JSON.stringify(value)} />
      <section className="space-y-4 rounded-2xl border border-border bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-ink">Favicon</h2>
          <p className="mt-1 text-sm text-muted-foreground">The small icon in browser tabs, bookmarks, phone home screens and Google results.</p>
        </div>
        <FieldsForm fields={FAVICON_FIELDS} value={value} onChange={setValue} />
        <FaviconPreview image={String(value.favicon || fallbackIcon)} background={String(value.favicon ? value.faviconBackground : "charcoal")} name={String(value.name || "")} />
      </section>
      <div className="rounded-2xl border border-border bg-white p-6 shadow-sm">
        <FieldsForm fields={OTHER_FIELDS} value={value} onChange={setValue} />
      </div>
      <div className="sticky bottom-4 flex items-center justify-between gap-4 rounded-2xl border border-border bg-white/95 p-4 shadow-lg backdrop-blur">
        <p className="text-sm text-muted-foreground">Used in the header, footer, contact page, call-back boxes and Google’s business details.</p>
        <button type="submit" disabled={pending} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-blue px-6 text-sm font-semibold text-white hover:bg-navy disabled:opacity-70">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save site info
        </button>
      </div>
    </form>
  );
}
