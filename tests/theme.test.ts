import { html } from "lit";
import { describe, expect, it } from "vitest";
import { VanCard } from "../src/base/van-card";
import type { BaseCardConfig } from "../src/ha/types";
import { DEFAULT_THEME_ENTITY, PRESET_NAMES, PRESETS, presetName } from "../src/styles/presets";
import { tokens } from "../src/styles/tokens";
import { mockHass, mount } from "./helpers";

class ThemeTestCard extends VanCard<BaseCardConfig> {
  renders = 0;
  protected validate(): void {}
  protected render() {
    this.renders++;
    return this.renderTile(html`x`);
  }
}
customElements.define("vu-theme-test-card", ThemeTestCard);

const TAG = "vu-theme-test-card";
const prop = (el: HTMLElement, token: string) => el.style.getPropertyValue(`--vanpanel-${token}`);
const withState = (el: any, id: string, state: string) => {
  el.hass = mockHass({ ...Object.fromEntries(Object.entries(el.hass.states).map(([k, v]: any) => [k, v.state])), [id]: state });
};

describe("colour presets", () => {
  it("ships green (default), copper and ocean", () => {
    expect(PRESET_NAMES).toEqual(["green", "copper", "ocean"]);
    expect(DEFAULT_THEME_ENTITY).toBe("input_select.vanpanel_theme");
    expect(PRESETS.green.tokens).toEqual({ accent: "#5cc56b" });
    expect(PRESETS.copper.tokens).toEqual({ accent: "#d98a4e" });
    expect(PRESETS.ocean.tokens).toEqual({ accent: "#3fc7c9" });
  });

  it("presets only change the accent, never the surfaces", () => {
    for (const name of PRESET_NAMES) expect(Object.keys(PRESETS[name].tokens)).toEqual(["accent"]);
  });

  it("presets never change the meaning colours", () => {
    for (const name of PRESET_NAMES) {
      for (const meaning of ["green", "blue", "amber", "red", "grey"]) expect(PRESETS[name].tokens).not.toHaveProperty(meaning);
    }
  });

  it("presetName matches case-insensitively and by display name", () => {
    expect(presetName("Copper")).toBe("copper");
    expect(presetName(" OCEAN ")).toBe("ocean");
    expect(presetName("green")).toBe("green");
    expect(presetName("purple")).toBeUndefined();
    expect(presetName(undefined)).toBeUndefined();
  });

  it("accent token follows --vanpanel-accent, falling back to green", () => {
    expect(tokens.cssText).toContain("--vu-theme-accent: var(--vanpanel-accent, var(--vu-green))");
  });
});

describe("VanCard theme selection", () => {
  it("no helper: green tokens applied", async () => {
    const el = await mount<any>(TAG, { type: "x" }, mockHass({}));
    expect(prop(el, "accent")).toBe("#5cc56b");
    expect(prop(el, "surface")).toBe("");
  });

  it("helper state 'Copper' applies the copper accent and leaves the surfaces alone", async () => {
    const el = await mount<any>(TAG, { type: "x" }, mockHass({ [DEFAULT_THEME_ENTITY]: "Copper" }));
    expect(prop(el, "accent")).toBe("#d98a4e");
    expect(prop(el, "surface")).toBe("");
    expect(prop(el, "surface-raised")).toBe("");
  });

  it("changing the helper re-renders and swaps the accent", async () => {
    const el = await mount<any>(TAG, { type: "x", entity: "sensor.a" }, mockHass({ "sensor.a": "1", [DEFAULT_THEME_ENTITY]: "Copper" }));
    const n = el.renders;
    withState(el, DEFAULT_THEME_ENTITY, "Green");
    await el.updateComplete;
    expect(el.renders).toBe(n + 1);
    expect(prop(el, "accent")).toBe("#5cc56b");
    expect(prop(el, "surface")).toBe("");
    expect(prop(el, "border")).toBe("");
    withState(el, DEFAULT_THEME_ENTITY, "Ocean");
    await el.updateComplete;
    expect(prop(el, "accent")).toBe("#3fc7c9");
    expect(prop(el, "surface")).toBe("");
  });

  it("config.theme overrides the helper", async () => {
    const el = await mount<any>(TAG, { type: "x", theme: "ocean" }, mockHass({ [DEFAULT_THEME_ENTITY]: "Copper" }));
    expect(prop(el, "accent")).toBe("#3fc7c9");
  });

  it("an invalid config.theme throws, listing the presets", () => {
    const el = document.createElement(TAG) as any;
    expect(() => el.setConfig({ type: "x", theme: "purple" })).toThrow(/theme must be one of green, copper, ocean/);
  });

  it("a custom theme_entity is read and watched", async () => {
    const el = await mount<any>(TAG, { type: "x", theme_entity: "input_select.van_colours" }, mockHass({ "input_select.van_colours": "ocean", [DEFAULT_THEME_ENTITY]: "Copper" }));
    expect(prop(el, "accent")).toBe("#3fc7c9");
    withState(el, "input_select.van_colours", "copper");
    await el.updateComplete;
    expect(prop(el, "accent")).toBe("#d98a4e");
  });

  it("an unknown helper state falls back to green", async () => {
    const el = await mount<any>(TAG, { type: "x" }, mockHass({ [DEFAULT_THEME_ENTITY]: "Purple" }));
    expect(prop(el, "accent")).toBe("#5cc56b");
    expect(prop(el, "surface")).toBe("");
  });

  it("writes properties one by one, leaving other inline styles alone", async () => {
    const el = await mount<any>(TAG, { type: "x" }, mockHass({ [DEFAULT_THEME_ENTITY]: "Copper" }));
    el.style.setProperty("--panel-var", "1");
    withState(el, DEFAULT_THEME_ENTITY, "Ocean");
    await el.updateComplete;
    expect(el.style.getPropertyValue("--panel-var")).toBe("1");
  });
});
