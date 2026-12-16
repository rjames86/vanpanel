import type { HassEntity } from "../src/ha/types";
import type { HistoryRow } from "./mock-hass";

/**
 * "Boondocking · Sunny": parked off-grid on a clear day. Solar follows a daylight sine
 * (sunrise 06:30, peak ~500 W at 13:00, sunset 19:30), the fridge compressor cycles the DC
 * load between ~70 and ~200 W, a small AC load runs mornings and evenings, and the battery
 * (300 Ah x 12.8 V LiFePO4) integrates the difference. Tanks drift slowly.
 */
export const SCENARIO_NAME = "Boondocking · Sunny";

export const MINUTE = 60_000;
/** One real second is one simulated minute. */
export const SPEED = 60;
const PACK_WH = 300 * 12.8;
const SUNRISE = 6.5;
const SUNSET = 19.5;

type Attrs = Record<string, unknown>;

const STATIC: Record<string, { state: string; attrs: Attrs }> = {
  "sensor.shore_power": { state: "0", attrs: { friendly_name: "Shore", unit_of_measurement: "W" } },
  "switch.dc1": { state: "on", attrs: { friendly_name: "DC1" } },
  "switch.dc2": { state: "on", attrs: { friendly_name: "DC2" } },
  "switch.dc3": { state: "on", attrs: { friendly_name: "DC3" } },
  "switch.dc4": { state: "off", attrs: { friendly_name: "DC4" } },
  "switch.dc5": { state: "on", attrs: { friendly_name: "DC5" } },
  "switch.dc6": { state: "off", attrs: { friendly_name: "DC6" } },
  "switch.inverter": { state: "on", attrs: { friendly_name: "Inverter" } },
  "button.wake": { state: "unknown", attrs: { friendly_name: "Wake" } },
  "button.fan_power": { state: "unknown", attrs: { friendly_name: "Fan power" } },
  "button.fan_lid": { state: "unknown", attrs: { friendly_name: "Fan lid" } },
  "button.fan_direction": { state: "unknown", attrs: { friendly_name: "Fan direction" } },
  "button.fan_auto": { state: "unknown", attrs: { friendly_name: "Fan auto" } },
  "button.fan_speed_down": { state: "unknown", attrs: { friendly_name: "Fan speed down" } },
  "button.fan_speed_up": { state: "unknown", attrs: { friendly_name: "Fan speed up" } },
  "sensor.boot_count": { state: "17", attrs: { friendly_name: "System boot count" } },
  "sensor.battery_health": { state: "100", attrs: { friendly_name: "State of health", unit_of_measurement: "%" } },
  ...stressStates(),
};

/** Deliberately long names and big values for the "stress" preview page (fixed, not simulated). */
function stressStates(): Record<string, { state: string; attrs: Attrs }> {
  const w = (state: string, friendly_name: string) => ({ state, attrs: { friendly_name, unit_of_measurement: "W" } });
  return {
    "sensor.stress_aux_voltage": { state: "9999.9", attrs: { friendly_name: "Rear auxiliary battery bank voltage sensor", unit_of_measurement: "V" } },
    "sensor.stress_inverter_power": w("123456.7", "Inverter charger continuous output power"),
    "sensor.stress_solar": w("123456.7", "Roof solar array"),
    "sensor.stress_alternator": w("98765.4", "Alternator via DC-DC charger"),
    "sensor.stress_shore": w("88888.8", "Shore power inlet (campground)"),
    "sensor.stress_battery": w("-123456.7", "Rear auxiliary battery bank"),
    "sensor.stress_soc": { state: "9999", attrs: { friendly_name: "Rear auxiliary battery bank state of charge", unit_of_measurement: "%" } },
    "sensor.stress_status": { state: "Bulk charging with absorption pending", attrs: { friendly_name: "Charger status" } },
    "sensor.stress_remaining": { state: "12345d 23h", attrs: { friendly_name: "Time remaining" } },
    "sensor.stress_dc_load": w("77777.7", "DC distribution panel"),
    "sensor.stress_ac_load": w("66666.6", "Inverter AC outlets and microwave"),
    "sensor.stress_fridge": w("55555.5", "Compressor fridge and freezer"),
    "sensor.stress_fresh": { state: "100", attrs: { friendly_name: "Under-floor fresh water tank", unit_of_measurement: "%" } },
    "sensor.stress_grey": { state: "99", attrs: { friendly_name: "Shower and galley grey water tank", unit_of_measurement: "%" } },
    "sensor.stress_firmware": { state: "v12.345.6789-beta.42+build.20261126", attrs: { friendly_name: "Charge controller firmware version" } },
    "sensor.stress_serial": { state: "HQ2026-ABCDEFGHIJKLMNOPQRSTUVWXYZ", attrs: { friendly_name: "Battery monitor serial number" } },
    "sensor.stress_energy": { state: "1234567.89", attrs: { friendly_name: "Lifetime solar energy harvested", unit_of_measurement: "kWh" } },
    "switch.stress_heater": { state: "on", attrs: { friendly_name: "Diesel air heater and hot water boiler" } },
    "switch.stress_lights": { state: "off", attrs: { friendly_name: "Exterior awning and ground lights" } },
    "switch.stress_fan": { state: "on", attrs: { friendly_name: "Roof ventilation fan (rear bedroom)" } },
    "switch.stress_pump": { state: "off", attrs: { friendly_name: "Fresh water pump and accumulator" } },
    "button.stress_reset": { state: "unknown", attrs: { friendly_name: "Reset battery monitor statistics" } },
    "switch.stress_inverter": { state: "on", attrs: { friendly_name: "Inverter charger remote on/off switch" } },
  };
}

