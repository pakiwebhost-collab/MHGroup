import sanitizeHtml from "sanitize-html";
import { sanitizeOptions } from "./sanitize-options.mjs";

export function sanitizeRichText(html: string) {
  return sanitizeHtml(html || "", sanitizeOptions).trim();
}

export function plainText(html: string) {
  return sanitizeHtml(html || "", { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, " ").trim();
}
