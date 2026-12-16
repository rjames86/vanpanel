import { describe, expect, it, vi } from "vitest";
import { createMockHass } from "../dev/mock-hass";
import { PAGES, rowsHeight } from "../dev/pages";
import { advance, createScenario, dcLoadWatts, MINUTE, solarWatts, todayAt } from "../dev/scenario";

const DAY = new Date(2026, 10, 26);

describe("scenario", () => {
  it("solar follows a daylight sine peaking near 500 W at 13:00", () => {
    expect(solarWatts(todayAt("13:00", DAY))).toBeGreaterThan(480);
    expect(solarWatts(todayAt("13:00", DAY))).toBeLessThanOrEqual(500);
    expect(solarWatts(todayAt("09:00", DAY))).toBeLessThan(solarWatts(todayAt("13:00", DAY)));
    expect(solarWatts(todayAt("03:00", DAY))).toBe(0);
    expect(solarWatts(todayAt("21:00", DAY))).toBe(0);
  });

  it("DC load cycles between ~70 and ~200 W", () => {
    const values = Array.from({ length: 240 }, (_, i) => dcLoadWatts(todayAt("00:00", DAY) + i * MINUTE));
    expect(Math.min(...values)).toBeGreaterThanOrEqual(68);
    expect(Math.max(...values)).toBeLessThanOrEqual(200);
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(100);
  });

  it("battery power is solar minus loads and SoC integrates over a 300 Ah x 12.8 V pack", () => {
    const t0 = todayAt("12:00", DAY);
    const s = { t: t0, soc: 50, yieldWh: 0, start: t0 };
    const t1 = t0 + 60 * MINUTE;
    const out = advance(s, t1, true);
    const expected = solarWatts(t1) - dcLoadWatts(t1);
    expect(Number(out["sensor.battery_power"])).toBe(Math.round(expected));
    // one hour at P watts moves SoC by P / 3840 Wh * 100 %
    expect(s.soc).toBeCloseTo(50 + (expected / 3840) * 100, 5);
    expect(out["sensor.battery_state"]).toBe("charging");
    expect(Number(out["sensor.battery_current"])).toBeCloseTo(expected / Number(out["sensor.battery_voltage"]), 0);
  });

  it("starts at the given time with tanks at 82/34/12 % and 24 h of pre-filled history", () => {
    const start = todayAt("07:20", DAY);
    const sc = createScenario(start);
    expect(sc.initial["sensor.fresh_water_level"]!.state).toBe("82");
    expect(sc.initial["sensor.grey_water_level"]!.state).toBe("34");
    expect(sc.initial["sensor.black_water_level"]!.state).toBe("12");
    expect(sc.initial["switch.inverter"]!.state).toBe("on");
    const soc = sc.history["sensor.battery_soc"]!;
    expect(soc.length).toBe(24 * 60 + 1);
    expect(soc[0]!.lu).toBe((start - 24 * 3600e3) / 1000);
    expect(soc[soc.length - 1]!.lu).toBe(start / 1000);
  });
});

describe("mock hass", () => {
  const entity = (id: string, state: string) => ({
    entity_id: id,
    state,
    attributes: {},
    last_changed: "",
    last_updated: "",
  });

  it("toggles switches, presses buttons, and notifies subscribers with a new hass", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const m = createMockHass({ "switch.dc1": entity("switch.dc1", "on"), "button.wake": entity("button.wake", "unknown") });
    const seen: unknown[] = [];
    m.subscribe((h) => seen.push(h));
    const before = m.hass;
    await m.hass.callService("homeassistant", "toggle", { entity_id: "switch.dc1" });
    await m.hass.callService("button", "press", undefined, { entity_id: "button.wake" });
    await Promise.resolve();
    expect(m.hass).not.toBe(before);
    expect(m.hass.states["switch.dc1"]!.state).toBe("off");
    expect(m.hass.states["button.wake"]!.state).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(seen.at(-1)).toBe(m.hass);
    expect(m.hass.formatEntityState!(m.hass.states["switch.dc1"]!)).toBe("Off");
  });

  it("answers history_during_period from the ring buffer, with the state at start_time first", async () => {
    const m = createMockHass(
      { "sensor.x": entity("sensor.x", "3") },
      { history: { "sensor.x": [{ s: "1", lu: 100 }, { s: "2", lu: 200 }, { s: "3", lu: 300 }] } },
    );
    const resp = await m.hass.callWS<Record<string, Array<{ s: string; lu: number }>>>({
      type: "history/history_during_period",
      start_time: new Date(150_000).toISOString(),
      end_time: new Date(300_000).toISOString(),
      entity_ids: ["sensor.x"],
    });
    expect(resp["sensor.x"]).toEqual([
      { s: "1", lu: 150 },
      { s: "2", lu: 200 },
      { s: "3", lu: 300 },
    ]);
  });
});

describe("pages", () => {
  it("defines energy, control, stress and buttons with three sections each", () => {
    expect(Object.keys(PAGES)).toEqual(["energy", "control", "stress", "buttons"]);
    for (const page of Object.values(PAGES)) expect(page.sections).toHaveLength(3);
    expect(rowsHeight(8)).toBe(504);
  });

  it("every entity the stress page names exists in the scenario", () => {
    const ids = new Set<string>();
    const visit = (v: unknown, key = ""): void => {
      if (typeof v === "string" && ["entity", "soc", "badge", "status", "secondary"].includes(key) && /^[a-z_]+\.[a-z0-9_]+$/.test(v)) ids.add(v);
      else if (Array.isArray(v)) v.forEach((x) => visit(x));
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) visit(x, k);
    };
    visit(PAGES.stress!.sections);
    const sc = createScenario(todayAt("07:20", DAY));
    expect(ids.size).toBeGreaterThan(15);
    for (const id of ids) expect(sc.initial[id], id).toBeDefined();
  });
});
