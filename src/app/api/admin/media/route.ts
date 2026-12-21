import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";

// Images for the CMS image picker: recent uploads, then every image already used on a page.
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const [uploads, pages] = await Promise.all([
    query<{ path: string; original_name: string | null }>("SELECT path, original_name FROM media WHERE mime LIKE 'image/%' ORDER BY id DESC LIMIT 300"),
    query<{ banner: string | null; sections: string }>("SELECT banner, sections FROM pages"),
  ]);
  const seen = new Set<string>();
  const images: { url: string; name: string; uploaded: boolean }[] = [];
  for (const u of uploads) {
    if (seen.has(u.path)) continue;
    seen.add(u.path);
    images.push({ url: u.path, name: u.original_name || u.path.split("/").pop()!, uploaded: true });
  }
  for (const p of pages) {
    for (const m of `${p.banner || ""} ${p.sections}`.matchAll(/\/(?:wp-content|media)\/[^"'\s<>\\]+?\.(?:jpe?g|png|webp|gif|avif)/gi)) {
      if (seen.has(m[0])) continue;
      seen.add(m[0]);
      images.push({ url: m[0], name: decodeURIComponent(m[0].split("/").pop()!), uploaded: false });
    }
  }
  return NextResponse.json({ images }, { headers: { "cache-control": "no-store" } });
}
