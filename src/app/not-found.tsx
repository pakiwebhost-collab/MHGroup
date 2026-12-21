import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { NotFoundContent } from "@/components/site/not-found-content";
import { getMenu } from "@/lib/cms/data";
import { getSiteInfo } from "@/lib/cms/site-info";

export const metadata = { title: "Page not found", robots: { index: false } };

// Used for URLs that match no route. Pages inside the (site) group use (site)/not-found.tsx,
// which is rendered inside the site layout and so must not add its own header and footer.
export default async function NotFound() {
  const [menu, info] = await Promise.all([getMenu("main"), getSiteInfo()]);
  return (
    <>
      <SiteHeader menu={menu} info={info} />
      <main id="main" className="flex-1">
        <NotFoundContent />
      </main>
      <SiteFooter info={info} />
    </>
  );
}