const UNITS: Record<string, Attrs> = {
  "sensor.solar_power": { friendly_name: "Solar", unit_of_measurement: "W" },
  "sensor.solar_voltage": { friendly_name: "Solar voltage", unit_of_measurement: "V" },
  "sensor.solar_yield_today": { friendly_name: "Today yield", unit_of_measurement: "kWh" },
  "sensor.dc_load_power": { friendly_name: "DC load", unit_of_measurement: "W" },
  "sensor.ac_load_power": { friendly_name: "AC load", unit_of_measurement: "W" },
  "sensor.battery_power": { friendly_name: "Battery", unit_of_measurement: "W" },
  "sensor.battery_soc": { friendly_name: "Battery SoC", unit_of_measurement: "%" },
  "sensor.battery_voltage": { friendly_name: "Voltage", unit_of_measurement: "V" },
  "sensor.battery_current": { friendly_name: "Current", unit_of_measurement: "A" },
  "sensor.battery_state": { friendly_name: "Battery state" },
  "sensor.battery_time_remaining": { friendly_name: "Battery time to full or empty" },
  "sensor.system_temperature": { friendly_name: "System temperature", unit_of_measurement: "°C" },
  "sensor.fresh_water_level": { friendly_name: "Fresh water", unit_of_measurement: "%" },
  "sensor.grey_water_level": { friendly_name: "Grey water", unit_of_measurement: "%" },
  "sensor.black_water_level": { friendly_name: "Black water", unit_of_measurement: "%" },
};

