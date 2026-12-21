// Seeds the first admin user, imports the migrated WordPress blog posts, and loads the pages and
// menus. Usage: npm run db:seed            (safe to re-run: existing users, posts and pages are kept)
//               npm run db:seed -- --force-posts   (re-import / overwrite migrated posts)
// (A deployed site also does this itself on first start: see src/instrumentation.ts.)
import path from "node:path";
import mysql from "mysql2/promise";
import { loadEnv } from "./env.mjs";
import { seedAdmin, seedPages, seedPosts } from "./db-setup.mjs";

loadEnv();
const root = path.resolve(import.meta.dirname, "..");
const force = process.argv.includes("--force-posts");

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  socketPath: process.env.DB_SOCKET || undefined,
  charset: "utf8mb4",
  timezone: "Z",
});
await conn.query("SET time_zone = '+00:00'"); // column defaults (CURRENT_TIMESTAMP) in UTC, like the app
try {
  const adminId = await seedAdmin(conn, process.env);
  if (adminId === null) process.exitCode = 1;
  await seedPosts(conn, root, { adminId, force });
  await seedPages(conn, root, { adminId });
} finally {
  await conn.end();
}
