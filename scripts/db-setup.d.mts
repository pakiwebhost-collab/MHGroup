import type { Connection } from "mysql2/promise";
export function applySchema(conn: Connection, root: string): Promise<string[]>;
export function seedAdmin(conn: Connection, env: Record<string, string | undefined>, log?: (m: string) => void): Promise<number | null>;
export function seedPosts(conn: Connection, root: string, opts?: { adminId?: number | null; force?: boolean; log?: (m: string) => void }): Promise<void>;
export function seedPages(conn: Connection, root: string, opts?: { adminId?: number | null; log?: (m: string) => void }): Promise<void>;
export function setupOnStart(conn: Connection, root: string, env: Record<string, string | undefined>, log?: (m: string) => void): Promise<number>;
