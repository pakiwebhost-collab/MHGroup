import "server-only";
import { execute, isDbConfigured, query } from "./db";

/**
 * Redirects managed in the CMS (SEO Settings → Redirects), read by the proxy on every request.
 * The list is kept in memory and re-read from the database at most every 15 seconds, so a
 * change in the CMS is live within 15 seconds without a database query per visit.
 */
export type ActiveRedirect = { id: number; destination: string; status: number };

const TTL_MS = 15_000;
let cache: { at: number; map: Map<string, ActiveRedirect> } | null = null;
let loading: Promise<Map<string, ActiveRedirect>> | null = null;

async function load(): Promise<Map<string, ActiveRedirect>> {
  const rows = await query<{ id: number; source_path: string; destination: string; status_code: number }>(
    "SELECT id, source_path, destination, status_code FROM redirects WHERE is_active = 1",
  );
  return new Map(rows.map((r) => [r.source_path, { id: r.id, destination: r.destination, status: r.status_code === 302 ? 302 : 301 }]));
}

export async function getRedirectMap(): Promise<Map<string, ActiveRedirect>> {
  if (!isDbConfigured()) return new Map();
  if (cache && Date.now() - cache.at < TTL_MS) return cache.map;
  loading ??= load()
    .then((map) => {
      cache = { at: Date.now(), map };
      return map;
    })
    .catch((e) => {
      console.error("[redirects] could not load:", (e as Error).message);
      // Keep serving the last good list; try again after the TTL.
      const map = cache?.map ?? new Map<string, ActiveRedirect>();
      cache = { at: Date.now(), map };
      return map;
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

/** Counts a use of the redirect (fire and forget; never delays the visitor). */
export function recordRedirectHit(id: number) {
  execute("UPDATE redirects SET hits = hits + 1, last_hit_at = UTC_TIMESTAMP(), updated_at = updated_at WHERE id = ?", [id]).catch(() => {});
}
