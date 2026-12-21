"use client";

import { submitWithoutReset } from "@/lib/form";
import { useActionState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitContact, type ContactState } from "@/app/(site)/contact-actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** The form, with the subject pre-filled from links such as /contact-us/?subject=Careers. Render inside <Suspense>. */
export function ContactFormFromUrl({ page }: { page?: string }) {
  const params = useSearchParams();
  return <ContactForm page={page} defaultSubject={(params?.get("subject") || "").slice(0, 120)} />;
}

export function ContactForm({ defaultSubject = "", page = "/contact-us/" }: { defaultSubject?: string; page?: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(submitContact, null);
  const formRef = useRef<HTMLFormElement>(null);
  // Time the form was shown, for the server's "submitted too fast" bot check.
  const startedRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (startedRef.current) startedRef.current.value = String(Date.now());
  }, []);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  const err = state?.errors ?? {};
  const field = "h-12 rounded-xl bg-white";

  if (state?.ok) {
    return (
      <div role="status" className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50 p-10 text-center">
        <CheckCircle2 className="size-12 text-emerald-600" aria-hidden />
        <p className="mt-4 text-lg font-semibold text-ink">{state.message}</p>
        <p className="mt-1 text-sm text-neutral-600">For anything urgent, call (+92) 213 4819992 — the line is open 24/7.</p>
      </div>
    );
  }

  return (
    <form ref={formRef} action={action} noValidate onSubmit={submitWithoutReset(action)} className="space-y-5">
      <input ref={startedRef} type="hidden" name="t" defaultValue="0" />
      <input type="hidden" name="page" value={page} />
      <div className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden" aria-hidden>
        <label>
          Company website <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cf-name">Your name *</Label>
          <Input id="cf-name" name="name" autoComplete="name" required maxLength={150} aria-invalid={!!err.name} aria-describedby={err.name ? "cf-name-e" : undefined} className={field} />
          {err.name && <p id="cf-name-e" className="text-sm text-destructive">{err.name}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="cf-email">Your email *</Label>
          <Input id="cf-email" name="email" type="email" autoComplete="email" required maxLength={190} aria-invalid={!!err.email} aria-describedby={err.email ? "cf-email-e" : undefined} className={field} />
          {err.email && <p id="cf-email-e" className="text-sm text-destructive">{err.email}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="cf-phone">Phone</Label>
          <Input id="cf-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} aria-invalid={!!err.phone} className={field} />
          {err.phone && <p className="text-sm text-destructive">{err.phone}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="cf-subject">Subject</Label>
          <Input id="cf-subject" name="subject" defaultValue={defaultSubject} maxLength={200} className={field} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="cf-message">Your message *</Label>
        <Textarea id="cf-message" name="message" rows={6} required maxLength={5000} aria-invalid={!!err.message} aria-describedby={err.message ? "cf-message-e" : undefined} className="rounded-xl bg-white" />
        {err.message && <p id="cf-message-e" className="text-sm text-destructive">{err.message}</p>}
      </div>
      {state && !state.ok && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className={cn("inline-flex h-12 items-center gap-2 rounded-full bg-maroon px-8 text-sm font-semibold text-white shadow-lg shadow-maroon/25 transition hover:bg-navy disabled:opacity-70")}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        {pending ? "Sending…" : "Send Message"}
      </button>
    </form>
  );
}
