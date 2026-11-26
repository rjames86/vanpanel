import type { HassEntity, HomeAssistant } from "./types";

export interface FormattedState {
  available: boolean;
  value: string;
  unit: string;
  raw: string;
  num: number | null;
  name: string;
  stateObj?: HassEntity;
}

export interface ReadEntityOptions {
  unit?: string;
  decimals?: number;
  attribute?: string;
}

const UNAVAILABLE = "—";
const NUMERIC = /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/;

export function domainOf(entityId: string): string {
  return entityId.split(".")[0] ?? "";
}

export function formatNumber(language: string | undefined, num: number, decimals?: number): string {
  const opts =
    decimals !== undefined
      ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
      : { maximumFractionDigits: 1 };
  return new Intl.NumberFormat(language, opts).format(num);
}

export function readEntity(
  hass: HomeAssistant,
  entityId: string | undefined,
  opts: ReadEntityOptions = {},
): FormattedState {
  const stateObj = entityId ? hass.states[entityId] : undefined;
  const name = String(stateObj?.attributes.friendly_name ?? entityId ?? "");
  const rawValue = opts.attribute ? stateObj?.attributes[opts.attribute] : stateObj?.state;

  if (!stateObj || rawValue === undefined || rawValue === null || rawValue === "unavailable" || rawValue === "unknown") {
    return { available: false, value: UNAVAILABLE, unit: opts.unit ?? "", raw: String(rawValue ?? ""), num: null, name, stateObj };
  }

  const raw = String(rawValue);
  const isNumeric = NUMERIC.test(raw.trim()) && Number.isFinite(parseFloat(raw));

  if (isNumeric) {
    const num = parseFloat(raw);
    const unit = opts.unit ?? String(stateObj.attributes.unit_of_measurement ?? "");
    return { available: true, value: formatNumber(hass.locale.language, num, opts.decimals), unit, raw, num, name, stateObj };
  }

  const value = opts.attribute ? raw : (hass.formatEntityState?.(stateObj) ?? raw);
  return { available: true, value, unit: opts.unit ?? "", raw, num: null, name, stateObj };
}
