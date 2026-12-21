"use client";

import { useActionState } from "react";
import { ArrowRight, Loader2, Save } from "lucide-react";
import { submitWithoutReset } from "@/lib/form";
import { saveRedirectAction } from "@/app/admin/seo-actions";
import type { FormState } from "@/app/admin/actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { FieldError, useResultToast } from "./seo-fields";

export type RedirectValues = { id?: number; source: string; destination: string; status_code: number; is_active: boolean; note: string };

export function RedirectForm({ initial, compact }: { initial: RedirectValues; compact?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveRedirectAction, null);
  useResultToast(state);
  const e = state?.errors ?? {};
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-4 rounded-2xl border border-border bg-white p-6 shadow-sm">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {compact && <h2 className="text-base font-semibold text-ink">Add a redirect</h2>}
      <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr]">
        <div className="space-y-1.5">
          <Label htmlFor="source">Old URL (path) *</Label>
          <Input id="source" name="source" defaultValue={initial.source} required maxLength={500} placeholder="/old-page/" spellCheck={false} autoComplete="off" />
          <FieldError msg={e.source} />
        </div>
        <ArrowRight className="mx-auto mt-8 hidden size-5 text-muted-foreground lg:block" aria-hidden />
        <div className="space-y-1.5">
          <Label htmlFor="destination">Redirect to *</Label>
          <Input id="destination" name="destination" defaultValue={initial.destination} required maxLength={1000} placeholder="/new-page/  or  https://example.com/page" spellCheck={false} autoComplete="off" />
          <FieldError msg={e.destination} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-[auto_1fr_auto] sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="status_code">Type</Label>
          <select id="status_code" name="status_code" defaultValue={initial.status_code} className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm sm:w-72">
            <option value={301}>301 — Permanent (moved for good)</option>
            <option value={302}>302 — Temporary (coming back)</option>
          </select>
          <FieldError msg={e.status_code} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="note">Note (optional)</Label>
          <Input id="note" name="note" defaultValue={initial.note} maxLength={255} placeholder="Why this redirect exists" />
        </div>
        <label className="flex h-10 cursor-pointer items-center gap-2.5 text-sm font-medium">
          <Switch name="is_active" defaultChecked={initial.is_active} /> Active
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Use 301 when a page has moved permanently — search engines pass its ranking to the new address. Live within 15 seconds.</p>
        <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue px-5 text-sm font-semibold text-white hover:bg-navy disabled:opacity-70">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {initial.id ? "Save redirect" : "Add redirect"}
        </button>
      </div>
    </form>
  );
}
