// Runs once when the server starts, before it handles requests (Next.js instrumentation hook).
// On a deployed site this creates any missing database tables, the first admin account, and,
// on a brand-new site, loads the original pages, menus and blog posts: no terminal commands
// are needed on the server. Safe to repeat; set DB_AUTO_SETUP=0 to switch it off.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.DB_AUTO_SETUP === "0" || !process.env.DB_NAME) return;
  const { runDatabaseSetup } = await import("./lib/startup");
  await runDatabaseSetup();
}
