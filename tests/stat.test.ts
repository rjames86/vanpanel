import { describe, expect, it } from "vitest";
import "../src/cards/stat";
import { PREFIX } from "../src/name";
import { mockHass, mount } from "./helpers";

const hass = mockHass({
  "sensor.amps": { state: "17.14", attributes: { unit_of_measurement: "A", friendly_name: "Current" } },
  "sensor.max": "50",
});

describe("stat card", () => {
  it("renders value, unit, label", async () => {
    const el = await mount<any>(`${PREFIX}-stat`, { type: "x", entity: "sensor.amps", unit: "AMPS", decimals: 1 }, hass);
    const t = el.shadowRoot!.textContent!;
    expect(t).toContain("17.1");
    expect(t).toContain("AMPS");
    expect(t).toContain("Current");
  });

  it("max line from number or entity", async () => {
    for (const max of [50, "sensor.max"]) {
      const el = await mount<any>(`${PREFIX}-stat`, { type: "x", entity: "sensor.amps", max, decimals: 1 }, hass);
      expect(el.shadowRoot!.querySelector(".max")!.textContent).toMatch(/MAX\s*50\.0\s*A/);
    }
  });

  it("bar width is (value-min)/(max-min)", async () => {
    const el = await mount<any>(`${PREFIX}-stat`, { type: "x", entity: "sensor.amps", max: 50, bar: true }, hass);
    expect((el.shadowRoot!.querySelector(".bar-fill") as HTMLElement).style.width).toBe("34.28%");
  });

  it("unavailable shows dash and dims", async () => {
    const el = await mount<any>(`${PREFIX}-stat`, { type: "x", entity: "sensor.nope" }, hass);
    expect(el.shadowRoot!.textContent).toContain("—");
    expect(el.shadowRoot!.querySelector(".dim")).not.toBeNull();
  });

  it("requires entity", () => {
    expect(() => (document.createElement(`${PREFIX}-stat`) as any).setConfig({ type: "x" })).toThrow(/entity/);
  });
});
