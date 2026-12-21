import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { AdminShell } from "@/components/admin/shell";

export const metadata: Metadata = { title: { absolute: "Dashboard — MH Group CMS", template: "%s — MH Group CMS" }, robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const unread = await queryOne<{ n: number }>("SELECT COUNT(*) n FROM messages WHERE is_read = 0");
  return (
    <AdminShell user={user} unread={Number(unread?.n || 0)}>
      {children}
    </AdminShell>
  );
}
