"use client";

import { submitWithoutReset } from "@/lib/form";
import { useActionState, useEffect } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveUser, type FormState } from "@/app/admin/actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function UserForm({ user }: { user: { id?: number; name: string; email: string; role: "admin" | "editor"; is_active: boolean } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveUser, null);
  const e = state?.errors ?? {};
  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="max-w-2xl space-y-5 rounded-2xl border border-border bg-white p-6 shadow-sm">
      {user.id && <input type="hidden" name="id" value={user.id} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="name">Name *</Label><Input id="name" name="name" defaultValue={user.name} required maxLength={120} />{e.name && <p className="text-xs text-destructive">{e.name}</p>}</div>
        <div className="space-y-1.5"><Label htmlFor="email">Email *</Label><Input id="email" name="email" type="email" defaultValue={user.email} required maxLength={190} autoComplete="off" />{e.email && <p className="text-xs text-destructive">{e.email}</p>}</div>
        <div className="space-y-1.5">
          <Label htmlFor="role">Role</Label>
          <select id="role" name="role" defaultValue={user.role} className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm">
            <option value="editor">Editor — manage posts, team & enquiries</option>
            <option value="admin">Administrator — also manage users</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">{user.id ? "New password" : "Password *"}</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={12} placeholder={user.id ? "Leave empty to keep current" : "At least 12 characters"} />
          {e.password && <p className="text-xs text-destructive">{e.password}</p>}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-neutral-700"><input type="checkbox" name="is_active" defaultChecked={user.is_active} className="size-4" /> Account active (can sign in)</label>
      <button type="submit" disabled={pending} className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue px-6 text-sm font-semibold text-white hover:bg-navy disabled:opacity-70">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save user
      </button>
    </form>
  );
}
