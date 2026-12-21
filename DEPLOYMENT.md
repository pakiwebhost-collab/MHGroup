# Deploying to cPanel (Node.js / Phusion Passenger)

## Before you start: the old site is compromised

The live WordPress site has been injected with gambling/casino spam posts (1xBet and others, published from 29 Nov 2026 onwards). Treat that WordPress install, its admin passwords and its database user as compromised:

- Do **not** copy WordPress files, plugins or the old database into the new site. The new site needs none of them.
- After switching over, **change the cPanel password, all FTP and database passwords, and the email account passwords.** Then remove the old WordPress files (keep an offline backup).
- The new site already returns `410 Gone` for the spam URLs, so search engines will drop them.

## Recommended: GitHub releases with "Deploy HEAD Commit"

The site is built and tested on GitHub, not on the server. Every push to `main` runs **Build cPanel release** (`.github/workflows/cpanel-release.yml`):

1. Lint, typecheck, and a self-contained production build on Linux.
2. The packaged site is started on **AlmaLinux 8.10 with GLIBC 2.28, Node.js 22.23.4 and the 8 GiB memory limit**, against a throw-away **MariaDB 10.11**. The smoke test (`deploy/cpanel-smoke.mjs`) checks that the database is set up, then checks the pages, menus, blog, CMS sign-in, image resizing, redirects, the 410 spam pages and the security headers.
3. Only then is the archive published as a (private) release for that exact commit.

On the server, cPanel's **Deploy HEAD Commit** runs `deploy/cpanel.cjs` (via `.cpanel.yml`): it downloads that release, checks its checksum and commit, unpacks it into `~/mhgroup-app/releases/`, switches the live site to it (keeping the previous one), and restarts Passenger. Nothing is compiled on the server, and no terminal commands are needed: on start the site creates any missing database tables, the first admin account, and, for a brand-new site, loads the original pages, menus and blog posts (`src/instrumentation.ts`).

### One-time setup

1. **GitHub → repository Settings → Secrets and variables → Actions → Variables:** add `SITE_URL` = `https://mhgroup.com.pk` (used for canonical links and the sitemap).
2. **A read-only download token** (the repository is private): GitHub → your profile → Settings → Developer settings → **Fine-grained tokens** → Generate. Repository access: *Only select repositories* → `MHGroup`; Permissions → Repository → **Contents: Read-only**; pick an expiry and renew it before it ends. On the server, in File Manager (with hidden files shown), create the file `/home/<account>/.config/mhgroup-deploy/github-token` containing only the token, and set its permissions to **600**. It stays outside `public_html` and every release.
3. **Database:** cPanel → **MySQL® Databases**: create a database and a user with a strong password, and add the user to the database with **All Privileges**.
4. **Clone the repository:** cPanel → **SSH Access → Manage SSH Keys**: generate a key, then add its public key in GitHub → repository **Settings → Deploy keys** (read-only). Then cPanel → **Git™ Version Control → Create**: Clone URL `git@github.com:pakiwebhost-collab/MHGroup.git`, Repository Path `repositories/MHGroup`. Check the branch is `main`.
5. **Wait for the release:** in GitHub → **Actions**, the *Build cPanel release* run for the latest commit must be green (about 10 minutes).
6. **Deploy:** Git Version Control → **Manage → Pull or Deploy → Update from Remote**, then **Deploy HEAD Commit**. This creates `~/mhgroup-app`.
7. **Register the app:** cPanel → **Software → Application Manager → Register Application**: your domain, base URL `/`, Application Path `mhgroup-app`, environment **Production**. Add these environment variables:

   | Variable | Value |
   |---|---|
   | `DB_HOST` | `localhost` |
   | `DB_PORT` | `3306` |
   | `DB_NAME` / `DB_USER` / `DB_PASSWORD` | from step 3 |
   | `ADMIN_EMAIL` / `ADMIN_PASSWORD` | the first CMS administrator (password 12+ characters). Remove `ADMIN_PASSWORD` after the first sign-in. |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `CONTACT_TO` | see “Email for the contact form” below |
   | `NODE_OPTIONS` | `--disable-wasm-trap-handler` |
   | `UPLOAD_DIR` (optional) | an absolute path for CMS uploads. Default: `/home/<account>/mhgroup-app/storage/uploads`, which survives deployments. |

