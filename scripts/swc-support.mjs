// GLIBC 2.28 support for Next.js's compiler (SWC).
//
// The native Linux SWC binary shipped with next@16.5.1 (@next/swc-linux-x64-gnu) needs GLIBC 2.29+
// (pow/log2@GLIBC_2.29, gettid@GLIBC_2.30), so it cannot load on RHEL/AlmaLinux/CloudLinux 8
// (GLIBC 2.28). There, `next build` must use the WebAssembly compiler, @next/swc-wasm-nodejs,
// which is pinned in devDependencies to the same version as next.
//
// Next 16.5.1 only loads that WebAssembly package from node_modules/next/wasm/ (otherwise it tries
// to download it from the npm registry during the build). prepareWasmSwc() copies the installed
// package there, so the build works offline.
//
// Usage: runs automatically before `npm run build` (the "prebuild" script).
//   NEXT_SWC_WASM=1  force the WebAssembly compiler (e.g. to test on any machine)
//   NEXT_SWC_WASM=0  never use it
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** GLIBC version of the running system ("2.28"), or null on non-glibc systems. */
export function glibcVersion() {
  if (process.platform !== "linux") return null;
  const v = process.report?.getReport?.().header?.glibcVersionRuntime;
  return v ? String(v) : null;
}

/** True when Next's native SWC binary can't run here and the WebAssembly build must be used. */
export function needsWasmSwc() {
  if (process.env.NEXT_SWC_WASM === "1") return true;
  if (process.env.NEXT_SWC_WASM === "0") return false;
  const v = glibcVersion();
  if (!v) return false; // Windows, macOS, musl: Next's own detection works
  const [major, minor] = v.split(".").map(Number);
  return major < 2 || (major === 2 && minor < 29);
}

/** Copies @next/swc-wasm-nodejs to the folder Next 16.5.1 loads it from. */
export function prepareWasmSwc(root = process.cwd()) {
  const nm = path.join(root, "node_modules");
  const src = path.join(nm, "@next", "swc-wasm-nodejs");
  const dest = path.join(nm, "next", "wasm", "@next", "swc-wasm-nodejs");
  const read = (p) => JSON.parse(fs.readFileSync(path.join(p, "package.json"), "utf8")).version;
  if (!fs.existsSync(src)) {
    throw new Error("@next/swc-wasm-nodejs is not installed. Run `npm ci` (devDependencies are needed to build).");
  }
  const want = read(path.join(nm, "next"));
  if (read(src) !== want) {
    throw new Error(`@next/swc-wasm-nodejs ${read(src)} does not match next ${want}. Keep them on the same version.`);
  }
  // (an interrupted download by Next can leave an empty folder here, so check the files)
  if (fs.existsSync(path.join(dest, "wasm.js")) && fs.existsSync(path.join(dest, "package.json")) && read(dest) === want) return { copied: false, dest };
  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(src, dest, { recursive: true });
  return { copied: true, dest };
}

// CLI: `node scripts/swc-support.mjs` (wired to "prebuild")
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const glibc = glibcVersion();
  if (needsWasmSwc()) {
    const { copied } = prepareWasmSwc(root);
    console.log(`[swc] ${glibc ? `GLIBC ${glibc}: ` : ""}using the WebAssembly compiler for next build${copied ? " (prepared)" : ""}.`);
  } else {
    console.log(`[swc] ${glibc ? `GLIBC ${glibc}: ` : ""}native compiler supported.`);
  }
}
