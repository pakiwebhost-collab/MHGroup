"use client";

import { submitWithoutReset } from "@/lib/form";
import { useActionState, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { changePasswordAction, type FormState } from "@/app/admin/actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePasswordAction, null);
  const ref = useRef<HTMLFormElement>(null);
  const e = state?.errors ?? {};
  useEffect(() => {
    if (!state) return;
    if (state.ok) { toast.success(state.message); ref.current?.reset(); } else toast.error(state.message);
  }, [state]);
  return (
    <form ref={ref} action={action} onSubmit={submitWithoutReset(action)} className="max-w-md space-y-4 rounded-2xl border border-border bg-white p-6 shadow-sm">
      <h2 className="font-semibold text-ink">Change password</h2>
      <div className="space-y-1.5"><Label htmlFor="current">Current password</Label><Input id="current" name="current" type="password" autoComplete="current-password" required />{e.current && <p className="text-xs text-destructive">{e.current}</p>}</div>
      <div className="space-y-1.5"><Label htmlFor="next">New password</Label><Input id="next" name="next" type="password" autoComplete="new-password" minLength={12} required />{e.next ? <p className="text-xs text-destructive">{e.next}</p> : <p className="text-xs text-muted-foreground">At least 12 characters. A passphrase works well.</p>}</div>
      <div className="space-y-1.5"><Label htmlFor="confirm">Confirm new password</Label><Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />{e.confirm && <p className="text-xs text-destructive">{e.confirm}</p>}</div>
      <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue px-5 text-sm font-semibold text-white hover:bg-navy disabled:opacity-70">{pending && <Loader2 className="size-4 animate-spin" />} Update password</button>
    </form>
  );
}
