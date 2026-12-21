// Crawls a running site from "/" and reports internal links that return an error status.
// Usage: node scripts/link-audit.mjs [baseUrl]   (default http://localhost:3000)
const base = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const seen = new Map();
const from = new Map();
const queue = ["/"];
const ASSET = /\.(webp|png|jpe?g|svg|ico|css|js|xml|txt|pdf|gif|avif|mp4)(\?|$)/i;

while (queue.length) {
  const batch = queue.splice(0, 8).filter((p) => !seen.has(p));
  await Promise.all(
    batch.map(async (path) => {
      seen.set(path, 0);
      const res = await fetch(base + path, { redirect: "manual" });
      seen.set(path, res.status);
      if (res.status !== 200 || !(res.headers.get("content-type") || "").includes("text/html")) return;
      const html = await res.text();
      for (const m of html.matchAll(/href="([^"#]*)"/g)) {
        let h = m[1].replace(/&amp;/g, "&");
        if (h.startsWith(base)) h = h.slice(base.length) || "/";
        if (!h.startsWith("/") || h.startsWith("//") || h.startsWith("/_next") || h.startsWith("/admin") || ASSET.test(h)) continue;
        h = h.split("?")[0];
        if (!seen.has(h) && !queue.includes(h)) {
          queue.push(h);
          from.set(h, path);
        }
      }
    }),
  );
}

const bad = [...seen].filter(([, s]) => s >= 400);
console.log(`Checked ${seen.size} internal URLs; ${bad.length} broken.`);
for (const [p, s] of bad) console.log(s, p, "<- linked from", from.get(p));
process.exit(bad.length ? 1 : 0);
