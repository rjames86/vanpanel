import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs without types
import { nextVersion, releaseNotes } from "../scripts/release-lib.mjs";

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
