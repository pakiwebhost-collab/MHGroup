// Passenger entry point for the cPanel deployment (Application Manager → Application Path:
// mhgroup-app). Starts the release that deploy/cpanel.cjs activated. For a plain `npm run build`
// on a server, server.js is the entry point instead.
const { readFileSync } = require("node:fs");
const path = require("node:path");

// CMS uploads must survive deployments: keep them in the app folder (outside every release),
// or wherever UPLOAD_DIR points (an absolute path, set in Application Manager).
if (!process.env.UPLOAD_DIR) {
  process.env.UPLOAD_DIR = path.join(__dirname, "storage", "uploads");
} else if (!path.isAbsolute(process.env.UPLOAD_DIR)) {
  throw new Error("UPLOAD_DIR must be an absolute path when configured in cPanel Application Manager");
}

const releaseName = readFileSync(path.join(__dirname, "current-release"), "utf8").trim();
if (!/^release-[0-9a-f]{12}-[a-zA-Z0-9]+$/.test(releaseName)) {
  throw new Error("Invalid cPanel release name");
}

process.env.NODE_ENV = "production";
// Passenger intercepts the first HTTP listener in this process.
process.env.HOSTNAME = "127.0.0.1";
require(path.join(__dirname, "releases", releaseName, "server.js"));
