import { describe, expect, it } from "vitest";
import "../src/cards/history";
import { PREFIX } from "../src/name";
import { mockHass, mount } from "./helpers";

describe("history card", () => {
  it("fetches once, not on every hass update; renders a path without NaN", async () => {
    const h = mockHass({ "sensor.s": { state: "5", attributes: { unit_of_measurement: "W" } } });
    (h.callWS as any).mockResolvedValue({
      "sensor.s": [
        { s: "1", lu: Date.now() / 1000 - 3600 },
        { s: "unknown", lu: Date.now() / 1000 - 1800 },
        { s: "5", lu: Date.now() / 1000 },
      ],
    });
    const el = await mount<any>(`${PREFIX}-history`, { type: "x", title: "Solar", entities: ["sensor.s"] }, h);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    el.hass = { ...h, states: { ...h.states } };
    await el.updateComplete;
    expect(h.callWS).toHaveBeenCalledTimes(1);
    expect(el.shadowRoot!.querySelector("path.area")!.getAttribute("d")).toMatch(/^M/);
    expect(el.shadowRoot!.innerHTML).not.toContain("NaN");
    expect(el.shadowRoot!.textContent).toContain("Solar");
  });
  it("the first series defaults to the theme accent; later series keep the named sequence", async () => {
    const h = mockHass({ "sensor.a": "1", "sensor.b": "2" });
    const now = Date.now() / 1000;
    (h.callWS as any).mockResolvedValue({
      "sensor.a": [{ s: "1", lu: now - 60 }, { s: "2", lu: now }],
      "sensor.b": [{ s: "3", lu: now - 60 }, { s: "4", lu: now }],
    });
    const el = await mount<any>(`${PREFIX}-history`, { type: "x", entities: ["sensor.a", "sensor.b"] }, h);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    const lines = el.shadowRoot!.querySelectorAll("path.line");
    expect(lines[0].getAttribute("style")).toContain("var(--vu-theme-accent)");
    expect(lines[1].getAttribute("style")).toContain("var(--vu-blue)");
  });
  it("no data message", async () => {
    const h = mockHass({});
    (h.callWS as any).mockResolvedValue({});
    const el = await mount<any>(`${PREFIX}-history`, { type: "x", entities: ["sensor.none"] }, h);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain("No data");
  });
  it("refetches on config change and rejects bad config", async () => {
    const h = mockHass({});
    (h.callWS as any).mockResolvedValue({});
    const el = await mount<any>(`${PREFIX}-history`, { type: "x", entities: ["sensor.a"] }, h);
    await new Promise((r) => setTimeout(r));
    el.setConfig({ type: "x", entities: ["sensor.a", "sensor.b"], hours: 6 });
    await el.updateComplete;
    await new Promise((r) => setTimeout(r));
    expect(h.callWS).toHaveBeenCalledTimes(2);
    expect(() => el.setConfig({ type: "x", entities: [] })).toThrow();
  });
  it("extends a stale last value to now (path reaches full width)", async () => {
    const h = mockHass({});
    (h.callWS as any).mockResolvedValue({ "sensor.s": [{ s: "4", lu: Date.now() / 1000 - 7200 }] });
    const el = await mount<any>(`${PREFIX}-history`, { type: "x", entities: ["sensor.s"] }, h);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    const d = el.shadowRoot!.querySelector("path.line")!.getAttribute("d")!;
    expect(d).toMatch(/L300,/);
  });
  it("does not recompute paths on repeated hass updates", async () => {
    const h = mockHass({ "sensor.s": "1" });
    (h.callWS as any).mockResolvedValue({ "sensor.s": [{ s: "1", lu: Date.now() / 1000 - 60 }] });
    const el = await mount<any>(`${PREFIX}-history`, { type: "x", entities: ["sensor.s"] }, h);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    const before = el.memoMisses;
    for (let i = 0; i < 10; i++) {
      el.hass = { ...h, states: { ...h.states, "sensor.s": { ...h.states["sensor.s"], state: String(i) } } };
      await el.updateComplete;
    }
    expect(el.memoMisses).toBe(before);
    expect(h.callWS).toHaveBeenCalledTimes(1);
  });
  it("refetches right away when re-attached, without waiting for the 5-minute timer", async () => {
    const h = mockHass({ "sensor.s": "1" });
    (h.callWS as any).mockResolvedValue({ "sensor.s": [{ s: "1", lu: Date.now() / 1000 - 60 }] });
    const el = await mount<any>(`${PREFIX}-history`, { type: "x", entities: ["sensor.s"] }, h);
    await new Promise((r) => setTimeout(r));
    expect(h.callWS).toHaveBeenCalledTimes(1);
    el.remove();
    document.body.appendChild(el);
    await new Promise((r) => setTimeout(r));
    expect(h.callWS).toHaveBeenCalledTimes(2);
    el.remove();
  });
});
