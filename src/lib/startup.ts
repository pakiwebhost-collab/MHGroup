import path from "node:path";
import mysql from "mysql2/promise";
// Shared with `npm run db:migrate` / `npm run db:seed`.
import { setupOnStart } from "../../scripts/db-setup.mjs";

/**
 * Database setup at server start (see src/instrumentation.ts). Files it reads (db/schema.sql,
 * content/…) are resolved from the working directory: the project folder in development, the
 * release folder on the server (the standalone server changes into its own folder).
 * A failure is logged, not thrown, so the site still starts and shows what it can.
 */
export async function runDatabaseSetup() {
  let conn: mysql.Connection | null = null;
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      socketPath: process.env.DB_SOCKET || undefined,
      charset: "utf8mb4",
      timezone: "Z",
      connectTimeout: 15_000,
    });
    const n = await setupOnStart(conn, path.resolve("."), process.env, (m: string) => console.log(`[setup] ${m}`));
    console.log(`[setup] Database ready (${n} tables).`);
  } catch (e) {
    console.error("[setup] Database setup failed:", (e as Error).message);
  } finally {
    await conn?.end().catch(() => {});
  }
}
