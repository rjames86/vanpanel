import { html } from "lit";
import { describe, expect, it, vi } from "vitest";
import { VanCard } from "../src/base/van-card";
import { defineCard } from "../src/register";
import type { BaseCardConfig } from "../src/ha/types";
import { mockHass, mount, tap } from "./helpers";

class TestCard extends VanCard<BaseCardConfig> {
  renders = 0;
  protected validate(c: BaseCardConfig) {
    if (!c.entity) throw new Error("entity is required");
  }
  protected render() {
    this.renders++;
    return this.renderTile(html`${this.read(this.config.entity).value}`);
  }
}
customElements.define("vu-test-card", TestCard);

const bump = (el: any, id: string, state: string) => {
  el.hass = { ...el.hass, states: { ...el.hass.states, [id]: { ...el.hass.states[id], state } } };
};

describe("VanCard", () => {
  it("setConfig throws readable error", () => {
    const el = document.createElement("vu-test-card") as any;
    expect(() => el.setConfig({ type: "x" })).toThrow("entity is required");
  });

  it("re-renders only when a watched entity changes", async () => {
    const el = await mount<any>("vu-test-card", { type: "custom:vu-test-card", entity: "sensor.a" }, mockHass({ "sensor.a": "1", "sensor.b": "1" }));
    const n = el.renders;
    bump(el, "sensor.b", "2");
    await el.updateComplete;
    expect(el.renders).toBe(n);
    bump(el, "sensor.a", "5");
    await el.updateComplete;
    expect(el.renders).toBe(n + 1);
  });

  it("tap runs default action; hold (>=500 ms) runs more-info", async () => {
    vi.useFakeTimers();
    try {
      const h = mockHass({ "switch.a": "on" });
      const el = await mount<any>("vu-test-card", { type: "x", entity: "switch.a" }, h);
      const tile = el.shadowRoot!.querySelector(".tile")!;
      await tap(tile);
      expect(h.callService).toHaveBeenCalledWith("homeassistant", "toggle", { entity_id: "switch.a" });
      const info = vi.fn();
      el.addEventListener("hass-more-info", info);
      await tap(tile, 600);
      expect(info).toHaveBeenCalledTimes(1);
      expect(h.callService).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("ignores non-left buttons and non-primary pointers; suppresses the context menu", async () => {
    vi.useFakeTimers();
    try {
      const h = mockHass({ "switch.a": "on" });
      const el = await mount<any>("vu-test-card", { type: "x", entity: "switch.a" }, h);
      const tile = el.shadowRoot!.querySelector(".tile")!;
      const info = vi.fn();
      el.addEventListener("hass-more-info", info);
      const press = (init: PointerEventInit, holdMs = 0) => {
        tile.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, ...init }));
        if (holdMs) vi.advanceTimersByTime(holdMs);
        tile.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, ...init }));
      };
      press({ isPrimary: true, button: 2 });
      press({ isPrimary: true, button: 2 }, 600);
      press({ isPrimary: false, button: 0 });
      press({ isPrimary: false, button: 0 }, 600);
      await Promise.resolve();
      expect(h.callService).not.toHaveBeenCalled();
      expect(info).not.toHaveBeenCalled();
      const menu = new Event("contextmenu", { bubbles: true, cancelable: true });
      tile.dispatchEvent(menu);
      expect(menu.defaultPrevented).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a non-primary or non-left pointerup does not complete a press", async () => {
    vi.useFakeTimers();
    try {
      const h = mockHass({ "switch.a": "on" });
      const el = await mount<any>("vu-test-card", { type: "x", entity: "switch.a" }, h);
      const tile = el.shadowRoot!.querySelector(".tile")!;
      const info = vi.fn();
      el.addEventListener("hass-more-info", info);
      const ev = (type: string, init: PointerEventInit) =>
        tile.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "touch", ...init }));
      // First finger down, second finger lifts: no tap.
      ev("pointerdown", { isPrimary: true, button: 0 });
      ev("pointerup", { isPrimary: false, button: 0 });
      // A right-button release during the press doesn't complete it either.
      ev("pointerup", { isPrimary: true, button: 2 });
      await Promise.resolve();
      expect(h.callService).not.toHaveBeenCalled();
      // The first finger's own release still completes the tap.
      ev("pointerup", { isPrimary: true, button: 0 });
      await Promise.resolve();
      expect(h.callService).toHaveBeenCalledTimes(1);
      // Same for a hold: a second finger's release after 600 ms doesn't open more-info.
      ev("pointerdown", { isPrimary: true, button: 0 });
      vi.advanceTimersByTime(600);
      ev("pointerup", { isPrimary: false, button: 0 });
      await Promise.resolve();
      expect(info).not.toHaveBeenCalled();
      ev("pointerup", { isPrimary: true, button: 0 });
      await Promise.resolve();
      expect(info).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("style overrides set token variables; bad keys rejected", async () => {
    const el = await mount<any>("vu-test-card", { type: "x", entity: "switch.a", style: { "value-size": "32px" } }, mockHass({ "switch.a": "on" }));
    expect(el.style.getPropertyValue("--vu-value-size")).toBe("32px");
    expect(() => el.setConfig({ type: "x", entity: "switch.a", style: { "x;color:red": "1" } })).toThrow(/token names/);
  });

  it("accent is written, foreign host variables survive, removed style keys are cleared", async () => {
    const el = await mount<any>("vu-test-card", { type: "x", entity: "switch.a", accent: "blue", style: { "value-size": "32px" } }, mockHass({ "switch.a": "on" }));
    expect(el.style.getPropertyValue("--vu-accent")).toBe("var(--vu-blue)");
    el.style.setProperty("--panel-var", "1");
    el.setConfig({ type: "x", entity: "switch.a" });
    await el.updateComplete;
    expect(el.style.getPropertyValue("--vu-value-size")).toBe("");
    expect(el.style.getPropertyValue("--panel-var")).toBe("1");
    expect(el.style.getPropertyValue("--vu-accent")).toBe("var(--vu-theme-accent)");
  });

  it("renders an unavailable placeholder before hass is set", async () => {
    const el = document.createElement("vu-test-card") as any;
    el.setConfig({ type: "x", entity: "sensor.a" });
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".tile")!.textContent).toContain("—");
  });

  it("defineCard registers once and lists in customCards", () => {
    defineCard("vu-reg-test", class extends HTMLElement {}, { name: "T", description: "d" });
    defineCard("vu-reg-test", class extends HTMLElement {}, { name: "T", description: "d" });
    expect((window as any).customCards.filter((c: any) => c.type === "vu-reg-test")).toHaveLength(1);
  });

  it("getGridOptions returns static defaults and getCardSize falls back to 2", () => {
    const el = document.createElement("vu-test-card") as any;
    expect(el.getGridOptions()).toEqual({ columns: 6, rows: 2 });
    expect(el.getCardSize()).toBe(2);
  });
});
