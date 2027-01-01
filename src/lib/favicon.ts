import "server-only";
import crypto from "node:crypto";
import path from "node:path";
import sharp from "sharp";
import { SITE_INFO_DEFAULTS, type SiteInfo } from "./cms/site-info";
import { UPLOAD_DIR } from "./uploads";

// The browser-tab icon, made from the image chosen in CMS → Site Info in every size browsers,
// phones and Google ask for.

type Choice = Pick<SiteInfo, "favicon" | "faviconBackground">;
const COLOURS: Record<string, string> = { charcoal: "#232323", red: "#9f1929", white: "#ffffff" };
export const ICON_SIZES = [32, 48, 180, 192, 512];

/** Changes whenever the icon does, so browsers fetch the new one instead of their saved copy. */
export const faviconVersion = (i: Choice) => crypto.createHash("sha256").update(`1|${i.favicon}|${i.faviconBackground}`).digest("hex").slice(0, 10);

export function faviconLinks(i: Choice) {
  const v = faviconVersion(i);
  return {
    icon: [
      { url: `/favicon.ico?v=${v}`, sizes: "48x48", type: "image/x-icon" },
      { url: `/site-icon/48.png?v=${v}`, sizes: "48x48", type: "image/png" },
      { url: `/site-icon/192.png?v=${v}`, sizes: "192x192", type: "image/png" },
    ],
    apple: `/site-icon/180.png?v=${v}`,
  };
}

/** The image's file: a CMS upload (/media/…) or one from the original site (/wp-content/…). */
function fileOf(url: string) {
  const [, root, ...rest] = decodeURIComponent(url).split("/");
  const base = root === "media" ? UPLOAD_DIR : path.resolve("public", "wp-content");
  const file = path.join(base, ...rest);
  if (!file.startsWith(base + path.sep)) throw new Error("Invalid icon path");
  return file;
}

async function draw(i: Choice, size: number) {
  const colour = COLOURS[i.faviconBackground];
  const clear = { r: 0, g: 0, b: 0, alpha: 0 };
  // On a coloured tile the image gets a small margin; on its own it fills the icon.
  const inner = colour ? Math.round(size * 0.8) : size;
  const image = await sharp(fileOf(i.favicon), { density: 300 }).rotate().resize(inner, inner, { fit: "contain", background: clear }).png().toBuffer();
  // Phones round the 180px icon themselves, and need it without transparent corners.
  const radius = size === 180 ? 0 : Math.round(size * 0.18);
  const tile = colour ? [{ input: Buffer.from(`<svg width="${size}" height="${size}"><rect width="100%" height="100%" rx="${radius}" fill="${colour}"/></svg>`) }] : [];
  const canvas = sharp({ create: { width: size, height: size, channels: 4, background: clear } }).composite([...tile, { input: image }]);
  return canvas.png().toBuffer();
}

const cache = new Map<string, Promise<Buffer>>();

/** PNG of the icon. Falls back to the MH mark if the chosen image can't be read. */
export function faviconPng(i: Choice, size: number): Promise<Buffer> {
  const key = `${faviconVersion(i)}-${size}`;
  let png = cache.get(key);
  if (!png) {
    if (cache.size > 30) cache.clear();
    png = draw(i, size).catch((e) => {
      console.error("[favicon]", (e as Error).message);
      cache.delete(key);
      return draw(SITE_INFO_DEFAULTS, size);
    });
    cache.set(key, png);
  }
  return png;
}

/** /favicon.ico: 16, 32 and 48 px versions in one file. */
export async function faviconIco(i: Choice): Promise<Buffer> {
  const sizes = [16, 32, 48];
  const images = await Promise.all(sizes.map((s) => faviconPng(i, s)));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  images.forEach((img, n) => {
    const at = 6 + 16 * n;
    head.writeUInt8(sizes[n], at);
    head.writeUInt8(sizes[n], at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(img.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += img.length;
  });
  return Buffer.concat([head, ...images]);
}

/** Versioned addresses can be kept for good; the plain ones are re-checked hourly. */
export function iconResponse(req: Request, i: Choice, body: Buffer, type: string) {
  const current = new URL(req.url).searchParams.get("v") === faviconVersion(i);
  return new Response(new Uint8Array(body), {
    headers: { "content-type": type, "cache-control": current ? "public, max-age=31536000, immutable" : "public, max-age=3600", "x-content-type-options": "nosniff" },
  });
}
