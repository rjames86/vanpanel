import { describe, expect, it } from "vitest";
import { batteryLabel, flowDirection } from "../src/cards/power-flow-logic";

describe("power-flow logic", () => {
  it.each([[null,10,false,"idle"],[0,10,false,"idle"],[5,10,false,"idle"],[492,10,false,"forward"],[-226,10,false,"reverse"],[-226,10,true,"forward"]])("flowDirection(%s,%s,%s)", (w, t, inv, d) => expect(flowDirection(w as any, t as number, inv as boolean)).toBe(d));
  it.each([[226,"Charging"],[-80,"Discharging"],[2,"Idle"]])("batteryLabel(%s)", (w, l) => expect(batteryLabel(w as number, 5)).toBe(l));
  it("batteryLabel honours invert and null", () => {
    expect(batteryLabel(226, 5, true)).toBe("Discharging");
    expect(batteryLabel(null, 5)).toBe("Idle");
  });
});