8. **Check the live site:** the home page, a service page, the blog, `/admin/` sign-in, and saving a change in the CMS.

If you used the older method below before, move the CMS uploads from the old app's `storage/uploads` into `~/mhgroup-app/storage/uploads` (or point `UPLOAD_DIR` at them). The database stays as it is.

### Updating the site

Code changes: push to `main`, wait for the green *Build cPanel release* run for that commit, then **Update from Remote → Deploy HEAD Commit**. Content changes (pages, menus, posts, SEO settings) are made in the CMS and need no deployment.

To undo a code change, push a revert commit and deploy it the same way. Database tables are only ever added, never changed, so older code keeps working with the database.

### If something goes wrong

- **Deploy says the release is missing:** the workflow for that commit hasn't finished or failed (GitHub → Actions), or the token in step 2 is missing, expired or lacks access.
- **Deploy log:** File Manager, hidden files shown: `/home/<account>/.cpanel/logs/vc_*_git_deploy.log` (and `user_task_runner.log` if the task seems stuck).
- **“A deployment is already running”:** wait for it to end; if a previous deploy was interrupted, delete `~/mhgroup-app/.deploy-lock` and deploy again.
- **Site shows an error after deploying:** Application Manager and the app's `logs/` for start-up errors. A database problem is logged as `[setup] Database setup failed: …`; check the `DB_*` variables.
- Check that GitHub's commit (HEAD) matches **Last Deployed SHA** in Git Version Control.

## Alternative: build on the server

The original method, kept for reference: upload the code, install and build on the server, start `server.js`. Use the method above instead unless it isn't possible.

## Server compatibility: GLIBC 2.28

This project is set up to run on a server with **GLIBC 2.28** (RHEL, AlmaLinux, Rocky or CloudLinux 8, which is typical for cPanel). Leave GLIBC as it is. Check the server with `ldd --version`.

| Component | Needs | Status on GLIBC 2.28 |
| --- | --- | --- |
| Node.js 22 / 24 (official and cPanel builds) | GLIBC 2.28 | ✅ |
| sharp 0.35.6 + libvips 8.18 (image optimisation) | GLIBC 2.28, libstdc++ GLIBCXX 3.4.22 | ✅ (RHEL 8 ships 3.4.25) |
| Next.js image-optimisation worker | GLIBC 2.28 | ✅ |
| Tailwind CSS, lightningcss (build only) | GLIBC 2.14 | ✅ |
| mysql2, bcryptjs, nodemailer, sanitize-html | none (pure JavaScript) | ✅ |
| Next.js native compiler, SWC (build only) | **GLIBC 2.29+** | ❌, so the **WebAssembly compiler is used automatically** |

How the SWC limitation is handled:
- **Runtime needs no compiler.** The config is plain JavaScript (`next.config.mjs`), so `npm start` never loads SWC.
- **`npm run build` detects GLIBC < 2.29** and uses `@next/swc-wasm-nodejs`, pinned to the same version as `next`. No internet download is needed. The build is slower, roughly 1 to 3 minutes. You can ignore the warning *"experimental.useWasmBinary is not an option for supported platform linux/x64"*: the log line `✓ useWasmBinary` confirms the WebAssembly compiler is in use.
- **Use `next dev` on your own computer, not on the server.** It relies on the native compiler.
- **Keep `next` and `@next/swc-wasm-nodejs` on the same version** whenever either changes. The build refuses to run if they differ.

`.npmrc` sets `engine-strict=true`, so `npm ci` stops with a clear error if the app is set to an unsupported Node.js version.

## 1. Create the database

In cPanel go to **MySQL® Databases**:

1. Create a database (for example `cpuser_mhweb`).
2. Create a user with a strong password.
3. Add the user to the database with **All Privileges**.

## 2. Upload the code

Upload the project folder, for example to `/home/cpuser/mhgroup-app`, using Git or File Manager/SFTP. Leave out `node_modules`, `.next`, `storage` and any `.env*` file **except** `.env.example`. The folder must not be inside `public_html`.

