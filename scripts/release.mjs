// Publish a new vanpanel release: npm run release -- <patch|minor|major> [--yes]
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { nextVersion, releaseNotes } from "./release-lib.mjs";

function fail(message) {
  console.error(`release: ${message}`);
  process.exit(1);
}
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: "utf8", ...opts });
const git = (...args) => run("git", args).trim();
const show = (cmd, args) => run(cmd, args, { stdio: "inherit" });

const argv = process.argv.slice(2);
const yes = argv.includes("--yes");
const bump = argv.find((a) => !a.startsWith("--"));
if (!["patch", "minor", "major"].includes(bump)) fail("usage: npm run release -- <patch|minor|major> [--yes]");

const branch = git("rev-parse", "--abbrev-ref", "HEAD");
if (branch !== "main") fail(`must be on branch main (on ${branch})`);
if (git("status", "--porcelain") !== "") fail("working tree is not clean");
if (!git("remote").split("\n").includes("origin")) fail("no origin remote configured");

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const version = nextVersion(pkg.version, bump);
const tag = `v${version}`;
let previous = null;
try {
  previous = git("describe", "--tags", "--abbrev=0");
} catch {}
const subjects = git("log", previous ? `${previous}..HEAD` : "HEAD", "--pretty=format:%s").split("\n");
const notes = releaseNotes(subjects);

console.log(`Release ${pkg.version} -> ${version} (${tag})\nNotes:\n${notes}\n`);
console.log("Will: run tests, typecheck and build; bump package.json; commit and tag; push main with tags; create a GitHub release with dist/vanpanel.js.");
if (!yes) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question("Continue? [y/N] ")).trim().toLowerCase();
  rl.close();
  if (answer !== "y" && answer !== "yes") fail("aborted");
}

show("npm", ["test"]);
show("npm", ["run", "typecheck"]);

// Bump before building: the bundle embeds the package version. Undo the bump if the build fails.
show("npm", ["version", version, "--no-git-tag-version"]);
try {
  show("npm", ["run", "build"]);
} catch (err) {
  show("git", ["checkout", "--", "package.json", "package-lock.json"]);
  throw err;
}
show("git", ["add", "package.json", "package-lock.json"]);
show("git", ["commit", "-m", `Release ${tag}`]);
show("git", ["tag", tag]);
show("git", ["push", "origin", "main", "--follow-tags"]);
show("gh", ["release", "create", tag, "dist/vanpanel.js", "--title", tag, "--notes", notes]);
console.log(`Released ${tag}. Run "npm run fleet" to update the vans.`);
