import type { HomeAssistant } from "./types";

export type Point = { t: number; v: number };

type RawHistory = Record<string, Array<{ s: string; lu?: number; lc?: number }>>;

/** Turn a compressed `history_during_period` response into numeric series; non-numeric states are dropped. */
export function parseHistory(resp: RawHistory): Record<string, Point[]> {
  const out: Record<string, Point[]> = {};
  for (const [id, rows] of Object.entries(resp ?? {})) {
    const points: Point[] = [];
    for (const row of rows) {
      const stamp = row.lu ?? row.lc;
      const v = row.s === "" || row.s == null ? NaN : Number(row.s);
      if (stamp === undefined || !Number.isFinite(v) || !Number.isFinite(stamp)) continue;
      points.push({ t: stamp * 1000, v });
    }
    out[id] = points;
  }
  return out;
}

export async function fetchHistory(
  hass: HomeAssistant,
  entityIds: string[],
  hours: number,
  now = Date.now(),
): Promise<Record<string, Point[]>> {
  const resp = await hass.callWS<RawHistory>({
    type: "history/history_during_period",
    start_time: new Date(now - hours * 3600e3).toISOString(),
    end_time: new Date(now).toISOString(),
    entity_ids: entityIds,
    minimal_response: true,
    no_attributes: true,
    significant_changes_only: false,
  });
  return parseHistory(resp ?? {});
}
