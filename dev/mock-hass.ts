import type { HassEntity, HomeAssistant } from "../src/ha/types";

/** One compressed history row, as HA returns it with `minimal_response` (`lu` in epoch seconds). */
export interface HistoryRow {
  s: string;
  lu: number;
}

export interface MockHass {
  readonly hass: HomeAssistant;
  setState(id: string, state: string, attrs?: object): void;
  subscribe(cb: (h: HomeAssistant) => void): void;
}

export interface MockHassOptions {
  /** Past states per entity (oldest first), e.g. a scenario's pre-filled 24 h. */
  history?: Record<string, HistoryRow[]>;
}

/** Rows kept per entity: a bit over 24 h at one row per simulated minute. */
const RING_SIZE = 1600;

const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * A stand-in for the `hass` object HA hands to cards. Every `setState` produces a new `hass`
 * (and a new `states` map) so cards' identity checks see the change; subscribers are notified
 * once per microtask, so a scenario tick that sets many entities causes one render pass.
 */
export function createMockHass(initial: Record<string, HassEntity>, opts: MockHassOptions = {}): MockHass {
  const listeners: Array<(h: HomeAssistant) => void> = [];
  const ring = new Map<string, HistoryRow[]>();
  let pending = false;

  const record = (id: string, row: HistoryRow): void => {
    let rows = ring.get(id);
    if (!rows) ring.set(id, (rows = []));
    rows.push(row);
    if (rows.length > RING_SIZE) rows.splice(0, rows.length - RING_SIZE);
  };
  for (const [id, rows] of Object.entries(opts.history ?? {})) for (const row of rows) record(id, row);

  const callService: HomeAssistant["callService"] = async (domain, service, data, target) => {
    console.info("[mock] callService", `${domain}.${service}`, data ?? {}, target ?? {});
    const raw = (target?.entity_id ?? data?.entity_id) as string | string[] | undefined;
    const ids = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
    for (const id of ids) {
      const cur = hass.states[id];
      if (!cur) continue;
      if (domain === "homeassistant" && service === "toggle") {
        if (cur.state === "on" || cur.state === "off") setState(id, cur.state === "on" ? "off" : "on");
      } else if (domain === "button" && service === "press") {
        setState(id, new Date().toISOString());
      }
    }
    return undefined;
  };

  const callWS = async <T>(msg: Record<string, unknown>): Promise<T> => {
    if (msg.type !== "history/history_during_period") {
      throw new Error(`mock callWS: unsupported message type ${String(msg.type)}`);
    }
    const start = Date.parse(String(msg.start_time)) / 1000;
    const end = msg.end_time ? Date.parse(String(msg.end_time)) / 1000 : Infinity;
    const out: Record<string, HistoryRow[]> = {};
    for (const id of (msg.entity_ids as string[]) ?? []) {
      const rows = ring.get(id) ?? [];
      const inside = rows.filter((r) => r.lu >= start && r.lu <= end);
      // Like HA, include the state that was current at start_time (stamped at start_time).
      const before = rows.filter((r) => r.lu < start).pop();
      out[id] = before ? [{ s: before.s, lu: start }, ...inside] : inside;
    }
    return out as T;
  };

  let hass: HomeAssistant = {
    states: { ...initial },
    locale: { language: "en", time_format: "12" },
    callService,
    callWS,
    formatEntityState: (stateObj, state) => capitalize(state ?? stateObj.state),
  };

  const notify = (): void => {
    if (pending) return;
    pending = true;
    queueMicrotask(() => {
      pending = false;
      for (const cb of listeners) cb(hass);
    });
  };

  function setState(id: string, state: string, attrs?: object): void {
    const prev = hass.states[id];
    const now = new Date().toISOString();
    const changed = !prev || prev.state !== state;
    const entity: HassEntity = {
      entity_id: id,
      state,
      attributes: { ...(prev?.attributes ?? {}), ...(attrs ?? {}) },
      last_changed: changed ? now : prev.last_changed,
      last_updated: now,
    };
    hass = { ...hass, states: { ...hass.states, [id]: entity } };
    record(id, { s: state, lu: Date.now() / 1000 });
    notify();
  }

  return {
    get hass() {
      return hass;
    },
    setState,
    subscribe(cb) {
      listeners.push(cb);
    },
  };
}
