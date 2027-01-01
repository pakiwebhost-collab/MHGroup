import { getSiteInfo } from "@/lib/cms/site-info";
import { ICON_SIZES, faviconPng, iconResponse } from "@/lib/favicon";

// /site-icon/192.png and the other sizes in ICON_SIZES.
export async function GET(req: Request, ctx: { params: Promise<{ file: string }> }) {
  const size = Number((await ctx.params).file.match(/^(\d+)\.png$/)?.[1]);
  if (!ICON_SIZES.includes(size)) return new Response("Not found", { status: 404 });
  const info = await getSiteInfo();
  return iconResponse(req, info, await faviconPng(info, size), "image/png");
}
