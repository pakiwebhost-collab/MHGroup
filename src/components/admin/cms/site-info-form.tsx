"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveSiteInfoAction } from "@/app/admin/cms-actions";
import type { FormState } from "@/app/admin/actions";
import { SITE_INFO_FIELDS } from "@/lib/cms/fields";
import { FieldsForm, withKeys, type Obj } from "./fields-form";

export function SiteInfoForm({ initial }: { initial: Obj }) {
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
      <div className="rounded-2xl border border-border bg-white p-6 shadow-sm">
        <FieldsForm fields={SITE_INFO_FIELDS} value={value} onChange={setValue} />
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
