import { describe, expect, it } from "vitest";
import "../src/cards/tank";
import { PREFIX } from "../src/name";
import { mockHass, mount } from "./helpers";

const hass = mockHass({ "sensor.fresh": "82", "sensor.grey": "unavailable" });

describe("tank card", () => {
  it("level, amount and color", async () => {
    const el = await mount<any>(`${PREFIX}-tank`, { type: "x", entity: "sensor.fresh", name: "Fresh water", kind: "fresh", capacity: 32 }, hass);
    expect(el.shadowRoot!.textContent).toMatch(/82\s*%/);
    expect(el.shadowRoot!.textContent).toMatch(/26\s*gal/);
    expect((el.shadowRoot!.querySelector(".fill") as HTMLElement).style.height).toBe("82%");
    expect(el.style.getPropertyValue("--vu-accent")).toBe("var(--vu-blue)");
  });

  it("unavailable: dash, empty fill, dimmed, no amount", async () => {
    const el = await mount<any>(`${PREFIX}-tank`, { type: "x", entity: "sensor.grey", kind: "grey", capacity: 22 }, hass);
    expect(el.shadowRoot!.textContent).toContain("—");
    expect((el.shadowRoot!.querySelector(".fill") as HTMLElement).style.height).toBe("0%");
    expect(el.shadowRoot!.textContent).not.toMatch(/gal/);
    expect(el.shadowRoot!.querySelector(".dim")).not.toBeNull();
  });

  it("level clamps to 0–100", async () => {
    const el = await mount<any>(`${PREFIX}-tank`, { type: "x", entity: "sensor.over" }, mockHass({ "sensor.over": "130" }));
    expect((el.shadowRoot!.querySelector(".fill") as HTMLElement).style.height).toBe("100%");
  });

  it("rejects unknown kind", () =>
    expect(() => (document.createElement(`${PREFIX}-tank`) as any).setConfig({ type: "x", entity: "sensor.a", kind: "milk" })).toThrow(/kind/));

  it("rejects non-positive capacity", () =>
    expect(() => (document.createElement(`${PREFIX}-tank`) as any).setConfig({ type: "x", entity: "sensor.a", capacity: 0 })).toThrow(/capacity/));

  it("kind color wins over accent; custom uses accent", async () => {
    const h = mockHass({ "sensor.a": "50" });
    const a = await mount<any>(`${PREFIX}-tank`, { type: "x", entity: "sensor.a", kind: "black", accent: "blue" }, h);
    expect(a.style.getPropertyValue("--vu-accent")).toBe("var(--vu-red)");
    const b = await mount<any>(`${PREFIX}-tank`, { type: "x", entity: "sensor.a", accent: "amber" }, h);
    expect(b.style.getPropertyValue("--vu-accent")).toBe("var(--vu-amber)");
    const c = await mount<any>(`${PREFIX}-tank`, { type: "x", entity: "sensor.a", kind: "custom" }, h);
    expect(c.style.getPropertyValue("--vu-accent")).toBe("var(--vu-theme-accent)");
    const g = await mount<any>(`${PREFIX}-tank`, { type: "x", entity: "sensor.a", kind: "grey" }, h);
    expect(g.style.getPropertyValue("--vu-accent")).toBe("var(--vu-green)");
  });
});
