import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs script without types
import { planResource } from "../scripts/resource-plan.mjs";

const u = "/local/van-ui/van-ui.js?v=0.1.0+abc123";

describe("planResource", () => {
  it("create when absent", () => expect(planResource([{ id: "1", url: "/local/other.js" }], u)).toEqual({ op: "create" }));
  it("update when path matches with a different version", () => expect(planResource([{ id: "7", url: "/local/van-ui/van-ui.js?v=0.0.9+zzz" }], u)).toEqual({ op: "update", id: "7", duplicates: [] }));
  it("none when identical", () => expect(planResource([{ id: "7", url: u }], u)).toEqual({ op: "none" }));
  it("reports duplicates", () => expect(planResource([{ id: "7", url: "/local/van-ui/van-ui.js?v=1" }, { id: "9", url: "/local/van-ui/van-ui.js?v=2" }], u)).toEqual({ op: "update", id: "7", duplicates: ["9"] }));
});
