import { afterEach, describe, expect, it } from "vitest";
import { activeTab, tabHref } from "../src/cards/tabs";
import { PREFIX } from "../src/name";
import { mockHass, mount } from "./helpers";

const TABS = [
  { path: "controls", name: "Controls", icon: "mdi:gesture-tap" },
  { path: "van", name: "Van" },
  { path: "/van-admin/van", name: "Admin" },
];
const init = { bubbles: true, isPrimary: true, button: 0, pointerType: "touch" };
const tabs = (el: any) => [...el.shadowRoot!.querySelectorAll(".tab")] as HTMLElement[];

afterEach(() => history.replaceState(null, "", "/"));

describe("tabs helpers", () => {
  it("resolves view paths under the current dashboard and keeps full paths", () => {
    expect(tabHref("van", "/roamiq-panel/controls")).toBe("/roamiq-panel/van");
    expect(tabHref("van", "/roamiq-panel")).toBe("/roamiq-panel/van");
    expect(tabHref("/van-admin/van", "/roamiq-panel/controls")).toBe("/van-admin/van");
  });

  it("finds the active tab; the dashboard root means the first tab", () => {
    expect(activeTab(TABS, "/roamiq-panel/van")).toBe(1);
    expect(activeTab(TABS, "/roamiq-panel/van/")).toBe(1);
    expect(activeTab(TABS, "/van-admin/van")).toBe(2);
    expect(activeTab(TABS, "/roamiq-panel")).toBe(0);
    expect(activeTab(TABS, "/roamiq-panel/device")).toBe(-1);
  });
});

describe("tabs card", () => {
  it("marks the current view and navigates on tap", async () => {
    history.replaceState(null, "", "/roamiq-panel/controls");
    const el = await mount<any>(`${PREFIX}-tabs`, { type: "x", tabs: TABS }, mockHass({}));
    expect(tabs(el).map((t) => t.classList.contains("active"))).toEqual([true, false, false]);
    let fired = 0;
    const onLoc = () => fired++;
    window.addEventListener("location-changed", onLoc);
    tabs(el)[1]!.dispatchEvent(new PointerEvent("pointerdown", init));
    await el.updateComplete;
    expect(tabs(el)[1]!.classList.contains("pressed")).toBe(true);
    tabs(el)[1]!.dispatchEvent(new PointerEvent("pointerup", init));
    await Promise.resolve();
    await el.updateComplete;
    window.removeEventListener("location-changed", onLoc);
    expect(location.pathname).toBe("/roamiq-panel/van");
    expect(fired).toBe(1);
    expect(tabs(el).map((t) => t.classList.contains("active"))).toEqual([false, true, false]);
    expect(tabs(el)[1]!.classList.contains("pressed")).toBe(false);
  });

  it("tapping the current tab does not navigate; leaving cancels the press", async () => {
    history.replaceState(null, "", "/roamiq-panel/controls");
    const el = await mount<any>(`${PREFIX}-tabs`, { type: "x", tabs: TABS }, mockHass({}));
    let fired = 0;
    const onLoc = () => fired++;
    window.addEventListener("location-changed", onLoc);
    tabs(el)[0]!.dispatchEvent(new PointerEvent("pointerdown", init));
    tabs(el)[0]!.dispatchEvent(new PointerEvent("pointerup", init));
    tabs(el)[1]!.dispatchEvent(new PointerEvent("pointerdown", init));
    tabs(el)[1]!.dispatchEvent(new PointerEvent("pointerleave", init));
    tabs(el)[1]!.dispatchEvent(new PointerEvent("pointerup", init));
    await Promise.resolve();
    window.removeEventListener("location-changed", onLoc);
    expect(fired).toBe(0);
    expect(location.pathname).toBe("/roamiq-panel/controls");
  });

  it("shows icons only when given", async () => {
    const el = await mount<any>(`${PREFIX}-tabs`, { type: "x", tabs: TABS }, mockHass({}));
    expect(tabs(el).map((t) => t.querySelector("ha-icon") !== null)).toEqual([true, false, false]);
  });

  it("validates its config", () => {
    const el = document.createElement(`${PREFIX}-tabs`) as any;
    expect(() => el.setConfig({ type: "x" })).toThrow("tabs is required");
    expect(() => el.setConfig({ type: "x", tabs: [{ name: "A" }] })).toThrow("each tab needs a path");
    expect(() => el.setConfig({ type: "x", tabs: [{ path: "a" }] })).toThrow("each tab needs a name");
  });
});
