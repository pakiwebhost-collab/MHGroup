import "server-only";
import { DomUtils, parseDocument } from "htmlparser2";

type ChildNode = ReturnType<typeof parseDocument>["children"][number];
type Element = Extract<ChildNode, { name: string; attribs: Record<string, string> }>;
const render = (n: ChildNode) => DomUtils.getOuterHTML(n);

/**
 * Custom header/footer code from the CMS, split into pieces React can render properly:
 * scripts are loaded with next/script (so they run on the live site), <meta>/<link> go to
 * the document head, and anything else (a <noscript>, a widget's <div>) is output as HTML.
 */
export type CodeNode =
  | { kind: "script"; attrs: Record<string, string>; content: string }
  | { kind: "meta"; attrs: Record<string, string> }
  | { kind: "link"; attrs: Record<string, string> }
  | { kind: "style"; content: string }
  | { kind: "noscript"; html: string }
  | { kind: "html"; html: string };

// Attributes passed through to scripts / meta / link tags. Event handlers (onload=…) are dropped.
const SCRIPT_ATTRS = new Set(["src", "type", "async", "defer", "crossorigin", "integrity", "referrerpolicy", "nomodule", "id"]);
const META_ATTRS = new Set(["name", "content", "property", "http-equiv", "charset", "itemprop"]);
const LINK_ATTRS = new Set(["rel", "href", "as", "type", "crossorigin", "sizes", "hreflang", "media", "title", "integrity", "referrerpolicy"]);

function pick(el: Element, allowed: Set<string>) {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(el.attribs || {})) {
    const key = k.toLowerCase();
    if (allowed.has(key) || key.startsWith("data-")) out[key] = v;
  }
  return out;
}

const text = (el: Element) => DomUtils.textContent(el);

export function parseCustomCode(code: string): CodeNode[] {
  if (!code.trim()) return [];
  const doc = parseDocument(code, { lowerCaseAttributeNames: true, recognizeSelfClosing: true });
  const out: CodeNode[] = [];
  const walk = (nodes: ChildNode[]) => {
    for (const n of nodes) {
      if (n.type === "comment") continue;
      if (n.type === "text") {
        if (n.data.trim()) out.push({ kind: "html", html: n.data });
        continue;
      }
      if (n.type !== "tag" && n.type !== "script" && n.type !== "style") continue;
      const el = n as Element;
      const name = el.name.toLowerCase();
      if (name === "html" || name === "head" || name === "body") walk(el.children);
      else if (name === "script") out.push({ kind: "script", attrs: pick(el, SCRIPT_ATTRS), content: text(el) });
      else if (name === "meta") out.push({ kind: "meta", attrs: pick(el, META_ATTRS) });
      else if (name === "link") out.push({ kind: "link", attrs: pick(el, LINK_ATTRS) });
      else if (name === "style") out.push({ kind: "style", content: text(el) });
      else if (name === "noscript") out.push({ kind: "noscript", html: DomUtils.getInnerHTML(el) });
      else out.push({ kind: "html", html: render(el) });
    }
  };
  walk(doc.children);
  return out;
}

/** Tags the CMS reports back after saving, e.g. "2 scripts, 1 meta tag". */
export function describeCode(code: string): string {
  const nodes = parseCustomCode(code);
  if (!nodes.length) return "empty";
  const counts = new Map<string, number>();
  for (const n of nodes) counts.set(n.kind, (counts.get(n.kind) || 0) + 1);
  const label: Record<string, string> = { script: "script", meta: "meta tag", link: "link tag", style: "style block", noscript: "noscript block", html: "HTML block" };
  return [...counts].map(([k, n]) => `${n} ${label[k]}${n > 1 ? "s" : ""}`).join(", ");
}
