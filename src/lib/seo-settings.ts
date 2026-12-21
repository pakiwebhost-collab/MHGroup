import "server-only";
import { unstable_cache } from "next/cache";
import { execute, isDbConfigured, query } from "./db";
import { parseCustomCode, type CodeNode } from "./custom-code";
import { DEFAULT_SEO_SETTINGS, SETTING_KEYS, type SeoSettings, type SettingKey } from "./seo-config";

export const SEO_CACHE_TAG = "seo-settings";

export type SchemaBlock = { id: number; name: string; targets: string[]; json: string };

/** What the public website needs: settings plus the active schema blocks, pre-parsed. */
export type SiteSeo = {
  settings: SeoSettings;
  schemas: SchemaBlock[];
  headNodes: CodeNode[];
  footerNodes: CodeNode[];
};

const EMPTY: SiteSeo = { settings: DEFAULT_SEO_SETTINGS, schemas: [], headNodes: [], footerNodes: [] };

function merge(rows: { setting_key: string; setting_value: string }[]): SeoSettings {
  const out = structuredClone(DEFAULT_SEO_SETTINGS) as Record<SettingKey, unknown>;
  for (const r of rows) {
    if (!(SETTING_KEYS as readonly string[]).includes(r.setting_key)) continue;
    try {
      const v = JSON.parse(r.setting_value);
      if (v && typeof v === "object") out[r.setting_key as SettingKey] = { ...(out[r.setting_key as SettingKey] as object), ...v };
    } catch {
      /* ignore a damaged value; defaults apply */
    }
  }
  return out as SeoSettings;
}

/** Settings as stored (for the CMS forms). */
export async function getSeoSettings(): Promise<{ settings: SeoSettings; updated: Partial<Record<SettingKey, { at: Date; by: string | null }>> }> {
  const rows = await query<{ setting_key: string; setting_value: string; updated_at: Date; by_name: string | null }>(
    "SELECT s.setting_key, s.setting_value, s.updated_at, u.name AS by_name FROM site_settings s LEFT JOIN users u ON u.id = s.updated_by",
  );
  const updated: Partial<Record<SettingKey, { at: Date; by: string | null }>> = {};
  for (const r of rows) updated[r.setting_key as SettingKey] = { at: r.updated_at, by: r.by_name };
  return { settings: merge(rows), updated };
}

export async function saveSeoSetting<K extends SettingKey>(key: K, value: SeoSettings[K], userId: number) {
  await execute(
    "INSERT INTO site_settings (setting_key, setting_value, updated_by, updated_at) VALUES (?, ?, ?, UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by), updated_at = UTC_TIMESTAMP()",
    [key, JSON.stringify(value), userId],
  );
}

async function loadSiteSeo(): Promise<SiteSeo> {
  // Throws when the database is unreachable, so a failure is never cached.
  const rows = await query<{ setting_key: string; setting_value: string }>("SELECT setting_key, setting_value FROM site_settings");
  const settings = merge(rows);
  const schemaRows = await query<{ id: number; name: string; target_paths: string | null; json_ld: string }>(
    "SELECT id, name, target_paths, json_ld FROM schema_markup WHERE is_active = 1 ORDER BY id",
  );
  const schemas = schemaRows.map((r) => ({ id: r.id, name: r.name, targets: (r.target_paths || "").split("\n").filter(Boolean), json: compactJson(r.json_ld) }));
  return {
    settings,
    schemas,
    headNodes: settings.headCode.enabled ? parseCustomCode(settings.headCode.code) : [],
    footerNodes: settings.footerCode.enabled ? parseCustomCode(settings.footerCode.code) : [],
  };
}

function compactJson(s: string) {
  try {
    return JSON.stringify(JSON.parse(s));
  } catch {
    return "";
  }
}

const cachedSiteSeo = unstable_cache(loadSiteSeo, ["site-seo-v1"], { tags: [SEO_CACHE_TAG], revalidate: 3600 });

/** Settings for the public site. Never throws: without a database the site simply runs without them. */
export async function getSiteSeo(): Promise<SiteSeo> {
  if (!isDbConfigured()) return EMPTY;
  try {
    return await cachedSiteSeo();
  } catch (e) {
    console.error("[seo] settings unavailable:", (e as Error).message);
    return EMPTY;
  }
}
