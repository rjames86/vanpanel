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
