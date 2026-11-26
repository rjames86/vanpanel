import { afterEach, describe, expect, it, vi } from "vitest";
import "../src/cards/stat";
import "../src/cards/panel";
import { PREFIX } from "../src/name";
import { mockHass, mount } from "./helpers";

const tick = () => new Promise((r) => setTimeout(r));

afterEach(() => {
  delete (window as any).loadCardHelpers;
  document.body.innerHTML = "";
});

describe("panel", () => {
  it("creates library children directly, passes hass, raises their surface", async () => {
    const h = mockHass({ "sensor.a": "1" });
    const el = await mount<any>(`${PREFIX}-panel`, { type: "x", title: "Tanks", cards: [{ type: `custom:${PREFIX}-stat`, entity: "sensor.a" }, { type: `custom:${PREFIX}-stat`, entity: "sensor.a", panel_span: 2 }] }, h);
    await tick();
    await el.updateComplete;
    const kids = el.shadowRoot!.querySelectorAll(`${PREFIX}-stat`);
    expect(kids).toHaveLength(2);
    expect((kids[0] as any).hass).toBe(h);
    expect((kids[0] as HTMLElement).style.getPropertyValue("--vu-card-surface")).toBe("var(--vu-surface-raised)");
    expect((kids[1] as HTMLElement).style.gridColumn).toBe("span 2");
    expect((kids[1] as any).config.panel_span).toBeUndefined();
    expect(el.shadowRoot!.textContent).toContain("Tanks");
  });

  it("marks the host fixed-rows only when grid_options.rows is a number", async () => {
    const h = mockHass({ "sensor.a": "1" });
    const cards = [{ type: `custom:${PREFIX}-stat`, entity: "sensor.a" }];
    const auto = await mount<any>(`${PREFIX}-panel`, { type: "x", cards }, h);
    const autoRows = await mount<any>(`${PREFIX}-panel`, { type: "x", cards, grid_options: { rows: "auto" } }, h);
    const fixed = await mount<any>(`${PREFIX}-panel`, { type: "x", cards, grid_options: { rows: 6 } }, h);
    expect(auto.hasAttribute("fixed-rows")).toBe(false);
    expect(autoRows.hasAttribute("fixed-rows")).toBe(false);
    expect(fixed.hasAttribute("fixed-rows")).toBe(true);
    fixed.setConfig({ type: "x", cards });
    await fixed.updateComplete;
    expect(fixed.hasAttribute("fixed-rows")).toBe(false);
  });

  it("uses loadCardHelpers for built-in cards and blends them", async () => {
    const built = document.createElement("div");
    (window as any).loadCardHelpers = vi.fn(async () => ({ createCardElement: vi.fn(() => built) }));
    await mount<any>(`${PREFIX}-panel`, { type: "x", cards: [{ type: "weather-forecast", entity: "weather.home" }] }, mockHass({}));
    await tick();
    expect(built.style.getPropertyValue("--ha-card-background")).toBe("transparent");
  });

  it("placeholder when helpers are unavailable", async () => {
    const el = await mount<any>(`${PREFIX}-panel`, { type: "x", cards: [{ type: "map" }] }, mockHass({}));
    await tick();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".placeholder")!.textContent).toContain("map");
  });

  it("badge from entity", async () => {
    const el = await mount<any>(`${PREFIX}-panel`, { type: "x", badge: "sensor.dc", cards: [{ type: "map" }] }, mockHass({ "sensor.dc": { state: "70", attributes: { unit_of_measurement: "W" } } }));
    expect(el.shadowRoot!.querySelector(".badge")!.textContent).toMatch(/70\s*W/);
  });

  it("badge falls back to literal text", async () => {
    const el = await mount<any>(`${PREFIX}-panel`, { type: "x", badge: "Linked", cards: [{ type: "map" }] }, mockHass({}));
    expect(el.shadowRoot!.querySelector(".badge")!.textContent).toContain("Linked");
  });

  it("requires cards", () => expect(() => (document.createElement(`${PREFIX}-panel`) as any).setConfig({ type: "x" })).toThrow(/cards/));

  it("shows an error placeholder when a library child's setConfig throws", async () => {
    const el = await mount<any>(`${PREFIX}-panel`, { type: "x", cards: [{ type: `custom:${PREFIX}-stat` }] }, mockHass({}));
    await tick();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".error")!.textContent).toMatch(/entity/);
  });

  it("forwards hass to children without recreating them", async () => {
    const h1 = mockHass({ "sensor.a": "1" });
    const el = await mount<any>(`${PREFIX}-panel`, { type: "x", cards: [{ type: `custom:${PREFIX}-stat`, entity: "sensor.a" }] }, h1);
    await tick();
    await el.updateComplete;
    const kid = el.shadowRoot!.querySelector(`${PREFIX}-stat`) as any;
    const h2 = mockHass({ "sensor.a": "2" });
    el.hass = h2;
    await el.updateComplete;
    expect(kid.hass).toBe(h2);
    expect(el.shadowRoot!.querySelector(`${PREFIX}-stat`)).toBe(kid);
  });

  it("re-renders when the theme helper changes and hands its theme options to library children", async () => {
    const h1 = mockHass({ "sensor.a": "1", "input_select.vanpanel_theme": "Green" });
    const el = await mount<any>(`${PREFIX}-panel`, { type: "x", badge: "Hi", cards: [{ type: `custom:${PREFIX}-stat`, entity: "sensor.a" }] }, h1);
    await tick();
    await el.updateComplete;
    expect(el.style.getPropertyValue("--vanpanel-accent")).toBe("#5cc56b");
    el.hass = mockHass({ "sensor.a": "1", "input_select.vanpanel_theme": "Ocean" });
    await el.updateComplete;
    const kid = el.shadowRoot!.querySelector(`${PREFIX}-stat`) as any;
    await kid.updateComplete;
    expect(el.style.getPropertyValue("--vanpanel-accent")).toBe("#3fc7c9");
    expect(kid.style.getPropertyValue("--vanpanel-accent")).toBe("#3fc7c9");

    const fixed = await mount<any>(`${PREFIX}-panel`, { type: "x", theme: "copper", cards: [{ type: `custom:${PREFIX}-stat`, entity: "sensor.a" }, { type: `custom:${PREFIX}-stat`, entity: "sensor.a", theme: "green" }] }, h1);
    await tick();
    await fixed.updateComplete;
    const [a, b] = fixed.shadowRoot!.querySelectorAll(`${PREFIX}-stat`) as any;
    await a.updateComplete;
    await b.updateComplete;
    expect(a.config.theme).toBe("copper");
    expect(a.style.getPropertyValue("--vanpanel-accent")).toBe("#d98a4e");
    expect(b.style.getPropertyValue("--vanpanel-accent")).toBe("#5cc56b");
  });

  it("ignores a stale async creation after a newer setConfig", async () => {
    const stale = document.createElement("div");
    stale.className = "stale";
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    (window as any).loadCardHelpers = vi.fn(async () => {
      await gate;
      return { createCardElement: vi.fn(() => stale) };
    });
    const el = await mount<any>(`${PREFIX}-panel`, { type: "x", cards: [{ type: "map" }] }, mockHass({}));
    el.setConfig({ type: "x", cards: [{ type: `custom:${PREFIX}-stat`, entity: "sensor.a" }] });
    release();
    await tick();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".stale")).toBeNull();
    expect(el.shadowRoot!.querySelectorAll(`${PREFIX}-stat`)).toHaveLength(1);
  });
});
