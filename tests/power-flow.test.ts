import { describe, expect, it } from "vitest";
import "../src/cards/power-flow";
import { PREFIX } from "../src/name";
import { mockHass, mount } from "./helpers";

const cfg: any = { type: "x", sources: [{ entity: "sensor.solar", name: "Solar", icon: "mdi:solar-panel" }, { entity: "sensor.shore", name: "Shore" }], battery: { entity: "sensor.batt", soc: "sensor.soc" }, loads: [{ entity: "sensor.dc", name: "DC load" }, { entity: "sensor.ac", name: "AC load" }] };
const hass = mockHass({ "sensor.solar": "492", "sensor.shore": "0", "sensor.batt": "226", "sensor.soc": "77", "sensor.dc": "193", "sensor.ac": "unavailable" });

describe("power-flow card", () => {
  it("connector directions, dimmed idle nodes, battery label", async () => {
    const el = await mount<any>(`${PREFIX}-power-flow`, cfg, hass);
    const r = el.shadowRoot!;
    expect(r.querySelector('.flow[data-node="source-0"]')!.classList.contains("forward")).toBe(true);
    expect(r.querySelector('.flow[data-node="load-0"]')!.classList.contains("forward")).toBe(true);
    expect(r.querySelector('.flow[data-node="source-1"]')!.classList.contains("idle")).toBe(true);
    expect(r.querySelector('.flow[data-node="load-1"]')!.classList.contains("idle")).toBe(true);
    expect(r.querySelector('.node[data-node="source-1"]')!.classList.contains("dim")).toBe(true);
    expect(r.querySelector('.node[data-node="load-1"]')!.textContent).toContain("—");
    expect(r.querySelector('.node[data-node="battery"]')!.textContent).toMatch(/Charging/);
    expect(r.textContent).toContain("77");
  });

  it("shows absolute values; negative source is reverse", async () => {
    const h = mockHass({ "sensor.solar": "-30", "sensor.shore": "-0", "sensor.batt": "-80", "sensor.dc": "1", "sensor.ac": "1" });
    const el = await mount<any>(`${PREFIX}-power-flow`, cfg, h);
    const r = el.shadowRoot!;
    expect(r.querySelector('.flow[data-node="source-0"]')!.classList.contains("reverse")).toBe(true);
    expect(r.querySelector('.node[data-node="source-0"]')!.textContent).toContain("30");
    expect(r.querySelector('.node[data-node="source-0"]')!.textContent).not.toContain("-");
    expect(r.querySelector('.node[data-node="source-1"]')!.textContent).not.toContain("-");
    expect(r.querySelector('.node[data-node="battery"]')!.textContent).toMatch(/Discharging/);
  });

  it("watches all node entities and soc", async () => {
    const el = await mount<any>(`${PREFIX}-power-flow`, cfg, hass);
    expect(el.watchedEntities().sort()).toEqual(["sensor.ac", "sensor.batt", "sensor.dc", "sensor.shore", "sensor.soc", "sensor.solar"]);
  });

  it.each([[{ ...cfg, battery: undefined }, /battery/], [{ ...cfg, sources: [] }, /sources/], [{ ...cfg, loads: Array(4).fill({ entity: "sensor.dc", name: "x" }) }, /loads/]])("validates %#", (c, err) => expect(() => (document.createElement(`${PREFIX}-power-flow`) as any).setConfig(c)).toThrow(err));
});
