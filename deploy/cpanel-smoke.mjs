// Starts a deployed release the way Passenger does (app.js) and checks the real site works:
// database set-up on first start, CMS pages and menus, blog, images, redirects, the CMS sign-in
// and security headers. Used by the release workflow against a throw-away MariaDB.
// Usage: node deploy/cpanel-smoke.mjs <deployed app folder>
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import path from "node:path";
import { setTimeout } from "node:timers/promises";

const port = process.env.CPANEL_SMOKE_PORT || "3100";
const base = `http://127.0.0.1:${port}`;
const probePath = process.env.CPANEL_SMOKE_PATH || "/";
const app = spawn(process.execPath, ["--disable-wasm-trap-handler", path.join(process.argv[2], "app.js")], {
  stdio: "inherit",
  env: { ...process.env, PORT: port },
});
const closed = once(app, "close");

function request(route, init = {}) {
  return fetch(`${base}${route}`, { redirect: "manual", signal: AbortSignal.timeout(30_000), ...init });
}

async function page(route, expect = 200) {
  const r = await request(route);
  assert.equal(r.status, expect, `${route} returned ${r.status}, expected ${expect}`);
  return r;
}

try {
  let first;
  const deadline = Date.now() + 90_000;
  while (!first && Date.now() < deadline) {
    assert.equal(app.exitCode, null, "The standalone server exited before serving requests");
    first = await request(probePath).catch(() => undefined);
    if (!first) await setTimeout(500);
  }
  assert.ok(first, "The standalone server did not start");
  assert.equal(first.status, 200, probePath);
  const home = await first.text();
  assert.ok(home.length > 0, "Expected a nonempty response");

  // The home page and its stylesheet.
  const stylesheet = home.match(/href="(\/_next\/static\/[^"\s]+\.css(?:\?[^"\s]*)?)"/);
  assert.ok(stylesheet, "No stylesheet on the home page");
  await page(stylesheet[1]);

  if (process.env.DB_NAME) {
    // Pages, menus and posts come from the database, loaded on first start.
    assert.match(home, /One Roof for Training/, "Home page content missing (pages not loaded from the database?)");
    assert.match(home, /href="\/about-us\/"/, "Main menu missing");
    const about = await (await page("/about-us/")).text();
    assert.match(about, /Where It All Started/, "About Us content missing");
    await page("/maintenance-services/");
    await page("/contact-us/");
    const blog = await (await page("/blog/")).text();
    const post = blog.match(/href="(\/[a-z0-9-]+\/)"[^>]*>\s*<h[23][^>]*>/)?.[1] || blog.match(/href="(\/(?!blog\/)[a-z0-9-]{20,}\/)"/)?.[1];
    assert.ok(post, "No blog post linked from /blog/");
    await page(post);
    await page("/search/?q=calibration");
    const sitemap = await (await page("/sitemap.xml")).text();
    assert.match(sitemap, /\/pressure-calibration\//, "Sitemap is missing CMS pages");

    // The CMS is behind sign-in; the sign-in page itself works.
    const admin = await page("/admin/", 307);
    assert.match(admin.headers.get("location") || "", /\/admin\/login\//);
    const login = await (await page("/admin/login/")).text();
    assert.match(login, /type="password"/, "CMS sign-in form missing");
  }

  // Image optimisation (sharp) and a public asset.
  const img = await page("/_next/image/?url=%2Fwp-content%2Fuploads%2F2023%2F08%2F1.webp&w=640&q=75");
  assert.match(img.headers.get("content-type") || "", /^image\//, "Image optimisation did not return an image");
  await page("/wp-content/uploads/2023/08/1.webp");

  // The favicon, drawn from the image in CMS → Site Info.
  const icon = home.match(/href="(\/site-icon\/192\.png\?v=\w+)"/);
  assert.ok(icon, "No favicon link on the home page");
  assert.equal((await page(icon[1])).headers.get("content-type"), "image/png");
  assert.equal((await page("/favicon.ico")).headers.get("content-type"), "image/x-icon");

  // SEO plumbing: legacy WordPress redirects and 410 for the removed spam posts.
  await page("/feed/", 308);
  await page("/lolo-casino-osterreich-app-und-mobile-guide/", 410);

  // Security headers.
  const headers = first.headers;
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.ok(headers.get("strict-transport-security"), "HSTS header missing");

  console.log("Verified the standalone server: pages, menus, blog, CMS sign-in, images, redirects and headers");
} finally {
  app.kill();
  await closed;
}
