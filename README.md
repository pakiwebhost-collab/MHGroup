# MH Group website

The website for MH Group, Pakistan (mhgroup.com.pk). It replaces the old WordPress/Elementor site, keeps the same URLs, content and branding, and adds a CMS for the blog, the team page and contact enquiries.

**Runs on:** Node.js 22.12+ or 24, on Linux with GLIBC 2.28 or newer. See [DEPLOYMENT.md](DEPLOYMENT.md#server-compatibility-glibc-228).

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Lucide, Motion, MariaDB (mysql2), TipTap and nodemailer.

## Local development

```bash
npm install
cp .env.example .env.local        # then fill in the DB_* and ADMIN_* values
npm run db:migrate                # creates the tables (safe to re-run)
npm run db:seed                   # creates the first admin, imports the 40 legacy blog posts, and loads all pages and menus
npm run dev                       # http://localhost:3000, CMS at /admin/
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` | Production build (Webpack). On GLIBC < 2.29 servers it switches to Next's WebAssembly compiler automatically (`scripts/swc-support.mjs`) |
| `npm start` | Runs `server.js`, the production server (also the cPanel/Passenger entry point) |
| `npm run typecheck` / `npm run lint` | Checks types / lints |
| `npm run db:migrate` | Applies `db/schema.sql` |
| `npm run db:seed [-- --force-posts]` | Creates the first admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD`, imports `content/posts`, and loads pages and menus from `content/cms-seed.json` (only while the pages table is empty) |
| `npm run cms:build-seed` | Developers only: rebuilds `content/cms-seed.json` from the scraped WordPress content (`content/pages`) |
| `npm run scrape` | Re-scrapes pages and posts from the live WordPress REST API into `content/` (one-off migration tool) |
| `node scripts/link-audit.mjs [url]` | Crawls a running site and lists broken internal links |

## How it fits together

- **Every page is in the database and edited in CMS → Pages** (`pages` table). A page is a banner, an ordered list of **sections** and SEO settings. The section types (content blocks with sidebar, video hero, cards, numbers, text and image, story, projects, industries, FAQ, flip cards, gallery, businesses, latest posts, offices, contact form, team, call to action) are defined once in `src/lib/cms/fields.ts`. That definition drives the CMS form, the server-side clean-up (`src/lib/cms/clean.ts`, rich text sanitised) and the website components (`src/components/site/sections.tsx`). Pages render through `src/app/(site)/[slug]/page.tsx` (home at `/`, the blog listing at `/blog/`).
- **Menus are in the database and edited in CMS → Menus** (`menus`, `menu_items`): the main navigation (any depth up to 4, arranged by drag and drop or arrows, with a “wide menu” option that shows every link in balanced columns: `src/lib/mega-layout.ts`) and the two footer columns. Breadcrumbs and page sidebars follow the main menu. A menu item linked to a page follows it when its address changes; draft pages are hidden from menus.
- **Site Info** (CMS → Site Info, administrators): company name, logo, favicon (drawn in every size by `src/lib/favicon.ts`), phones, email, hours, offices, map, social links, footer text and the call-to-action band. Defaults are in `src/lib/cms/site-info.ts`.
- Changing a page’s address creates a 301 redirect from the old one automatically. Saving pages, menus or Site Info refreshes the whole site straight away (cache tag `cms`).
- The original scraped content (`content/pages/*.json`) is only used to build `content/cms-seed.json`; `src/lib/nav-data.mjs` is kept for the legacy WordPress redirects.
- **Blog posts, team members, enquiries and users** are stored in MariaDB and managed at `/admin/`.
- **Images** from the old site are kept under `public/wp-content/uploads/...` with their original paths. New uploads go to `UPLOAD_DIR` and are served from `/media/...`.
- **SEO:**
  - Yoast titles, descriptions and canonicals are preserved.
  - Legacy WordPress URLs are redirected (`src/lib/redirects.mjs`).
  - The spam posts injected into the old site return **410 Gone** (`src/lib/gone.ts`).
  - The sitemap is at `/sitemap.xml`. Pages with an active CMS redirect are left out of it.
- **SEO Settings** (`/admin/seo/`, administrators only) manage, without code changes:
  - **Redirects (301/302).** Stored in the `redirects` table and applied in `src/proxy.ts` before a page is served. The list is cached in memory for 15 seconds (`src/lib/redirect-store.ts`). Loops, the home page and CMS/system paths are refused.
  - **Schema markup.** Custom JSON-LD blocks (`schema_markup` table) for every page or chosen paths, plus a switch for the built-in Organization/WebSite/LocalBusiness schema.
  - **Tracking and verification.** Google Analytics 4, Google Tag Manager, Meta Pixel, and Google Search Console/Bing verification meta tags.
  - **Header and footer code.** Parsed with htmlparser2 (`src/lib/custom-code.ts`) and rendered with `next/script`, so it actually runs.
  - Settings live in `site_settings`. The site reads them through a cached loader (`src/lib/seo-settings.ts`). Saving clears that cache and refreshes every page, so changes are live straight away.
  - Third-party code is only added to public pages (`src/app/(site)/layout.tsx`), never to the CMS.

- **Deployment** (cPanel VPS): GitHub Actions builds and tests each commit (`.github/workflows/cpanel-release.yml`); cPanel’s “Deploy HEAD Commit” installs it (`.cpanel.yml`, `deploy/cpanel.cjs`, Passenger entry `app.js`). On start the site creates missing tables and, on a new site, loads the original content (`src/instrumentation.ts`, `scripts/db-setup.mjs`).

See [DEPLOYMENT.md](DEPLOYMENT.md) for going live on cPanel.