/** Local hour of day as a fraction, e.g. 13.5 for 13:30. */
function hourOf(t: number): number {
  const d = new Date(t);
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

/** Deterministic wobble in [-1, 1] so runs and screenshots repeat. */
function wobble(t: number, period: number, phase = 0): number {
  return Math.sin((2 * Math.PI * t) / period + phase);
}

export function solarWatts(t: number): number {
  const h = hourOf(t);
  if (h <= SUNSET && h >= SUNRISE) {
    const sun = Math.sin((Math.PI * (h - SUNRISE)) / (SUNSET - SUNRISE));
    return Math.max(0, 500 * sun * (0.98 + 0.02 * wobble(t, 95 * MINUTE)));
  }
  return 0;
}

/** Fridge compressor: on ~35 of every 120 minutes (on top of ~70 W of base DC load). */
export function dcLoadWatts(t: number): number {
  const cycle = (t / MINUTE) % 120;
  return cycle < 35 ? 193 + 2 * wobble(t, 29 * MINUTE) : 72 + 2 * wobble(t, 41 * MINUTE, 1);
}

/** Inverter loads (coffee/laptop in the morning, TV in the evening). */
export function acLoadWatts(t: number, inverterOn: boolean): number {
  if (!inverterOn) return 0;
  const h = hourOf(t);
  return (h >= 7 && h < 9) || (h >= 18 && h < 22.5) ? 65 : 0;
}

function duration(hours: number): string {
  if (!Number.isFinite(hours) || hours < 0) return "—";
  const total = Math.round(hours * 60);
  const d = Math.floor(total / 1440);
  const h = Math.floor((total % 1440) / 60);
  const m = total % 60;
  return d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
}

export interface ScenarioState {
  t: number;
  soc: number;
  yieldWh: number;
  start: number;
}

/** Entity states at simulated time `t`; integrates SoC and solar yield in `s` since `s.t`. */
export function advance(s: ScenarioState, t: number, inverterOn: boolean): Record<string, string> {
  const dtH = Math.max(0, t - s.t) / 3600e3;
  if (new Date(t).getDate() !== new Date(s.t).getDate()) s.yieldWh = 0;
  const dc = dcLoadWatts(t);
  const ac = acLoadWatts(t, inverterOn);
  let solar = solarWatts(t);
  let battery = solar - dc - ac;
  // A full pack stops charging; the charge controller throttles solar to the loads.
  if (s.soc >= 100 && battery > 0) {
    solar = dc + ac;
    battery = 0;
  }
  s.soc = Math.min(100, Math.max(0, s.soc + ((battery * dtH) / PACK_WH) * 100));
  s.yieldWh += solar * dtH;
  s.t = t;

  const voltage = 12.9 + 0.5 * (s.soc / 100) + (battery / 1000) * 0.4;
  const current = battery / voltage;
  const state = battery > 5 ? "charging" : battery < -5 ? "discharging" : "idle";
  const remaining =
    state === "charging"
      ? duration(((100 - s.soc) / 100) * PACK_WH / battery)
      : state === "discharging"
        ? duration(((s.soc - 10) / 100) * PACK_WH / -battery)
        : "";
  const minutes = (t - s.start) / MINUTE;
  const tank = (startPct: number, perHour: number) => String(Math.round(Math.min(100, Math.max(0, startPct + (perHour * minutes) / 60))));

  return {
    "sensor.solar_power": String(Math.round(solar)),
    "sensor.solar_voltage": solar >= 1 ? (37.6 + 0.6 * wobble(t, 150 * MINUTE)).toFixed(1) : "0.0",
    "sensor.solar_yield_today": (s.yieldWh / 1000).toFixed(2),
    "sensor.dc_load_power": String(Math.round(dc)),
    "sensor.ac_load_power": String(Math.round(ac)),
    "sensor.battery_power": String(Math.round(battery)),
    "sensor.battery_soc": String(Math.round(s.soc)),
    "sensor.battery_voltage": voltage.toFixed(1),
    "sensor.battery_current": current.toFixed(1),
    "sensor.battery_state": state,
    "sensor.battery_time_remaining": remaining,
    "sensor.system_temperature": (24 + (battery > 0 ? battery / 200 : -battery / 120) + 0.5 * wobble(t, 97 * MINUTE)).toFixed(0),
    "sensor.fresh_water_level": tank(82, -0.25),
    "sensor.grey_water_level": tank(34, 0.18),
    "sensor.black_water_level": tank(12, 0.05),
  };
}

function entity(id: string, state: string, attrs: Attrs, t: number): HassEntity {
  const stamp = new Date(t).toISOString();
  return { entity_id: id, state, attributes: attrs, last_changed: stamp, last_updated: stamp };
}

export interface Scenario {
  initial: Record<string, HassEntity>;
  history: Record<string, HistoryRow[]>;
  /** States for simulated time `t` (call once per tick, with increasing `t`). */
  step(t: number, inverterOn: boolean): Record<string, string>;
  attrs(id: string): Attrs | undefined;
}

/**
 * Build the scenario starting at `start` (epoch ms, simulated): runs the model minute by minute
 * over the previous 24 h to pre-fill history, so charts are full from the first render.
 */
export function createScenario(start: number, startSoc = 26): Scenario {
  const s: ScenarioState = { t: start - 24 * 3600e3, soc: startSoc, yieldWh: 0, start };
  const history: Record<string, HistoryRow[]> = {};
  let states: Record<string, string> = {};
  for (let t = s.t; t <= start; t += MINUTE) {
    states = advance(s, t, true);
    for (const [id, v] of Object.entries(states)) (history[id] ??= []).push({ s: v, lu: t / 1000 });
  }
  const initial: Record<string, HassEntity> = {};
  for (const [id, v] of Object.entries(states)) initial[id] = entity(id, v, UNITS[id] ?? {}, start);
  for (const [id, { state, attrs }] of Object.entries(STATIC)) {
    initial[id] = entity(id, state, attrs, start);
    history[id] = [{ s: state, lu: (start - 24 * 3600e3) / 1000 }];
  }
  return {
    initial,
    history,
    step: (t, inverterOn) => advance(s, t, inverterOn),
    attrs: (id) => UNITS[id],
  };
}

/** Today (local) at `hhmm` ("07:20"), as epoch ms. */
export function todayAt(hhmm: string, base = new Date()): number {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(base);
  d.setHours(h ?? 7, m ?? 20, 0, 0);
  return d.getTime();
}

/**
 * Replace the global `Date` so "now" is simulated time: `start` plus real elapsed time x SPEED
 * (or frozen at `start`). Cards read `Date.now()` / `new Date()`, so the header clock and
 * history windows follow the scenario.
 */
export function installSimClock(start: number, frozen = false): () => number {
  const RealDate = Date;
  const realStart = performance.now();
  const now = (): number => (frozen ? start : start + (performance.now() - realStart) * SPEED);
  class SimDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(now());
      else super(...(args as [string | number | Date]));
    }
    static now(): number {
      return now();
    }
  }
  globalThis.Date = SimDate as DateConstructor;
  return now;
}
