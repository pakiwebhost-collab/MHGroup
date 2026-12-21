"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import type { FormState } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

/** A settings card with a title, an on/off switch and its fields. */
export function SettingCard({
  title,
  description,
  toggleName,
  defaultOn,
  children,
  help,
}: {
  title: string;
  description: string;
  toggleName?: string;
  defaultOn?: boolean;
  children: React.ReactNode;
  help?: React.ReactNode;
}) {
  const [enabled, setEnabled] = useState(!!defaultOn);
  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        {toggleName && (
          <label className="flex shrink-0 cursor-pointer items-center gap-2.5 text-sm font-medium">
            <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", enabled ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground")}>{enabled ? "On" : "Off"}</span>
            <Switch name={toggleName} defaultChecked={defaultOn} onCheckedChange={setEnabled} aria-label={`${title}: ${enabled ? "on" : "off"}`} />
          </label>
        )}
      </div>
      <div className="mt-5 space-y-4">{children}</div>
      {help && <div className="mt-4 rounded-xl bg-muted/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">{help}</div>}
    </section>
  );
}

export function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-xs text-destructive">{msg}</p> : null;
}

/** Shows the server action's result as a toast. */
export function useResultToast(state: FormState) {
  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);
}

export function LastSaved({ at, by }: { at?: Date | string | null; by?: string | null }) {
  if (!at) return <span className="text-xs text-muted-foreground">Not saved yet</span>;
  const when = new Date(at).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });
  return (
    <span className="text-xs text-muted-foreground">
      Last saved {when}
      {by ? ` by ${by}` : ""}
    </span>
  );
}
