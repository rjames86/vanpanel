import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/cards/header";
import { PREFIX } from "../src/name";
import { mockHass, mount } from "./helpers";

describe("header card", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 26, 7, 21, 5));
  });
  afterEach(() => {
    document.body.innerHTML = "";
    vi.useRealTimers();
  });

  it("12 h time, date line, title", async () => {
    const el = await mount<any>(`${PREFIX}-header`, { type: "x", title: "Sprinter", subtitle: "Van" }, mockHass({}));
    const t = el.shadowRoot!.textContent!;
    expect(t).toContain("7:21");
    expect(t).toMatch(/AM/);
    expect(t).toContain("THU · NOV 26 · 2026");
    expect(t).toContain("Sprinter");
    expect(t).toContain("Van");
  });

  it("24 h override", async () => {
    vi.setSystemTime(new Date(2026, 10, 26, 19, 5));
    const el = await mount<any>(`${PREFIX}-header`, { type: "x", clock: "24" }, mockHass({}));
    expect(el.shadowRoot!.textContent).toContain("19:05");
  });

  it("ticks to the next minute and stops when removed", async () => {
    const el = await mount<any>(`${PREFIX}-header`, { type: "x" }, mockHass({}));
    vi.advanceTimersByTime(60_000);
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain("7:22");
    el.remove();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("rejects an invalid clock value", () => {
    const el = document.createElement(`${PREFIX}-header`) as any;
    expect(() => el.setConfig({ type: "x", clock: "13" })).toThrow(/clock/);
  });

  it("re-renders when hass.locale changes", async () => {
    const el = await mount<any>(`${PREFIX}-header`, { type: "x" }, mockHass({}));
    expect(el.shadowRoot!.textContent).toContain("7:21");
    el.hass = mockHass({}, { locale: { language: "en", time_format: "24" } });
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain("07:21");
  });

  it("a minute tick batched with a hass update (same locale) still shows the new minute", async () => {
    const el = await mount<any>(`${PREFIX}-header`, { type: "x" }, mockHass({}));
    expect(el.shadowRoot!.textContent).toContain("7:21");
    vi.advanceTimersByTime(55_100); // fires the tick at 7:22:00 (+ a few ms)
    el.hass = mockHass({ "sensor.a": "1" }, { locale: el.hass.locale });
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain("7:22");
  });

  it("shows the current time immediately when re-attached later", async () => {
    const el = await mount<any>(`${PREFIX}-header`, { type: "x" }, mockHass({}));
    el.remove();
    vi.setSystemTime(new Date(2026, 10, 26, 8, 40, 5));
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain("8:40");
    el.hass = mockHass({ "sensor.a": "1" }, { locale: el.hass.locale });
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain("8:40");
  });

  it("refreshes the time when the page becomes visible again", async () => {
    const el = await mount<any>(`${PREFIX}-header`, { type: "x" }, mockHass({}));
    vi.setSystemTime(new Date(2026, 10, 26, 9, 2, 0));
    document.dispatchEvent(new Event("visibilitychange"));
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain("9:02");
    el.remove();
    expect(vi.getTimerCount()).toBe(0);
  });
});
