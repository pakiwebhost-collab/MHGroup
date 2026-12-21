// Deploys a release built and tested by GitHub Actions (.github/workflows/cpanel-release.yml) for
// the checked-out commit: downloads it, checks its checksum and commit, unpacks it next to the
// previous release, switches ~/mhgroup-app to it and asks Passenger to restart.
// Usage: node deploy/cpanel.cjs <absolute app folder> <owner/repo> [folder with a local archive]
//
// The repository is private, so the download uses a read-only GitHub token: GITHUB_TOKEN, or the
// file ~/.config/mhgroup-deploy/github-token (create it with permissions 600, outside public_html).
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pipeline } = require("node:stream/promises");

const repository = path.resolve(__dirname, "..");
const [appRoot, githubRepository, localAssets] = process.argv.slice(2);
if (!appRoot || !path.isAbsolute(appRoot)) {
  throw new Error("Pass the absolute path to the Passenger application directory");
}

const releases = path.join(appRoot, "releases");
const currentFile = path.join(appRoot, "current-release");
const lock = path.join(appRoot, ".deploy-lock");
const git = fs.existsSync("/usr/local/cpanel/3rdparty/bin/git") ? "/usr/local/cpanel/3rdparty/bin/git" : "git";
const assetName = "nextjs-linux-x64.tar.gz";
if (!/^[a-z0-9-]+\/[a-z0-9._-]+$/i.test(githubRepository || "")) {
  throw new Error("Pass the GitHub repository as owner/name");
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} ${args[0]} failed (${result.signal || result.status})`);
  }
  return result.stdout;
}

function githubToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  const file = path.join(os.homedir(), ".config", "mhgroup-deploy", "github-token");
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim() : "";
}

const releaseInfo = new Map();
/** Where to download an asset of the release for this commit (private repositories need the API). */
async function assetUrl(commit, name) {
  const token = githubToken();
  if (!token) {
    return { url: `https://github.com/${githubRepository}/releases/download/cpanel-${commit}/${name}`, headers: {} };
  }
  const headers = { Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "cpanel-deploy" };
  if (!releaseInfo.has(commit)) {
    const r = await fetch(`https://api.github.com/repos/${githubRepository}/releases/tags/cpanel-${commit}`, {
      headers: { ...headers, Accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(60_000),
    });
    if (r.status === 401 || r.status === 403) throw new Error("GitHub refused the token. Check it is valid and can read this repository's contents.");
    if (r.status === 404) {
      throw new Error(`Release for ${commit} is missing. Wait for the Build cPanel release workflow for that commit to succeed, then deploy again.`);
    }
    if (!r.ok) throw new Error(`Could not read the release (HTTP ${r.status})`);
    releaseInfo.set(commit, await r.json());
  }
  const asset = releaseInfo.get(commit).assets?.find((a) => a.name === name);
  if (!asset) throw new Error(`The release for ${commit} has no ${name}.`);
  // GitHub answers with a redirect to a signed download link; fetch drops the token on that hop.
  return { url: asset.url, headers: { ...headers, Accept: "application/octet-stream" } };
}

async function getAsset(commit, name) {
  const destination = path.join(lock, name);
  if (localAssets) {
    fs.copyFileSync(path.join(localAssets, name), destination);
    return destination;
  }

  const { url, headers } = await assetUrl(commit, name);
  const stalled = new AbortController();
  const idleTimer = setTimeout(() => stalled.abort(new Error(`Download stalled for ${name}`)), 60_000);
  try {
    const signal = AbortSignal.any([stalled.signal, AbortSignal.timeout(25 * 60_000)]);
    const response = await fetch(url, { headers, signal });
    if (response.status === 404) {
      throw new Error(`Release for ${commit} is missing. Wait for the Build cPanel release workflow for that commit to succeed, then deploy again. (A private repository also needs the GitHub token: see the top of this file.)`);
    }
    if (!response.ok || !response.body) {
      throw new Error(`Could not download ${name} (HTTP ${response.status})`);
    }
    await pipeline(response.body, async function* (chunks) {
      for await (const chunk of chunks) {
        idleTimer.refresh();
        yield chunk;
      }
    }, fs.createWriteStream(destination));
    return destination;
  } finally {
    clearTimeout(idleTimer);
  }
}

async function deploy() {
  fs.mkdirSync(appRoot, { recursive: true });
  try {
    fs.mkdirSync(lock);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    throw new Error(`A deployment is already running or was interrupted. Check ${lock}.`);
  }

  let release;
  let activated = false;
  try {
    fs.mkdirSync(releases, { recursive: true });
    fs.mkdirSync(path.join(appRoot, "tmp"), { recursive: true });
    const previous = fs.existsSync(currentFile) ? fs.readFileSync(currentFile, "utf8").trim() : "";
    const commit = run(git, ["rev-parse", "HEAD"], {
      cwd: repository, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"],
    }).trim();
    if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error("Invalid Git commit ID");

    console.log(`Fetching the prebuilt Linux release for ${commit}`);
    const checksumFile = await getAsset(commit, `${assetName}.sha256`);
    const expected = fs.readFileSync(checksumFile, "utf8").trim().split(/\s+/, 1)[0];
    const archive = await getAsset(commit, assetName);
    const checksum = createHash("sha256");
    for await (const chunk of fs.createReadStream(archive)) checksum.update(chunk);
    if (checksum.digest("hex") !== expected) throw new Error("Release checksum does not match");

    release = fs.mkdtempSync(path.join(releases, `release-${commit.slice(0, 12)}-`));
    run("tar", ["-xzf", archive, "-C", release]);
    if (fs.readFileSync(path.join(release, "RELEASE_COMMIT"), "utf8").trim() !== commit) {
      throw new Error("The archive was built from a different commit");
    }
    for (const requiredFile of ["server.js", ".next/BUILD_ID", ".next/static", "public", "db/schema.sql", "content/cms-seed.json"]) {
      fs.accessSync(path.join(release, requiredFile));
    }

    const entry = path.join(lock, "app.js");
    const nextFile = path.join(lock, "current-release");
    const releaseName = path.basename(release);
    fs.copyFileSync(path.join(repository, "app.js"), entry);
    fs.writeFileSync(nextFile, `${releaseName}\n`);
    fs.renameSync(entry, path.join(appRoot, "app.js"));
    fs.renameSync(nextFile, currentFile);
    activated = true;
    const now = new Date();
    const restart = path.join(appRoot, "tmp", "restart.txt");
    fs.closeSync(fs.openSync(restart, "a"));
    fs.utimesSync(restart, now, now);
    console.log(`Activated ${commit} and requested a Passenger restart`);

    for (const name of fs.readdirSync(releases)) {
      if (!/^release-[0-9a-f]{12}-[a-zA-Z0-9]+$/.test(name) || name === releaseName || name === previous) continue;
      try {
        fs.rmSync(path.join(releases, name), { recursive: true, force: true });
      } catch (error) {
        console.warn(`Could not remove ${name}: ${error.message}`);
      }
    }
  } finally {
    try {
      if (release && !activated) fs.rmSync(release, { recursive: true, force: true });
    } finally {
      fs.rmSync(lock, { recursive: true, force: true });
    }
  }
}

deploy().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
