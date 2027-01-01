import { getSiteInfo } from "@/lib/cms/site-info";
import { faviconIco, iconResponse } from "@/lib/favicon";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const info = await getSiteInfo();
  return iconResponse(req, info, await faviconIco(info), "image/x-icon");
}
