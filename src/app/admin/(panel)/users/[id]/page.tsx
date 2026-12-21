import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { PageHeader } from "@/components/admin/page-header";
import { UserForm } from "@/components/admin/user-form";

export const metadata = { title: "Edit user" };

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("admin");
  const { id } = await params;
  const u = await queryOne<{ id: number; name: string; email: string; role: "admin" | "editor"; is_active: number }>("SELECT id, name, email, role, is_active FROM users WHERE id = ?", [Number(id) || 0]);
  if (!u) notFound();
  return (
    <>
      <Link href="/admin/users/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> Users</Link>
      <PageHeader title={u.name} description={u.email} />
      <UserForm user={{ ...u, is_active: !!u.is_active }} />
    </>
  );
}
