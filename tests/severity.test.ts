import { describe, expect, it } from "vitest";
import { ringDash } from "../src/util/geometry";
import { severityColor } from "../src/util/severity";

describe("severityColor", () => {
  it.each([[50, "green"], [75, "amber"], [95, "red"]])("cpu style %s", (v, c) =>
    expect(severityColor(v, { green: 0, yellow: 70, red: 90 })).toBe(c));
  it.each([[15, "red"], [30, "amber"], [77, "green"]])("battery style %s", (v, c) =>
    expect(severityColor(v, { red: 0, yellow: 20, green: 50 })).toBe(c));
  it("no severity → green", () => expect(severityColor(5)).toBe("green"));
  it("below all bounds → green", () => expect(severityColor(-5, { yellow: 20, red: 50 })).toBe("green"));
});

describe("ringDash", () => {
  it("clamps", () => {
    expect(ringDash(77, 0, 100, 100)).toEqual({ dash: 77, gap: 23 });
    expect(ringDash(150, 0, 100, 100).dash).toBe(100);
    expect(ringDash(-5, 0, 100, 100).dash).toBe(0);
  });
  it("handles min === max without NaN", () => expect(ringDash(5, 5, 5, 100).dash).toBe(0));
});