## 3. Create the Node.js app

Open **Setup Node.js App** and choose **Create Application**:

| Field | Value |
| --- | --- |
| Node.js version | **22** (22.12 or newer) or **24**. Not 18 or 20 (too old for the dependencies), and nothing newer than 24 (needs GLIBC 2.34) |
| Application mode | Production |
| Application root | `mhgroup-app` |
| Application URL | `mhgroup.com.pk` |
| Application startup file | `server.js` |

Under **Environment variables**, add everything from `.env.example`, filled in. Alternatively, create `/home/cpuser/mhgroup-app/.env` with the same values. At minimum, set:

- `NEXT_PUBLIC_SITE_URL=https://mhgroup.com.pk`
- `DB_HOST=localhost`, `DB_USER`, `DB_PASSWORD` and `DB_NAME` from step 1
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters), for the first login only
- `UPLOAD_DIR=/home/cpuser/mhgroup-data/uploads`, which must be **outside** the app folder so it survives redeploys
- the `SMTP_*` variables and `CONTACT_TO` (see step 6)

> `NEXT_PUBLIC_SITE_URL` is baked in at build time. If you change it, rebuild.

## 4. Install, build, set up the DB

Copy the "Enter to the virtual environment" command shown at the top of the app page, run it in cPanel **Terminal** (or over SSH), then:

```bash
npm ci
npm run build          # production build (Webpack). On GLIBC 2.28 this prints
                       # "[swc] GLIBC 2.28: using the WebAssembly compiler"; it takes a few minutes
npm run db:migrate     # creates the tables
npm run db:seed        # creates the admin account, imports the 40 legacy blog posts,
                       # and loads every page and menu (first time only)
```

Then click **Restart** on the app page. After the first successful login at `/admin/`, remove `ADMIN_PASSWORD` from the environment.

> On low-memory shared hosting the build can be killed. The WebAssembly compiler uses more memory than the native one. If that happens, run `npm run build` on your own computer with the same `NEXT_PUBLIC_SITE_URL`, and upload the resulting `.next` folder together with the code. The build output is the same on every platform. Still run `npm ci` on the server, so it gets the Linux builds of sharp and the other native packages.
>
> If images fail to load and the logs mention `sharp`, set `NEXT_IMAGE_UNOPTIMIZED=1` and restart.

## 5. HTTPS and the domain

- Enable AutoSSL (or Let's Encrypt) for the domain. The site sends HSTS, so it must be served over HTTPS. Session cookies are `Secure` in production.
- If the domain's document root still holds the old WordPress `.htaccess` or `index.php`, move them away so Passenger handles every request.

## 6. Email for the contact form

Create a mailbox in cPanel → **Email Accounts** (for example `no-reply@mhgroup.com.pk`), then set:

```
SMTP_HOST=mail.mhgroup.com.pk
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=no-reply@mhgroup.com.pk
SMTP_PASSWORD=...
SMTP_FROM="MH Group Website <no-reply@mhgroup.com.pk>"
CONTACT_TO=info@mhgroup.com.pk
```

Every enquiry is saved in **CMS → Enquiries** even if email fails. Each enquiry shows whether its notification was sent.

## 7. After go-live

- In **CMS → SEO Settings → Tracking & Verification**, add the Google Search Console verification code (and GA4 / Tag Manager / Meta Pixel IDs if you use them). Then verify the property in Search Console and submit `https://mhgroup.com.pk/sitemap.xml`. Use the Removals tool for any spam URLs that are still listed.
- Back up both the **database** and the **`UPLOAD_DIR` folder**. Those hold everything the CMS manages.
- To deploy an update: upload the code, run `npm ci && npm run build && npm run db:migrate` in the virtual environment, then click **Restart**. `db:migrate` only adds missing tables (for example the SEO Settings tables) and never changes existing data.

## Staging copy

On a staging subdomain, set `ROBOTS_DISALLOW_ALL=1` and `NEXT_PUBLIC_SITE_URL=https://staging.example.com`. This stops search engines from indexing the copy.
