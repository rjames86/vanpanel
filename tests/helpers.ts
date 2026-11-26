import { vi } from "vitest";
import type { HassEntity, HomeAssistant } from "../src/ha/types";

export function mockHass(
  states: Record<string, string | Partial<HassEntity>>,
  overrides: Partial<HomeAssistant> = {},
): HomeAssistant {
  const built: Record<string, HassEntity> = {};
  for (const [id, v] of Object.entries(states)) {
    const p = typeof v === "string" ? { state: v, attributes: {} } : v;
    built[id] = {
      entity_id: id,
      state: "unknown",
      attributes: {},
      last_changed: "2026-01-01T00:00:00Z",
      last_updated: "2026-01-01T00:00:00Z",
      ...p,
    };
  }
  return {
    states: built,
    locale: { language: "en", time_format: "12" },
    callService: vi.fn(async () => undefined),
    callWS: vi.fn(async () => undefined as any),
    formatEntityState: (s: HassEntity) => s.state.charAt(0).toUpperCase() + s.state.slice(1),
    ...overrides,
  };
}
