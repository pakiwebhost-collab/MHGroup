import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { execute } from "./db";

// A relative UPLOAD_DIR is resolved from the working directory. (Not written as process.cwd():
// that makes the standalone build's file tracing copy the whole project into the release.)
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || "storage/uploads");
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const TYPES: Record<string, { ext: string; magic: (b: Buffer) => boolean }> = {
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { ext: "png", magic: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  "image/webp": { ext: "webp", magic: (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP" },
  "image/gif": { ext: "gif", magic: (b) => b.subarray(0, 4).toString("ascii") === "GIF8" },
  "image/avif": { ext: "avif", magic: (b) => b.subarray(4, 12).toString("ascii").startsWith("ftypavi") },
};

export const MIME_BY_EXT: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif" };

/**
 * Validates and stores an uploaded image. The file type is verified from its bytes (not the
 * client-supplied name/type), the name is randomised, and SVG / scripts are rejected.
 * Returns the public URL path (served by /media/[...path]).
 */
export async function saveImageUpload(file: File, userId: number) {
  if (!file || typeof file === "string" || file.size === 0) throw new Error("No file received.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Image is larger than 5 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  const type = Object.entries(TYPES).find(([, t]) => t.magic(buf));
  if (!type) throw new Error("Only JPG, PNG, WebP, GIF or AVIF images are allowed.");
  const [mime, { ext }] = type;
  const now = new Date();
  const sub = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const base = (file.name || "image").replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "image";
  const name = `${base}-${crypto.randomBytes(5).toString("hex")}.${ext}`;
  const dir = path.join(UPLOAD_DIR, sub);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), buf, { mode: 0o644 });
  const url = `/media/${sub}/${name}`;
  await execute("INSERT INTO media (path, original_name, mime, size, uploaded_by) VALUES (?, ?, ?, ?, ?)", [url, (file.name || "").slice(0, 255), mime, buf.length, userId]);
  return url;
}
