import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs without types
import { nextVersion, preflightProblems, releaseNotes } from "../scripts/release-lib.mjs";

describe("nextVersion", () => {
  it.each([
    ["0.1.0", "patch", "0.1.1"],
    ["0.1.9", "minor", "0.2.0"],
    ["1.4.7", "major", "2.0.0"],
    ["0.9.9", "patch", "0.9.10"],
  ])("%s + %s = %s", (cur, bump, out) => expect(nextVersion(cur, bump)).toBe(out));
  it("rejects bad input", () => {
    expect(() => nextVersion("1.2", "patch")).toThrow();
    expect(() => nextVersion("1.2.3", "huge")).toThrow();
  });
});

describe("releaseNotes", () => {
  it("makes a bullet list", () => expect(releaseNotes(["Add tank card", "Fix ring"])).toBe("- Add tank card\n- Fix ring"));
  it("falls back when empty", () => expect(releaseNotes([])).toBe("Maintenance release"));
  it("skips blank subjects", () => expect(releaseNotes(["", "  ", "Fix"])).toBe("- Fix"));
});

describe("preflightProblems", () => {
  const ok = { branch: "main", clean: true, hasOrigin: true, behind: 0, tagLocal: false, tagRemote: false, ghOk: true };
  it("returns nothing when all is well", () => expect(preflightProblems(ok, "v1.0.0")).toEqual([]));
  it("reports every problem", () =>
    expect(preflightProblems({ branch: "dev", clean: false, hasOrigin: true, behind: 2, tagLocal: true, tagRemote: true, ghOk: false }, "v1.0.0")).toHaveLength(6));
  it("skips the behind check without origin", () =>
    expect(preflightProblems({ ...ok, hasOrigin: false, behind: 3 }, "v1.0.0")).toEqual(["no origin remote configured"]));
  it("flags a remote tag", () => expect(preflightProblems({ ...ok, tagRemote: true }, "v1.0.0")[0]).toContain("v1.0.0"));
});
