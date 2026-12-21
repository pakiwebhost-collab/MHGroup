import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

let transporter: Transporter | null = null;
function getTransport() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return transporter;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendContactEmail(m: { name: string; email: string; phone?: string | null; subject?: string | null; message: string; page?: string | null }) {
  if (!mailConfigured()) return "skipped" as const;
  const to = process.env.CONTACT_TO || "info@mhgroup.com.pk";
  const from = process.env.SMTP_FROM || process.env.SMTP_USER!;
  const subject = `Website enquiry: ${m.subject || "New message"} — ${m.name}`.replace(/[\r\n]+/g, " ").slice(0, 200);
  const rows: [string, string][] = [
    ["Name", m.name],
    ["Email", m.email],
    ["Phone", m.phone || "—"],
    ["Subject", m.subject || "—"],
    ["Page", m.page || "—"],
  ];
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#13255b">
    <h2 style="margin:0 0 12px">New website enquiry</h2>
    <table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="color:#5b6478">${k}</td><td><strong>${esc(v)}</strong></td></tr>`).join("")}</table>
    <p style="white-space:pre-wrap;border-left:3px solid #1e4ec4;padding-left:12px">${esc(m.message)}</p></div>`;
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${m.message}`;
  try {
    await getTransport().sendMail({ from: `"MH Group Website" <${from}>`, to, replyTo: `"${m.name.replace(/"/g, "")}" <${m.email}>`, subject, text, html });
    return "sent" as const;
  } catch (e) {
    console.error("[mail] contact email failed:", (e as Error).message);
    return "failed" as const;
  }
}
