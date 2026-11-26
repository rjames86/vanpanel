import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs without types
import { findUpdateEntity, parseVan, reloadNote, summarize } from "../scripts/fleet-lib.mjs";

describe("parseVan", () => {
  const yaml = "van:\n  slug: sprinter\nvanpanel:\n  ha_url: https://sprinter.tail1234.ts.net:8123\n  token_ref: op://Vans/sprinter/token\n";
  it("reads the vanpanel block", () =>
    expect(parseVan(yaml, "sprinter")).toEqual({ slug: "sprinter", haUrl: "https://sprinter.tail1234.ts.net:8123", tokenRef: "op://Vans/sprinter/token" }));
  it("returns null without a block", () => expect(parseVan("van:\n  slug: x\n", "x")).toBeNull());
  it("returns null when fields are missing", () => expect(parseVan("vanpanel:\n  ha_url: http://x\n", "x")).toBeNull());
  it("returns null for empty or invalid yaml", () => {
    expect(parseVan("", "x")).toBeNull();
    expect(parseVan("vanpanel: [", "x")).toBeNull();
  });
});

describe("findUpdateEntity", () => {
  const st = (entity_id: string, title?: string) => ({ entity_id, state: "on", attributes: title ? { title } : {} });
  it("matches by entity_id", () => expect(findUpdateEntity([st("update.core"), st("update.vanpanel_update")])).toBe("update.vanpanel_update"));
  it("matches by title case-insensitively", () => expect(findUpdateEntity([st("update.abc123", "VanPanel")])).toBe("update.abc123"));
  it("prefers entity_id match over title match", () =>
    expect(findUpdateEntity([st("update.other", "vanpanel"), st("update.vanpanel_update")])).toBe("update.vanpanel_update"));
  it("ignores non-update domains", () => expect(findUpdateEntity([st("sensor.vanpanel_x", "vanpanel")])).toBeNull());
  it("returns null when absent", () => expect(findUpdateEntity([st("update.core", "Home Assistant Core")])).toBeNull());
});

describe("summarize", () => {
  it("formats aligned lines", () => {
    const out = summarize([
      { slug: "sprinter", status: "updated", from: "0.1.0", to: "0.1.1" },
      { slug: "jones-van", status: "offline" },
      { slug: "ducato", status: "current", from: "0.1.1" },
      { slug: "bad", status: "error", message: "vanpanel not installed" },
    ]);
    expect(out.split("\n")).toEqual([
      "sprinter   0.1.0 → 0.1.1  ✓",
      "jones-van  offline — skipped",
      "ducato     0.1.1  up to date",
      "bad        error: vanpanel not installed",
    ]);
  });
  it("shows an available update (check mode)", () =>
    expect(summarize([{ slug: "a", status: "current", from: "0.1.0", to: "0.1.1" }])).toBe("a  0.1.0 → 0.1.1  available"));
  it("handles empty", () => expect(summarize([])).toBe("No vans."));
});

describe("reloadNote", () => {
  it("reminds to reload open dashboards when a van was updated", () =>
    expect(reloadNote([{ slug: "a", status: "current" }, { slug: "b", status: "updated" }])).toMatch(/reload/i));
  it("is null when nothing was updated", () => {
    expect(reloadNote([{ slug: "a", status: "current", to: "0.1.1" }, { slug: "b", status: "offline" }])).toBeNull();
    expect(reloadNote([])).toBeNull();
  });
});
