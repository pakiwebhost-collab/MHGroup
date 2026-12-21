"use client";

import { useActionState } from "react";
import { Loader2, Save, ShieldAlert } from "lucide-react";
import { submitWithoutReset } from "@/lib/form";
import { saveCustomCodeAction } from "@/app/admin/seo-actions";
import type { FormState } from "@/app/admin/actions";
import { MAX_CODE_LENGTH, type SeoSettings } from "@/lib/seo-config";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldError, SettingCard, useResultToast } from "./seo-fields";

const codeBox = "min-h-56 font-mono text-[13px] leading-relaxed";

export function CustomCodeForm({ s }: { s: Pick<SeoSettings, "headCode" | "footerCode"> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCustomCodeAction, null);
  useResultToast(state);
  const e = state?.errors ?? {};
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-6">
      <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
        <p>
          Code here runs on every page of the public website (never inside this CMS). Only paste code from services you trust, such as a chat widget, a cookie banner or an ad platform. For Google Analytics, Tag Manager, Meta Pixel and verification, use the <b>Tracking &amp; Verification</b> tab instead.
        </p>
      </div>

      <SettingCard
        title="Header code"
        description="Added to the top of every page. Use it for <meta> and <link> tags and scripts a service asks you to place in the <head>."
        toggleName="head_enabled"
        defaultOn={s.headCode.enabled}
        help={<>Supported: &lt;script&gt; (inline or with src), &lt;meta&gt;, &lt;link&gt;, &lt;style&gt; and &lt;noscript&gt;. Meta and link tags go into the page head; scripts load once the page is ready, so they don’t slow it down.</>}
      >
        <div className="space-y-1.5">
          <Label htmlFor="head_code" className="sr-only">Header code</Label>
          <Textarea id="head_code" name="head_code" defaultValue={s.headCode.code} maxLength={MAX_CODE_LENGTH} spellCheck={false} placeholder={'<meta name="facebook-domain-verification" content="…" />\n<script src="https://example.com/widget.js" async></script>'} className={codeBox} />
          <FieldError msg={e.head_code} />
        </div>
      </SettingCard>

      <SettingCard
        title="Footer code"
        description="Added at the end of every page. Use it for chat widgets and scripts a service asks you to place before </body>."
        toggleName="footer_enabled"
        defaultOn={s.footerCode.enabled}
      >
        <div className="space-y-1.5">
          <Label htmlFor="footer_code" className="sr-only">Footer code</Label>
          <Textarea id="footer_code" name="footer_code" defaultValue={s.footerCode.code} maxLength={MAX_CODE_LENGTH} spellCheck={false} placeholder={'<script>\n  // your code\n</script>'} className={codeBox} />
          <FieldError msg={e.footer_code} />
        </div>
      </SettingCard>

      <div className="sticky bottom-4 flex items-center justify-between gap-4 rounded-2xl border border-border bg-white/95 p-4 shadow-lg backdrop-blur">
        <p className="text-sm text-muted-foreground">Switching a box off keeps its code saved but removes it from the website.</p>
        <button type="submit" disabled={pending} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-blue px-6 text-sm font-semibold text-white hover:bg-navy disabled:opacity-70">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save code
        </button>
      </div>
    </form>
  );
}
