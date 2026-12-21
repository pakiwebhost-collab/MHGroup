"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import { submitWithoutReset } from "@/lib/form";
import { saveTrackingAction } from "@/app/admin/seo-actions";
import type { FormState } from "@/app/admin/actions";
import type { SeoSettings } from "@/lib/seo-config";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, SettingCard, useResultToast } from "./seo-fields";

export function TrackingForm({ s }: { s: Pick<SeoSettings, "ga4" | "gtm" | "metaPixel" | "verification"> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveTrackingAction, null);
  useResultToast(state);
  const e = state?.errors ?? {};
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-6">
      <SettingCard
        title="Google Search Console & Bing verification"
        description="Proves to Google and Bing that you own this website, so you can see search performance and submit the sitemap."
        toggleName="verify_enabled"
        defaultOn={s.verification.enabled}
        help={
          <>
            In Search Console choose <b>Add property → URL prefix → HTML tag</b>, then paste the whole tag or just its code here. The sitemap to submit is <code>/sitemap.xml</code>. You can also verify with a DNS record at your domain provider instead.
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="google">Google verification code</Label>
            <Input id="google" name="google" defaultValue={s.verification.google} placeholder='<meta name="google-site-verification" content="…">' autoComplete="off" spellCheck={false} />
            <FieldError msg={e.google} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bing">Bing verification code (optional)</Label>
            <Input id="bing" name="bing" defaultValue={s.verification.bing} placeholder='<meta name="msvalidate.01" content="…">' autoComplete="off" spellCheck={false} />
            <FieldError msg={e.bing} />
          </div>
        </div>
      </SettingCard>

      <SettingCard
        title="Google Analytics 4"
        description="Counts visitors and what they do on the website."
        toggleName="ga4_enabled"
        defaultOn={s.ga4.enabled}
        help={
          <>
            Find the Measurement ID in Google Analytics under <b>Admin → Data streams → your website</b>. Page views between pages are recorded automatically (Enhanced measurement). If Analytics is already set up inside Tag Manager, leave this off so visits aren’t counted twice.
          </>
        }
      >
        <div className="max-w-sm space-y-1.5">
          <Label htmlFor="ga4_id">Measurement ID</Label>
          <Input id="ga4_id" name="ga4_id" defaultValue={s.ga4.id} placeholder="G-XXXXXXXXXX" autoComplete="off" spellCheck={false} />
          <FieldError msg={e.ga4_id} />
        </div>
      </SettingCard>

      <SettingCard
        title="Google Tag Manager"
        description="Loads the tags you manage in Tag Manager (Analytics, Ads conversions, and others)."
        toggleName="gtm_enabled"
        defaultOn={s.gtm.enabled}
        help={<>The container ID is shown at the top of your Tag Manager workspace. Both parts of Google’s code (the script and the no-JavaScript fallback) are added for you.</>}
      >
        <div className="max-w-sm space-y-1.5">
          <Label htmlFor="gtm_id">Container ID</Label>
          <Input id="gtm_id" name="gtm_id" defaultValue={s.gtm.id} placeholder="GTM-XXXXXXX" autoComplete="off" spellCheck={false} />
          <FieldError msg={e.gtm_id} />
        </div>
      </SettingCard>

      <SettingCard
        title="Meta Pixel (Facebook & Instagram)"
        description="Measures visits from Facebook and Instagram ads and builds ad audiences."
        toggleName="pixel_enabled"
        defaultOn={s.metaPixel.enabled}
        help={<>Find the Pixel ID in Meta Events Manager → Data sources. You can paste the whole Pixel code and the ID will be picked out. Page views are recorded on every page, including when moving between pages.</>}
      >
        <div className="max-w-sm space-y-1.5">
          <Label htmlFor="pixel_id">Pixel ID</Label>
          <Input id="pixel_id" name="pixel_id" defaultValue={s.metaPixel.id} placeholder="123456789012345" inputMode="numeric" autoComplete="off" spellCheck={false} />
          <FieldError msg={e.pixel_id} />
        </div>
      </SettingCard>

      <div className="sticky bottom-4 flex items-center justify-between gap-4 rounded-2xl border border-border bg-white/95 p-4 shadow-lg backdrop-blur">
        <p className="text-sm text-muted-foreground">Changes go live on the website as soon as you save.</p>
        <button type="submit" disabled={pending} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-blue px-6 text-sm font-semibold text-white hover:bg-navy disabled:opacity-70">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save settings
        </button>
      </div>
    </form>
  );
}
