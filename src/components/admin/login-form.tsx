"use client";

import { submitWithoutReset } from "@/lib/form";
import { useActionState } from "react";
import { Loader2, LogIn } from "lucide-react";
import { loginAction, type FormState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, null);
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="mt-8 space-y-5">
      <input type="hidden" name="next" value={next} />
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="username" required autoFocus className="h-11" aria-invalid={!!state?.errors?.email} />
        {state?.errors?.email && <p className="text-sm text-destructive">{state.errors.email}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required className="h-11" aria-invalid={!!state?.errors?.password} />
        {state?.errors?.password && <p className="text-sm text-destructive">{state.errors.password}</p>}
      </div>
      {state && !state.ok && !state.errors && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="h-11 w-full rounded-xl text-sm font-semibold">
        {pending ? <Loader2 className="animate-spin" /> : <LogIn />} Sign in
      </Button>
    </form>
  );
}
