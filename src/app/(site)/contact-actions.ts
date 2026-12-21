"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { execute, queryOne } from "@/lib/db";
import { sendContactEmail } from "@/lib/mail";

export type ContactState = { ok: boolean; message: string; errors?: Partial<Record<"name" | "email" | "phone" | "subject" | "message", string>> } | null;

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(150),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(190),
  phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^[+\d\s()-]*$/, "Please enter a valid phone number.")
    .optional()
    .or(z.literal("")),
  subject: z.string().trim().max(200).optional().or(z.literal("")),
  message: z.string().trim().min(10, "Please write a short message (at least 10 characters).").max(5000),
  page: z.string().trim().max(255).optional(),
});

export async function submitContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  // Honeypot: real users never fill this hidden field.
  if (String(formData.get("company_website") || "").length > 0) return { ok: true, message: "Thank you! Your message has been sent." };
  // Very fast submissions are bots.
  const startedAt = Number(formData.get("t") || 0);
  if (startedAt && Date.now() - startedAt < 2500) return { ok: false, message: "Please take a moment to complete the form and try again." };

  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone") || "",
    subject: formData.get("subject") || "",
    message: formData.get("message"),
    page: formData.get("page") || undefined,
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? "");
      if (k && !errors[k]) errors[k] = issue.message;
    }
    return { ok: false, message: "Please check the highlighted fields.", errors };
  }
  const d = parsed.data;
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unknown").trim().slice(0, 64);

  try {
    const recent = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM messages WHERE ip = ? AND created_at > (UTC_TIMESTAMP() - INTERVAL 15 MINUTE)", [ip]);
    if (Number(recent?.n || 0) >= 5) return { ok: false, message: "You have sent several messages recently. Please wait a few minutes, or call us on (+92) 213 4819992." };

    const res = await execute(
      "INSERT INTO messages (name, email, phone, subject, message, source_page, ip, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())",
      [d.name, d.email, d.phone || null, d.subject || null, d.message, d.page || null, ip, (h.get("user-agent") || "").slice(0, 255)],
    );
    const status = await sendContactEmail({ ...d, page: d.page });
    await execute("UPDATE messages SET email_status = ? WHERE id = ?", [status, res.insertId]);
    return { ok: true, message: "Thank you! Your message has been sent. Our team will get back to you shortly." };
  } catch (e) {
    console.error("[contact] failed:", (e as Error).message);
    return { ok: false, message: "Sorry — we couldn’t send your message right now. Please email info@mhgroup.com.pk or call (+92) 213 4819992." };
  }
}
