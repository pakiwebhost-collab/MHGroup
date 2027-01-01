import { NextResponse, type NextRequest } from "next/server";
import { GONE_PATHS, SPAM_PATTERN } from "@/lib/gone";
import { getRedirectMap, recordRedirectHit } from "@/lib/redirect-store";
import { normalizePath } from "@/lib/seo-config";

const SESSION_COOKIE = "mh_session";

export async function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // 0. Redirects managed in the CMS (SEO Settings → Redirects). Page visits only (GET/HEAD),
  //    never the CMS itself; the visitor's query string is kept unless the destination has its own.
  if ((req.method === "GET" || req.method === "HEAD") && !pathname.startsWith("/admin") && !pathname.startsWith("/_next")) {
    const hit = (await getRedirectMap()).get(normalizePath(pathname));
    if (hit) {
      recordRedirectHit(hit.id);
      const target = new URL(hit.destination, req.nextUrl.origin);
      if (!target.search && req.nextUrl.search) target.search = req.nextUrl.search;
      return NextResponse.redirect(target, hit.status);
    }
  }

  // 1. Spam URLs from the compromised WordPress site → 410 Gone.
  const withSlash = pathname.endsWith("/") ? pathname : `${pathname}/`;
  if (GONE_PATHS.has(withSlash) || (SPAM_PATTERN.test(pathname) && !pathname.startsWith("/admin"))) {
    return new NextResponse(
      "<!doctype html><title>410 Gone</title><meta name=robots content=noindex><h1>410 – This page has been permanently removed.</h1><p><a href=\"/\">Go to the MH Group homepage</a></p>",
      { status: 410, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex", "cache-control": "public, max-age=86400" } },
    );
  }

  // 2. WordPress search URLs (/?s=term) → site search.
  if (pathname === "/" && searchParams.has("s")) {
    const url = req.nextUrl.clone();
    url.pathname = "/search/";
    url.search = `?q=${encodeURIComponent(searchParams.get("s") || "")}`;
    return NextResponse.redirect(url, 301);
  }

  // 3. Mixed-case legacy URLs (e.g. /MH-Engineering) → lowercase canonical URL.
  if (/[A-Z]/.test(pathname) && !pathname.startsWith("/media/") && !/\.[a-z0-9]+$/i.test(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.toLowerCase();
    return NextResponse.redirect(url, 301);
  }

  // 4. Admin area: cheap cookie check here; the session is fully validated server-side in every admin page/action.
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    if (!req.cookies.get(SESSION_COOKIE)?.value) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login/";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  const res = NextResponse.next();
  if (pathname.startsWith("/admin")) {
    res.headers.set("x-robots-tag", "noindex, nofollow");
    res.headers.set("cache-control", "no-store");
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|wp-content/|media/|site-icon/|favicon.ico|robots.txt|sitemap.xml).*)"],
};
