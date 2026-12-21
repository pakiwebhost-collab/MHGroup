import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/admin/page-header";
import { PasswordForm } from "@/components/admin/password-form";
import { signOutEverywhereAction } from "@/app/admin/actions";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const me = await requireUser();
  return (
    <>
      <PageHeader title="My account" description={`${me.name} · ${me.email} · ${me.role}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <PasswordForm />
        <div className="max-w-md space-y-3 rounded-2xl border border-border bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-ink">Sessions</h2>
          <p className="text-sm text-muted-foreground">Signed in on a shared or lost device? Sign out of every session, including this one.</p>
          <form action={signOutEverywhereAction}><button className="inline-flex h-10 items-center rounded-xl border border-border px-5 text-sm font-semibold text-ink hover:bg-muted">Sign out everywhere</button></form>
        </div>
      </div>
    </>
  );
}
