import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/admin/page-header";
import { UserForm } from "@/components/admin/user-form";

export const metadata = { title: "Add user" };

export default async function NewUserPage() {
  await requireUser("admin");
  return (
    <>
      <Link href="/admin/users/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> Users</Link>
      <PageHeader title="Add user" />
      <UserForm user={{ name: "", email: "", role: "editor", is_active: true }} />
    </>
  );
}
