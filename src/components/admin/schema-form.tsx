"use client";

import { useActionState, useMemo, useState } from "react";
import { CheckCircle2, Loader2, Save, XCircle } from "lucide-react";
import { submitWithoutReset } from "@/lib/form";
import { saveSchemaAction } from "@/app/admin/seo-actions";
import type { FormState } from "@/app/admin/actions";
import { MAX_SCHEMA_LENGTH, parseJsonLd } from "@/lib/seo-config";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FieldError, useResultToast } from "./seo-fields";
import { cn } from "@/lib/utils";

const TEMPLATES: Record<string, object> = {
  FAQ: {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      { "@type": "Question", name: "Your question?", acceptedAnswer: { "@type": "Answer", text: "Your answer." } },
      { "@type": "Question", name: "Another question?", acceptedAnswer: { "@type": "Answer", text: "Another answer." } },
    ],
  },
  Service: {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Pressure Calibration",
    serviceType: "Calibration",
    provider: { "@type": "Organization", name: "MH Group", url: "https://mhgroup.com.pk/" },
    areaServed: { "@type": "Country", name: "Pakistan" },
    description: "Short description of the service.",
  },
  "Local business": {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: "MH Group",
    url: "https://mhgroup.com.pk/",
    telephone: "+92-21-34819992",
    address: { "@type": "PostalAddress", streetAddress: "Office # 301, Park View Building, Block 13-A, Gulshan-e-Iqbal", addressLocality: "Karachi", addressCountry: "PK" },
    openingHours: "Mo-Su 00:00-23:59",
  },
  Article: {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "Article title",
    datePublished: "2026-01-01",
    author: { "@type": "Organization", name: "MH Group" },
  },
  Event: {
    "@context": "https://schema.org",
    "@type": "Event",
    name: "Event name",
    startDate: "2026-01-01T10:00:00+05:00",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: "Venue", address: "Karachi, Pakistan" },
    organizer: { "@type": "Organization", name: "MH Group", url: "https://mhgroup.com.pk/" },
  },
};

export type SchemaValues = { id?: number; name: string; targets: string; json_ld: string; is_active: boolean };

export function SchemaForm({ initial }: { initial: SchemaValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSchemaAction, null);
  useResultToast(state);
  const e = state?.errors ?? {};
  const [scope, setScope] = useState(initial.targets.trim() ? "pages" : "all");
  const [code, setCode] = useState(initial.json_ld);
  const check = useMemo(() => (code.trim() ? parseJsonLd(code) : null), [code]);

  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <section className="space-y-5 rounded-2xl border border-border bg-white p-6 shadow-sm">
        <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name *</Label>
            <Input id="name" name="name" defaultValue={initial.name} maxLength={150} required placeholder="e.g. FAQ – Calibration page" />
            <FieldError msg={e.name} />
          </div>
          <label className="flex h-10 cursor-pointer items-center gap-2.5 text-sm font-medium">
            <Switch name="is_active" defaultChecked={initial.is_active} /> Active
          </label>
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Show on</legend>
          <div className="flex flex-wrap gap-2">
            {[["all", "Every page"], ["pages", "Specific pages"]].map(([v, l]) => (
              <label key={v} className={cn("flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm", scope === v ? "border-ink bg-ink text-white" : "border-border hover:bg-muted")}>
                <input type="radio" name="scope" value={v} checked={scope === v} onChange={() => setScope(v)} className="sr-only" /> {l}
              </label>
            ))}
          </div>
          {scope === "pages" && (
            <div className="space-y-1.5">
              <Label htmlFor="targets">Page paths, one per line</Label>
              <Textarea id="targets" name="targets" defaultValue={initial.targets} rows={4} spellCheck={false} placeholder={"/calibration/\n/pressure-calibration/"} className="font-mono text-[13px]" />
              <p className="text-xs text-muted-foreground">Copy the part of the address after the domain. For the home page use /.</p>
              <FieldError msg={e.targets} />
            </div>
          )}
        </fieldset>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Label htmlFor="json_ld" className="text-base font-semibold text-ink">JSON-LD code *</Label>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Start from a template:</span>
            {Object.keys(TEMPLATES).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  if (!code.trim() || confirm("Replace the current code with this template?")) setCode(JSON.stringify(TEMPLATES[t], null, 2));
                }}
                className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:border-maroon hover:text-maroon"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <Textarea id="json_ld" name="json_ld" value={code} onChange={(ev) => setCode(ev.target.value)} maxLength={MAX_SCHEMA_LENGTH} spellCheck={false} rows={18} placeholder={'{\n  "@context": "https://schema.org",\n  "@type": "FAQPage",\n  …\n}'} className="font-mono text-[13px] leading-relaxed" />
        {check && (
          <p className={cn("flex items-center gap-2 text-sm", check.ok ? "text-emerald-700" : "text-destructive")}>
            {check.ok ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
            {check.ok ? `Valid JSON-LD: ${check.types.join(", ")}` : check.error}
          </p>
        )}
        <FieldError msg={e.json_ld} />
        <p className="text-xs text-muted-foreground">
          You can paste the code with or without its &lt;script type=&quot;application/ld+json&quot;&gt; tags. After saving, check the page with Google’s{" "}
          <a href="https://search.google.com/test/rich-results" target="_blank" rel="noopener noreferrer" className="font-medium text-maroon underline">Rich Results Test</a>. Only describe what visitors can actually see on the page.
        </p>
      </section>

      <button type="submit" disabled={pending || (check !== null && !check.ok)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue px-6 text-sm font-semibold text-white hover:bg-navy disabled:opacity-60">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save schema
      </button>
    </form>
  );
}
