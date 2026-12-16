import { afterEach, describe, expect, it, vi } from "vitest";
import { FLASH_MS } from "../src/cards/toggle";
import { PREFIX } from "../src/name";
import { mockHass, mount, tap } from "./helpers";

const tile = (el: any) => el.shadowRoot!.querySelector(".tile")!;

afterEach(() => {
  vi.useRealTimers();
});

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

  it("is shaded while pressed and flashes after a tap", async () => {
    vi.useFakeTimers();
    const h = mockHass({ "button.wake": "unknown" });
    const el = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "button.wake" }, h);
    const init = { bubbles: true, isPrimary: true, button: 0, pointerType: "touch" };
    tile(el).dispatchEvent(new PointerEvent("pointerdown", init));
    expect(el.hasAttribute("pressed")).toBe(true);
    tile(el).dispatchEvent(new PointerEvent("pointerup", init));
    expect(el.hasAttribute("pressed")).toBe(false);
    expect(el.hasAttribute("flash")).toBe(true);
    vi.advanceTimersByTime(FLASH_MS);
    expect(el.hasAttribute("flash")).toBe(false);
  });

  it("pointerleave clears the pressed shade without tapping", async () => {
    const h = mockHass({ "button.wake": "unknown" });
    const el = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "button.wake" }, h);
    const init = { bubbles: true, isPrimary: true, button: 0, pointerType: "touch" };
    tile(el).dispatchEvent(new PointerEvent("pointerdown", init));
    tile(el).dispatchEvent(new PointerEvent("pointerleave", init));
    expect(el.hasAttribute("pressed")).toBe(false);
    expect(h.callService).not.toHaveBeenCalled();
  });

  it("an unavailable tile does not flash", async () => {
    const el = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "button.x" }, mockHass({ "button.x": "unavailable" }));
    await tap(tile(el));
    expect(el.hasAttribute("flash")).toBe(false);
  });

  it("square layout sets the layout attribute and a square grid size", async () => {
    const h = mockHass({ "button.wake": "unknown" });
    const sq = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "button.wake", layout: "square" }, h);
    expect(sq.getAttribute("layout")).toBe("square");
    expect(sq.getGridOptions()).toEqual({ columns: 3, rows: 2 });
    const row = await mount<any>(`${PREFIX}-toggle`, { type: "x", entity: "button.wake" }, h);
    expect(row.hasAttribute("layout")).toBe(false);
    expect(row.getGridOptions()).toEqual({ columns: 6, rows: 1 });
    const el = document.createElement(`${PREFIX}-toggle`) as any;
    expect(() => el.setConfig({ type: "x", entity: "button.wake", layout: "big" })).toThrow("layout must be row or square");
  });

  it("requires entity", () => {
    const el = document.createElement(`${PREFIX}-toggle`) as any;
    expect(() => el.setConfig({ type: "x" })).toThrow("entity is required");
  });
});
