import { describe, expect, it } from "vitest";
import "../src/cards/toggle";
import { PREFIX } from "../src/name";
import { mockHass, mount, tap } from "./helpers";

const tile = (el: any) => el.shadowRoot!.querySelector(".tile")!;

describe("toggle card", () => {
  it("tap toggles a switch", async () => {
    const h = mockHass({ "switch.dc1": "on" });
    const el = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "switch.dc1", name: "DC1" }, h);
    await tap(tile(el));
    expect(h.callService).toHaveBeenCalledWith("homeassistant", "toggle", { entity_id: "switch.dc1" });
    expect(el.hasAttribute("on")).toBe(true);
    expect(el.shadowRoot!.querySelector(".pill")).not.toBeNull();
  });

  it("button variant presses", async () => {
    const h = mockHass({ "button.wake": "unknown" });
    const el = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "button.wake", name: "Wake" }, h);
    await tap(tile(el));
    expect(h.callService).toHaveBeenCalledWith("button", "press", undefined, { entity_id: "button.wake" });
    expect(el.shadowRoot!.querySelector(".pill")).toBeNull();
    expect(el.shadowRoot!.querySelector("ha-icon")).not.toBeNull();
  });

  it("unavailable does nothing", async () => {
    const h = mockHass({ "switch.x": "unavailable" });
    const el = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "switch.x" }, h);
    await tap(tile(el));
    expect(h.callService).not.toHaveBeenCalled();
    expect(el.shadowRoot!.querySelector(".dim")).not.toBeNull();
  });

  it("off switch has no on attribute; variant can be overridden", async () => {
    const h = mockHass({ "switch.a": "off", "script.go": "off" });
    const el = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "switch.a" }, h);
    expect(el.hasAttribute("on")).toBe(false);
    const s = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "script.go", variant: "switch" }, h);
    expect(s.shadowRoot!.querySelector(".pill")).not.toBeNull();
  });

  it("on attribute follows state changes", async () => {
    const el = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "switch.a" }, mockHass({ "switch.a": "off" }));
    el.hass = mockHass({ "switch.a": "on" });
    await el.updateComplete;
    expect(el.hasAttribute("on")).toBe(true);
  });

  it("the on-state follows the theme accent unless accent is set", async () => {
    const h = mockHass({ "switch.a": "on", "input_select.vanpanel_theme": "Copper" });
    const el = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "switch.a" }, h);
    expect(el.style.getPropertyValue("--vu-accent")).toBe("var(--vu-theme-accent)");
    expect(el.style.getPropertyValue("--vanpanel-accent")).toBe("#d98a4e");
    const css = (el.constructor as any).styles.map((s: any) => s.cssText).join("\n");
    expect(css).toMatch(/:host\(\[on\]\) \.knob \{[^}]*var\(--vu-accent\)/);
    const fixed = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "switch.a", accent: "amber" }, h);
    expect(fixed.style.getPropertyValue("--vu-accent")).toBe("var(--vu-amber)");
  });

  it("requires entity", () => {
    const el = document.createElement(`${PREFIX}-toggle`) as any;
    expect(() => el.setConfig({ type: "x" })).toThrow("entity is required");
  });
});
