import { describe, expect, it } from "vitest";
import { fetchHistory, parseHistory } from "../src/ha/history";
import { mockHass } from "./helpers";

describe("history data", () => {
  it("parses compressed history and drops gaps", () =>
    expect(parseHistory({ "sensor.s": [{ s: "10", lu: 1 }, { s: "unavailable", lu: 2 }, { s: "12.5", lu: 3 }] })).toEqual({
      "sensor.s": [{ t: 1000, v: 10 }, { t: 3000, v: 12.5 }],
    }));
  it("fetchHistory sends one ws call", async () => {
    const h = mockHass({});
    (h.callWS as any).mockResolvedValue({});
    await fetchHistory(h, ["sensor.s"], 24, Date.UTC(2026, 10, 26, 12));
    expect(h.callWS).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "history/history_during_period",
        entity_ids: ["sensor.s"],
        start_time: "2026-11-25T12:00:00.000Z",
        end_time: "2026-11-26T12:00:00.000Z",
      }),
    );
  });
});
