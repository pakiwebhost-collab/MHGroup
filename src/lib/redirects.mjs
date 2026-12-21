// Permanent (301) redirects for legacy WordPress URLs so old links and search results keep working.
import { businesses } from "./nav-data.mjs";

/** @typedef {{ source: string; destination: string; permanent: boolean }} Redirect */

// WordPress also served child pages under their parents (e.g. /transportation/crane-rental-services/),
// and old posts link to those nested URLs. Send them to the flat URL the site uses.
/** @type {string[]} */
const sectionSlugs = [];
(function collect(/** @type {import("./nav-data.mjs").NavItem[]} */ items) {
  for (const i of items) {
    if (i.children?.length) {
      sectionSlugs.push(i.href.replace(/\//g, ""));
      collect(i.children);
    }
  }
})(businesses);
const sections = sectionSlugs.join("|");

/** @type {Redirect[]} */
export const legacyRedirects = [
  { source: "/home/", destination: "/", permanent: true },
  { source: "/index.php", destination: "/", permanent: true },
  { source: "/feed/", destination: "/blog/", permanent: true },
  { source: "/comments/feed/", destination: "/blog/", permanent: true },
  { source: "/category/:slug*/", destination: "/blog/", permanent: true },
  { source: "/tag/:slug*/", destination: "/blog/", permanent: true },
  { source: "/author/:slug*/", destination: "/blog/", permanent: true },
  { source: "/blog/page/:n(\\d+)/", destination: "/blog/?page=:n", permanent: true },
  { source: "/page/:n(\\d+)/", destination: "/blog/?page=:n", permanent: true },
  { source: "/sitemap_index.xml", destination: "/sitemap.xml", permanent: true },
  { source: "/wp-sitemap.xml", destination: "/sitemap.xml", permanent: true },
  { source: "/page-sitemap.xml", destination: "/sitemap.xml", permanent: true },
  { source: "/post-sitemap.xml", destination: "/sitemap.xml", permanent: true },
  { source: "/author-sitemap.xml", destination: "/sitemap.xml", permanent: true },
  { source: "/elementskit_template-sitemap.xml", destination: "/sitemap.xml", permanent: true },
  { source: "/wp-admin/", destination: "/admin/", permanent: false },
  { source: "/wp-login.php", destination: "/admin/login/", permanent: false },
  { source: "/transportation-at-height/", destination: "/transportation-at-hieght/", permanent: true },
  { source: "/career/", destination: "/contact-us/?subject=Careers", permanent: false },
  { source: "/careers/", destination: "/contact-us/?subject=Careers", permanent: false },
  { source: "/our-team/", destination: "/team/", permanent: true },
  { source: `/:parent(${sections})/:sub(${sections})/:slug/`, destination: "/:slug/", permanent: true },
  { source: `/:parent(${sections})/:slug/`, destination: "/:slug/", permanent: true },
];
