import { describe, expect, it } from "vitest";
import "../src/cards/list";
import { PREFIX } from "../src/name";
import { mockHass, mount } from "./helpers";

const hass = mockHass({
  "sensor.solar": { state: "492", attributes: { unit_of_measurement: "W" } },
  "sensor.boot": "17",
  "sensor.y": { state: "1", attributes: { yield_today: 1.91 } },
});

describe("list card", () => {
  it("renders a row per entry with name and value", async () => {
    const el = await mount<any>(
      `${PREFIX}-list`,
      {
        type: "x",
        title: "Solar",
        rows: [
          { entity: "sensor.solar", name: "Solar input" },
          { entity: "sensor.boot", name: "Boot count" },
          { entity: "sensor.y", attribute: "yield_today", unit: "kWh", name: "Today yield" },
          { entity: "sensor.gone", name: "Missing" },
        ],
      },
      hass,
    );
    const rows = el.shadowRoot!.querySelectorAll(".row");
    expect(rows).toHaveLength(4);
    expect(rows[0].textContent).toMatch(/Solar input[\s\S]*492\s*W/);
    expect(rows[2].textContent).toMatch(/1\.9\s*kWh/);
    expect(rows[3].textContent).toContain("—");
  });

  it("grid rows grow with row count", () => {
    const el: any = document.createElement(`${PREFIX}-list`);
    el.setConfig({ type: "x", rows: Array(4).fill({ entity: "sensor.a" }) });
    expect(el.getGridOptions()).toEqual({ columns: 12, rows: 4 });
  });

  it("requires a non-empty rows array", () => {
    expect(() => (document.createElement(`${PREFIX}-list`) as any).setConfig({ type: "x" })).toThrow(/rows/);
    expect(() => (document.createElement(`${PREFIX}-list`) as any).setConfig({ type: "x", rows: [] })).toThrow(/rows/);
  });
});
