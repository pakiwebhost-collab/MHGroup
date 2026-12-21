import { findInMenu, type Page } from "@/lib/cms/data";
import type { SiteInfo } from "@/lib/cms/site-info";
import { CtaBand } from "./cta-band";
import { PageHero, type Crumb } from "./page-hero";
import { SectionView } from "./sections";

/** Breadcrumbs from the page’s place in the main menu (or just its title). */
export async function pageCrumbs(page: Page): Promise<Crumb[]> {
  const hit = await findInMenu(page.route);
  const self = { label: page.title, href: page.route };
  return hit ? [...hit.trail.map((t) => ({ label: t.label, href: t.href })), { label: hit.item.label, href: page.route }] : [self];
}

/** Renders any CMS page: banner, its sections in order, then the call-to-action band. */
export async function PageView({ page, info, bannerExtra }: { page: Page; info: SiteInfo; bannerExtra?: React.ReactNode }) {
  const b = page.banner;
  return (
    <>
      {b.enabled && (
        <PageHero title={b.title || page.title} eyebrow={b.eyebrow} intro={b.intro} image={b.image || undefined} align={b.align} crumbs={await pageCrumbs(page)}>
          {bannerExtra}
        </PageHero>
      )}
      {page.sections.map((s, i) => (
        <SectionView key={i} section={s} index={i} ctx={{ page, info }} />
      ))}
      {page.showCta && <CtaBand info={info} />}
    </>
  );
}
