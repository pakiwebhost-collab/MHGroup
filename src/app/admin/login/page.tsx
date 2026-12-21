import Image from "next/image";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { site } from "@/lib/site";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: { absolute: "Sign in — MH Group CMS" }, robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  let user = null;
  try {
    user = await getSessionUser();
  } catch {}
  if (user) redirect("/admin/");
  const { next } = await searchParams;
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-navy px-4 py-16">
      <div className="bg-grid absolute inset-0" aria-hidden />
      <div className="absolute -left-40 -top-40 size-[30rem] rounded-full bg-blue/30 blur-3xl" aria-hidden />
      <div className="absolute -bottom-40 -right-20 size-96 rounded-full bg-maroon/30 blur-3xl" aria-hidden />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Image src={site.logo} alt="MHGroup" width={768} height={101} className="h-8 w-auto" priority />
        </div>
        <div className="rounded-3xl bg-white p-8 shadow-2xl shadow-black/30 sm:p-10">
          <h1 className="text-2xl font-bold text-ink">Sign in to the CMS</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage blog posts, team members and enquiries.</p>
          <LoginForm next={typeof next === "string" ? next : ""} />
        </div>
        <p className="mt-6 text-center text-xs text-white/50">Authorised staff only. All sign-in attempts are logged.</p>
      </div>
    </main>
  );
}
