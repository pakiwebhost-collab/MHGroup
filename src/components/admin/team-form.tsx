"use client";

import Image from "next/image";
import { submitWithoutReset } from "@/lib/form";
import { useActionState, useEffect, useState } from "react";
import { Loader2, Save, UserRound } from "lucide-react";
import { toast } from "sonner";
import { saveTeamMember, type FormState } from "@/app/admin/actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type TeamFormData = { id?: number; name: string; designation: string; department: string; bio: string; email: string; phone: string; linkedin: string; sort_order: number; is_featured: boolean; status: "draft" | "published"; photo: string | null };

function F({ label, id, error, hint, children }: { label: string; id: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function TeamForm({ member, departments }: { member: TeamFormData; departments: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveTeamMember, null);
  const [preview, setPreview] = useState<string | null>(member.photo);
  const e = state?.errors ?? {};
  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);

  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="grid grid-cols-1 gap-6 lg:grid-cols-3 [&>*]:min-w-0">
      {member.id && <input type="hidden" name="id" value={member.id} />}
      <div className="space-y-5 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
        <div className="grid gap-5 sm:grid-cols-2">
          <F label="Full name *" id="name" error={e.name}><Input id="name" name="name" defaultValue={member.name} required maxLength={150} aria-invalid={!!e.name} /></F>
          <F label="Designation *" id="designation" error={e.designation}><Input id="designation" name="designation" defaultValue={member.designation} required maxLength={150} placeholder="e.g. Chief Executive Officer" aria-invalid={!!e.designation} /></F>
          <F label="Department / group" id="department" error={e.department} hint="Members are grouped by department on the Team page.">
            <Input id="department" name="department" defaultValue={member.department} list="departments" maxLength={120} placeholder="e.g. MH Engineering" />
            <datalist id="departments">{departments.map((d) => <option key={d} value={d} />)}</datalist>
          </F>
          <F label="Display order" id="sort_order" error={e.sort_order} hint="Lower numbers appear first."><Input id="sort_order" name="sort_order" type="number" defaultValue={member.sort_order} min={-9999} max={9999} /></F>
        </div>
        <F label="Short biography" id="bio" error={e.bio}><Textarea id="bio" name="bio" defaultValue={member.bio} rows={6} maxLength={4000} /></F>
        <div className="grid gap-5 sm:grid-cols-3">
          <F label="Email" id="email" error={e.email}><Input id="email" name="email" type="email" defaultValue={member.email} maxLength={190} /></F>
          <F label="Phone" id="phone" error={e.phone}><Input id="phone" name="phone" type="tel" defaultValue={member.phone} maxLength={60} /></F>
          <F label="LinkedIn URL" id="linkedin" error={e.linkedin}><Input id="linkedin" name="linkedin" type="url" defaultValue={member.linkedin} maxLength={500} placeholder="https://www.linkedin.com/in/…" /></F>
        </div>
      </div>
      <div className="space-y-6">
        <div className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-ink">Photo</h2>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-60 overflow-hidden rounded-xl bg-muted">
            {preview ? <Image src={preview} alt="" fill sizes="240px" className="object-cover" unoptimized={preview.startsWith("blob:")} /> : <div className="grid size-full place-items-center text-muted-foreground"><UserRound className="size-12" /></div>}
          </div>
          <F label="Upload photo" id="photo_file" error={e.photo_file} hint="Portrait (4:5) JPG/PNG/WebP, max 5 MB.">
            <Input id="photo_file" name="photo_file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(ev) => { const f = ev.target.files?.[0]; if (f) setPreview(URL.createObjectURL(f)); }} />
          </F>
          {member.photo && <label className="flex items-center gap-2 text-sm text-neutral-700"><input type="checkbox" name="remove_photo" className="size-4" /> Remove current photo</label>}
        </div>
        <div className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-ink">Visibility</h2>
          <F label="Status" id="status">
            <select id="status" name="status" defaultValue={member.status} className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm">
              <option value="published">Published (visible on website)</option>
              <option value="draft">Draft (hidden)</option>
            </select>
          </F>
          <label className="flex items-center gap-2 text-sm text-neutral-700"><input type="checkbox" name="is_featured" defaultChecked={member.is_featured} className="size-4" /> Show in “Leadership” section</label>
          <button type="submit" disabled={pending} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue text-sm font-semibold text-white transition hover:bg-navy disabled:opacity-70">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {pending ? "Saving…" : "Save team member"}
          </button>
        </div>
      </div>
    </form>
  );
}
