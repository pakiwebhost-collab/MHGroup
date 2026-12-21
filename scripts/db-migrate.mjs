// Creates any missing database tables.  Usage: npm run db:migrate
// (A deployed site also does this itself when it starts: see src/instrumentation.ts.)
import path from "node:path";
import mysql from "mysql2/promise";
import { loadEnv } from "./env.mjs";
import { applySchema } from "./db-setup.mjs";

loadEnv();
const root = path.resolve(import.meta.dirname, "..");

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  socketPath: process.env.DB_SOCKET || undefined,
  charset: "utf8mb4",
});
try {
  const tables = await applySchema(conn, root);
  console.log("✔ Schema applied. Tables:", tables.join(", "));
} catch (e) {
  console.error(`✖ ${e.message}`);
  process.exitCode = 1;
} finally {
  await conn.end();
}
