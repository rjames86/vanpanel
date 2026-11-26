import { describe, expect, it } from "vitest";
import { autoRange, buildPaths, decimate, niceCeil, ringDash } from "../src/util/geometry";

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
  it("decimate bounds output and keeps extremes", () => {
    const pts = Array.from({ length: 100_000 }, (_, i) => ({ t: i, v: i === 50_000 ? 999 : i === 70_000 ? -5 : i % 10 }));
    const out = decimate(pts, 0, 100_000, 300);
    expect(out.length).toBeLessThanOrEqual(601); // 2 per bucket + the latest point
    expect(Math.max(...out.map((p) => p.v))).toBe(999);
    expect(Math.min(...out.map((p) => p.v))).toBe(-5);
    expect(out.every((p, i) => i === 0 || p.t >= out[i - 1].t)).toBe(true);
  });
  it("autoRange handles 200k points", () => {
    const pts = Array.from({ length: 200_000 }, (_, i) => ({ t: i, v: i }));
    expect(autoRange([pts, pts]).yMax).toBe(200_000);
  });
  it("decimate keeps the latest point last", () => {
    const pts = Array.from({ length: 2000 }, (_, i) => ({ t: i * 1000, v: i === 1999 ? 50 : i % 2 ? 0 : 100 }));
    const out = decimate(pts, 0, 1999 * 1000, 300);
    expect(out.length).toBeLessThanOrEqual(601);
    expect(out[out.length - 1]).toEqual(pts[pts.length - 1]);
    expect(out.every((p, i) => i === 0 || p.t >= out[i - 1].t)).toBe(true);
  });
});
