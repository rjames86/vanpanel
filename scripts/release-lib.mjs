// Pure helpers for scripts/release.mjs.

export function nextVersion(current, bump) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(current);
  if (!m) throw new Error(`version must look like 1.2.3, got "${current}"`);
  let [major, minor, patch] = m.slice(1).map(Number);
  if (bump === "major") { major += 1; minor = 0; patch = 0; }
  else if (bump === "minor") { minor += 1; patch = 0; }
  else if (bump === "patch") { patch += 1; }
  else throw new Error(`bump must be patch, minor or major, got "${bump}"`);
  return `${major}.${minor}.${patch}`;
}

export function releaseNotes(commitSubjects) {
  const lines = commitSubjects.map((s) => s.trim()).filter(Boolean).map((s) => `- ${s}`);
  return lines.length ? lines.join("\n") : "Maintenance release";
}

/** Human-readable reasons a release must not start; empty when safe. */
export function preflightProblems({ branch, clean, hasOrigin, behind, tagLocal, tagRemote, ghOk }, tag) {
  const problems = [];
  if (branch !== "main") problems.push(`must be on branch main (on ${branch})`);
  if (!clean) problems.push("working tree is not clean");
  if (!hasOrigin) problems.push("no origin remote configured");
  else if (behind > 0) problems.push(`local main is ${behind} commit(s) behind origin/main; pull first`);
  if (tagLocal) problems.push(`tag ${tag} already exists locally`);
  if (tagRemote) problems.push(`tag ${tag} already exists on origin`);
  if (!ghOk) problems.push("gh is missing or not signed in (gh auth status failed)");
  return problems;
}
