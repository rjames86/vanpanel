import { describe, expect, it } from "vitest";
import "../src/cards/banner";
import { PREFIX } from "../src/name";
import { mockHass, mount } from "./helpers";

describe("banner card", () => {
  it("on -> green and 'Inverter: On'", async () => {
    const el = await mount<any>(`${PREFIX}-banner`, { type: "x", entity: "switch.inv", name: "Inverter" }, mockHass({ "switch.inv": "on" }));
    expect(el.shadowRoot!.textContent).toContain("Inverter: On");
    expect(el.style.getPropertyValue("--vu-accent")).toBe("var(--vu-green)");
  });

  it("custom state colors", async () => {
    const el = await mount<any>(`${PREFIX}-banner`, { type: "x", entity: "sensor.m", states: { fault: "red" } }, mockHass({ "sensor.m": "fault" }));
    expect(el.style.getPropertyValue("--vu-accent")).toBe("var(--vu-red)");
  });

  it("off -> grey, other -> blue, config.accent when no mapping", async () => {
    const off = await mount<any>(`${PREFIX}-banner`, { type: "x", entity: "switch.a" }, mockHass({ "switch.a": "off" }));
    expect(off.style.getPropertyValue("--vu-accent")).toBe("var(--vu-grey)");
    const other = await mount<any>(`${PREFIX}-banner`, { type: "x", entity: "sensor.a" }, mockHass({ "sensor.a": "charging" }));
    expect(other.style.getPropertyValue("--vu-accent")).toBe("var(--vu-blue)");
    const cfg = await mount<any>(`${PREFIX}-banner`, { type: "x", entity: "sensor.a", accent: "amber" }, mockHass({ "sensor.a": "on" }));
    expect(cfg.style.getPropertyValue("--vu-accent")).toBe("var(--vu-amber)");
  });

  it("name defaults to friendly name", async () => {
    const el = await mount<any>(`${PREFIX}-banner`, { type: "x", entity: "switch.inv" }, mockHass({ "switch.inv": { state: "on", attributes: { friendly_name: "Inverter" } } }));
    expect(el.shadowRoot!.textContent).toContain("Inverter: On");
  });
});
