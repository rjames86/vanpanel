import { describe, expect, it } from "vitest";
import "../src/cards/ring";
import { PREFIX } from "../src/name";
import { mockHass, mount } from "./helpers";

const hass = mockHass({
  "sensor.soc": { state: "77", attributes: { unit_of_measurement: "%" } },
  "sensor.bstate": "charging",
  "sensor.ttf": "10d 0h",
  "sensor.bad": "abc",
});

describe("ring card", () => {
  it("renders value, status and secondary", async () => {
    const el = await mount<any>(`${PREFIX}-ring`, { type: "x", entity: "sensor.soc", name: "Battery SoC", status: "sensor.bstate", secondary: "sensor.ttf", severity: { red: 0, yellow: 20, green: 50 } }, hass);
    const t = el.shadowRoot!.textContent!;
    expect(t).toContain("77");
    expect(t).toMatch(/CHARGING[\s\S]*·[\s\S]*10d 0h/i);
    // Normal band follows the card accent (so the colour preset recolours it).
    expect(el.shadowRoot!.querySelector(".arc")!.getAttribute("stroke")).toBe("var(--vu-accent)");
  });
  it("warning and critical bands stay amber and red whatever the accent", async () => {
    const sev = { green: 0, yellow: 70, red: 90 };
    const h = mockHass({ "sensor.w": "75", "sensor.c": "95" });
    const w = await mount<any>(`${PREFIX}-ring`, { type: "x", entity: "sensor.w", severity: sev }, h);
    const c = await mount<any>(`${PREFIX}-ring`, { type: "x", entity: "sensor.c", severity: sev }, h);
    expect(w.shadowRoot!.querySelector(".arc")!.getAttribute("stroke")).toBe("var(--vu-amber)");
    expect(c.shadowRoot!.querySelector(".arc")!.getAttribute("stroke")).toBe("var(--vu-red)");
  });
  it("without severity the arc and status use the card accent (theme accent by default)", async () => {
    const el = await mount<any>(`${PREFIX}-ring`, { type: "x", entity: "sensor.soc", status: "On battery" }, hass);
    expect(el.shadowRoot!.querySelector(".arc")!.getAttribute("stroke")).toBe("var(--vu-accent)");
    expect(el.style.getPropertyValue("--vu-accent")).toBe("var(--vu-theme-accent)");
    expect(el.shadowRoot!.querySelector(".status-text")!.getAttribute("style")).toContain("var(--vu-accent)");
  });
  it("non-numeric state shows dash, never NaN", async () => {
    const el = await mount<any>(`${PREFIX}-ring`, { type: "x", entity: "sensor.bad" }, hass);
    expect(el.shadowRoot!.textContent).toContain("—");
    expect(el.shadowRoot!.innerHTML).not.toContain("NaN");
  });
  it("literal status text", async () => {
    const el = await mount<any>(`${PREFIX}-ring`, { type: "x", entity: "sensor.soc", status: "On battery" }, hass);
    expect(el.shadowRoot!.textContent).toMatch(/ON BATTERY/i);
  });
  it("only the status text is uppercased, not the secondary", async () => {
    const { RingCard } = await import("../src/cards/ring");
    const el = await mount<any>(`${PREFIX}-ring`, { type: "x", entity: "sensor.soc", status: "sensor.bstate", secondary: "sensor.ttf" }, hass);
    expect(el.shadowRoot!.querySelector(".secondary")!.textContent).toBe("10d 0h");
    expect(el.shadowRoot!.querySelector(".status-text")!.textContent).toBe("Charging");
    const css = RingCard.styles.map((s: any) => s.cssText).join("");
    const rule = (sel: string) => new RegExp(`${sel}\\s*\\{([^}]*)\\}`).exec(css)![1];
    expect(rule("\\.status")).not.toContain("text-transform");
    expect(rule("\\.status-text")).toContain("text-transform: uppercase");
    expect(rule("\\.secondary")).not.toContain("text-transform");
  });
});
