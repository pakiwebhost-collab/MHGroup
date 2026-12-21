// Creates / updates the database tables.  Usage: npm run db:migrate
import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import { loadEnv } from "./env.mjs";

loadEnv();
const root = path.resolve(import.meta.dirname, "..");
const sql = fs.readFileSync(path.join(root, "db", "schema.sql"), "utf8");

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  socketPath: process.env.DB_SOCKET || undefined,
  multipleStatements: true,
  charset: "utf8mb4",
});
// Run one statement at a time. Tables that already exist are left as they are (some MariaDB
// versions report "already exists" even for CREATE TABLE IF NOT EXISTS).
const statements = sql
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n")
  .split(/;\s*\n/)
  .map((s) => s.trim())
  .filter(Boolean);
for (const stmt of statements) {
  try {
    await conn.query(stmt);
  } catch (e) {
    if (e.code !== "ER_TABLE_EXISTS_ERROR") throw e;
  }
}
const [tables] = await conn.query("SHOW TABLES");
const have = new Set(tables.map((t) => String(Object.values(t)[0])));
const expected = [...sql.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)/g)].map((m) => m[1]);
const missing = expected.filter((t) => !have.has(t));
if (missing.length) {
  console.error(`✖ Missing tables: ${missing.join(", ")}. The database reports them as existing but they cannot be read (a damaged table). Run DROP TABLE IF EXISTS on each, then migrate again.`);
  process.exit(1);
}
console.log("✔ Schema applied. Tables:", [...have].join(", "));
await conn.end();
