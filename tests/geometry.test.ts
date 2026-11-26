import { describe, expect, it } from "vitest";
import { autoRange, buildPaths, niceCeil, ringDash } from "../src/util/geometry";

describe("geometry", () => {
  it("ringDash still works", () => expect(ringDash(50, 0, 100, 100)).toEqual({ dash: 50, gap: 50 }));
  it.each([[492, 500], [13.2, 20], [100, 100], [0, 1], [0.3, 0.5]])("niceCeil(%s)", (x, y) => expect(niceCeil(x)).toBe(y));
  it("autoRange", () => {
    expect(autoRange([])).toEqual({ yMin: 0, yMax: 1 });
    expect(autoRange([[{ t: 0, v: 3 }, { t: 1, v: 13.2 }]])).toEqual({ yMin: 0, yMax: 20 });
    expect(autoRange([[{ t: 0, v: 3 }]], 1, 5)).toEqual({ yMin: 1, yMax: 5 });
  });
  it("area paths", () =>
    expect(buildPaths([{ t: 0, v: 0 }, { t: 10, v: 10 }], { w: 100, h: 50 }, { t0: 0, t1: 10, yMin: 0, yMax: 10 }, "area")).toEqual({
      line: "M0,50L100,0",
      area: "M0,50L100,0L100,50L0,50Z",
    }));
  it("step paths", () =>
    expect(buildPaths([{ t: 0, v: 0 }, { t: 10, v: 10 }], { w: 100, h: 50 }, { t0: 0, t1: 10, yMin: 0, yMax: 10 }, "step").line).toBe("M0,50H100V0"));
  it("empty", () =>
    expect(buildPaths([], { w: 1, h: 1 }, { t0: 0, t1: 1, yMin: 0, yMax: 1 }, "area")).toEqual({ line: "", area: "" }));
});
