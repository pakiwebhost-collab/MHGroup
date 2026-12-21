import "server-only";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { execute, query, queryOne } from "./db";

export const SESSION_COOKIE = "mh_session";
const SESSION_DAYS = 7;
const MAX_FAILS_PER_IP = 10;
const MAX_FAILS_PER_EMAIL = 5;
const WINDOW_MINUTES = 15;

export type Role = "admin" | "editor";
export type SessionUser = { id: number; name: string; email: string; role: Role };

const sha256 = (v: string) => crypto.createHash("sha256").update(v).digest("hex");

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}

export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unknown").trim().slice(0, 64);
}

async function userAgent() {
  const h = await headers();
  return (h.get("user-agent") || "").slice(0, 255);
}

export async function isLoginThrottled(email: string, ip: string) {
  const rows = await query<{ by_ip: number; by_email: number }>(
    `SELECT
       SUM(ip = ? AND success = 0) AS by_ip,
       SUM(email = ? AND success = 0) AS by_email
     FROM login_attempts WHERE created_at > (UTC_TIMESTAMP() - INTERVAL ? MINUTE)`,
    [ip, email, WINDOW_MINUTES],
  );
  const r = rows[0];
  return Number(r?.by_ip || 0) >= MAX_FAILS_PER_IP || Number(r?.by_email || 0) >= MAX_FAILS_PER_EMAIL;
}

// Hash of a random string: keeps response timing equal when the email does not exist.
let dummyHash: string | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync(crypto.randomBytes(16).toString("hex"), 12));

export async function verifyCredentials(emailRaw: string, password: string) {
  const email = emailRaw.trim().toLowerCase();
  const ip = await clientIp();
  if (await isLoginThrottled(email, ip)) return { ok: false as const, reason: "throttled" as const };

  const user = await queryOne<{ id: number; name: string; email: string; role: Role; password_hash: string; is_active: number }>(
    "SELECT id, name, email, role, password_hash, is_active FROM users WHERE email = ? LIMIT 1",
    [email],
  );
  const valid = await bcrypt.compare(password, user?.password_hash || getDummyHash());
  const ok = Boolean(user && valid && user.is_active);
  await execute("INSERT INTO login_attempts (ip, email, success, created_at) VALUES (?, ?, ?, UTC_TIMESTAMP())", [ip, email, ok ? 1 : 0]);
  if (!ok || !user) return { ok: false as const, reason: "invalid" as const };
  return { ok: true as const, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await execute(
    "INSERT INTO sessions (id, user_id, expires_at, last_seen_at, ip, user_agent, created_at) VALUES (?, ?, ?, UTC_TIMESTAMP(), ?, ?, UTC_TIMESTAMP())",
    [sha256(token), userId, expires, await clientIp(), await userAgent()],
  );
  await execute("UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [userId]);
  // Housekeeping
  await execute("DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP()");
  await execute("DELETE FROM login_attempts WHERE created_at < (UTC_TIMESTAMP() - INTERVAL 30 DAY)");

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_INSECURE !== "1",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

/** Returns the signed-in user for this request (validated against the database), or null. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const row = await queryOne<SessionUser & { expires_at: Date; last_seen_at: Date }>(
    `SELECT u.id, u.name, u.email, u.role, s.expires_at, s.last_seen_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ? AND s.expires_at > UTC_TIMESTAMP() AND u.is_active = 1 LIMIT 1`,
    [sha256(token)],
  );
  if (!row) return null;
  // Sliding expiry: touch at most every 10 minutes.
  if (Date.now() - new Date(row.last_seen_at).getTime() > 10 * 60_000) {
    await execute("UPDATE sessions SET last_seen_at = UTC_TIMESTAMP(), expires_at = (UTC_TIMESTAMP() + INTERVAL ? DAY) WHERE id = ?", [SESSION_DAYS, sha256(token)]);
  }
  return { id: row.id, name: row.name, email: row.email, role: row.role };
});

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await execute("DELETE FROM sessions WHERE id = ?", [sha256(token)]);
  jar.delete(SESSION_COOKIE);
}

export async function destroyUserSessions(userId: number, exceptCurrent = false) {
  if (exceptCurrent) {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    await execute("DELETE FROM sessions WHERE user_id = ? AND id <> ?", [userId, token ? sha256(token) : ""]);
  } else {
    await execute("DELETE FROM sessions WHERE user_id = ?", [userId]);
  }
}

/** Use at the top of every admin page and server action. */
export async function requireUser(role?: Role): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login/");
  if (role === "admin" && user.role !== "admin") redirect("/admin/?error=forbidden");
  return user;
}
