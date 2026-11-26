// Publish a new vanpanel release: npm run release -- <patch|minor|major> [--yes]
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { nextVersion, preflightProblems, releaseNotes } from "./release-lib.mjs";

function fail(message) {
  console.error(`release: ${message}`);
  process.exit(1);
}
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: "utf8", ...opts });
const quiet = { stdio: ["ignore", "pipe", "ignore"] };
const git = (...args) => run("git", args, quiet).trim();
const show = (cmd, args) => run(cmd, args, { stdio: "inherit" });
const succeeds = (cmd, args) => {
  try {
    run(cmd, args, quiet);
    return true;
  } catch {
    return false;
  }
};

const argv = process.argv.slice(2);
const yes = argv.includes("--yes");
const bump = argv.find((a) => !a.startsWith("--"));
if (!["patch", "minor", "major"].includes(bump)) fail("usage: npm run release -- <patch|minor|major> [--yes]");

// Preflight: nothing is changed until every check passes.
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const version = nextVersion(pkg.version, bump);
const tag = `v${version}`;

const branch = git("rev-parse", "--abbrev-ref", "HEAD");
const hasOrigin = git("remote").split("\n").includes("origin");
let behind = 0;
let tagRemote = false;
if (hasOrigin) {
  if (!succeeds("git", ["fetch", "origin"])) fail("git fetch origin failed");
  if (succeeds("git", ["rev-parse", "--verify", "--quiet", "refs/remotes/origin/main"])) {
    behind = Number(git("rev-list", "--count", "main..origin/main"));
  }
  try {
    tagRemote = git("ls-remote", "--tags", "origin", tag) !== "";
  } catch {
    fail("git ls-remote origin failed (network?)");
  }
}
const problems = preflightProblems(
  {
    branch,
    clean: git("status", "--porcelain") === "",
    hasOrigin,
    behind,
    tagLocal: succeeds("git", ["rev-parse", "--verify", "--quiet", `refs/tags/${tag}`]),
    tagRemote,
    ghOk: succeeds("gh", ["auth", "status"]),
  },
  tag,
);
if (problems.length) fail(`cannot release:\n  - ${problems.join("\n  - ")}`);

// Notes: commits since the previous tag (all commits for the first release), minus release commits.
let previous = null;
try {
  previous = git("describe", "--tags", "--abbrev=0");
} catch {}
const subjects = git("log", previous ? `${previous}..HEAD` : "HEAD", "--pretty=format:%s")
  .split("\n")
  .filter((s) => !/^Release v\d/.test(s));
const notes = releaseNotes(subjects);

console.log(`Release ${pkg.version} -> ${version} (${tag})\nNotes:\n${notes}\n`);
console.log("Will: run tests, typecheck and build; bump package.json; commit and tag; push main and the tag; create a GitHub release with dist/vanpanel.js.");
if (!yes) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question("Continue? [y/N] ")).trim().toLowerCase();
  rl.close();
  if (answer !== "y" && answer !== "yes") fail("aborted");
}

show("npm", ["test"]);
show("npm", ["run", "typecheck"]);

// Bump before building: the bundle embeds the package version. Undo the bump if anything fails before the commit exists.
const undoBump = () => show("git", ["restore", "--staged", "--worktree", "--source=HEAD", "--", "package.json", "package-lock.json"]);
show("npm", ["version", version, "--no-git-tag-version"]);
try {
  show("npm", ["run", "build"]);
  show("git", ["add", "package.json", "package-lock.json"]);
  show("git", ["commit", "-m", `Release ${tag}`]);
} catch (err) {
  undoBump();
  throw err;
}
show("git", ["tag", "-a", tag, "-m", tag]);

const finishCmd = `gh release create ${tag} dist/vanpanel.js --verify-tag --title ${tag}`;
try {
  show("git", ["push", "origin", "main"]);
} catch {
  fail(`push of main failed. Left: local release commit and tag ${tag}; nothing pushed. Finish with: git push origin main && git push origin ${tag} && ${finishCmd}`);
}
try {
  show("git", ["push", "origin", tag]);
} catch {
  fail(`push of tag failed. Left: release commit pushed to origin/main; tag ${tag} exists only locally. Finish with: git push origin ${tag} && ${finishCmd}`);
}
try {
  show("gh", ["release", "create", tag, "dist/vanpanel.js", "--verify-tag", "--title", tag, "--notes", notes]);
} catch {
  fail(`Release commit and tag ${tag} are pushed but the GitHub release was not created. Finish with: ${finishCmd}`);
}
console.log(`Released ${tag}. Each van will show the update in its own Settings.`);
