import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultTapAction, runAction } from "../src/ha/actions";
import { mockHass } from "./helpers";

let div: HTMLElement;
beforeEach(() => {
  div = document.createElement("div");
});

describe("runAction", () => {
  it("toggle", async () => {
    const h = mockHass({ "switch.a": "on" });
    await runAction(div, h, "switch.a", { action: "toggle" });
    expect(h.callService).toHaveBeenCalledWith("homeassistant", "toggle", { entity_id: "switch.a" });
  });
  it("perform-action", async () => {
    const h = mockHass({});
    await runAction(div, h, undefined, { action: "perform-action", perform_action: "button.press", target: { entity_id: "button.wake" } });
    expect(h.callService).toHaveBeenCalledWith("button", "press", undefined, { entity_id: "button.wake" });
  });
  it("more-info fires composed event", async () => {
    const spy = vi.fn();
    div.addEventListener("hass-more-info", (e: any) => spy(e.detail));
    await runAction(div, mockHass({}), "sensor.x", { action: "more-info" });
    expect(spy).toHaveBeenCalledWith({ entityId: "sensor.x" });
  });
  it("navigate pushes history and fires location-changed", async () => {
    const spy = vi.fn();
    window.addEventListener("location-changed", spy);
    await runAction(div, mockHass({}), undefined, { action: "navigate", navigation_path: "/van-admin/van" });
    expect(location.pathname).toBe("/van-admin/van");
    expect(spy).toHaveBeenCalled();
    window.removeEventListener("location-changed", spy);
  });
  it("confirmation declined does nothing", async () => {
    const h = mockHass({});
    await runAction(div, h, "switch.a", { action: "toggle", confirmation: { text: "Sure?" } }, () => false);
    expect(h.callService).not.toHaveBeenCalled();
  });
  it("confirmation: true asks 'Are you sure?' and proceeds when accepted", async () => {
    const h = mockHass({});
    const confirmFn = vi.fn(() => true);
    await runAction(div, h, "switch.a", { action: "toggle", confirmation: true }, confirmFn);
    expect(confirmFn).toHaveBeenCalledWith("Are you sure?");
    expect(h.callService).toHaveBeenCalledTimes(1);
  });
  it("none and undefined do nothing", async () => {
    const h = mockHass({});
    await runAction(div, h, "switch.a", { action: "none" });
    await runAction(div, h, "switch.a", undefined);
    expect(h.callService).not.toHaveBeenCalled();
  });
});

describe("defaultTapAction", () => {
  it.each([
    ["switch.a", { action: "toggle" }],
    ["button.wake", { action: "perform-action", perform_action: "button.press", target: { entity_id: "button.wake" } }],
    ["script.go", { action: "perform-action", perform_action: "script.turn_on", target: { entity_id: "script.go" } }],
    ["sensor.t", { action: "more-info" }],
    [undefined, { action: "none" }],
  ])("defaultTapAction(%s)", (id, a) => expect(defaultTapAction(id as any)).toEqual(a));
});
