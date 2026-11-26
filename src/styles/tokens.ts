import { css, unsafeCSS } from "lit";
import { PREFIX } from "../name";

const defaults: Record<string, string> = {
  bg: "#0e1420",
  surface: "#161e2e",
  "surface-raised": "#1d273a",
  border: "rgba(255,255,255,0.06)",
  text: "#e8edf5",
  muted: "#8a94a8",
  green: "#34d399",
  blue: "#60a5fa",
  amber: "#fbbf24",
  red: "#f87171",
  grey: "#64748b",
  radius: "14px",
  "radius-sm": "10px",
  pad: "16px",
  gap: "8px",
  "label-size": "11px",
  "label-spacing": "0.18em",
  "value-size": "40px",
  "unit-size": "13px",
  font: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
};

const declarations = Object.entries(defaults)
  .map(([name, value]) => `--vu-${name}: var(--${PREFIX}-${name}, ${value});`)
  .join("\n  ");

export const tokens = css`
  :host {
    ${unsafeCSS(declarations)}
    --vu-accent: var(--vu-green);
    --vu-card-surface: var(--vu-surface);
  }
`;

export const shared = css`
  .label {
    text-transform: uppercase;
    color: var(--vu-muted);
    font-size: var(--vu-label-size);
    letter-spacing: var(--vu-label-spacing);
    font-weight: 600;
  }
  .value {
    font-size: var(--vu-value-size);
    font-weight: 300;
    font-variant-numeric: tabular-nums;
  }
  .unit {
    font-size: var(--vu-unit-size);
    text-transform: uppercase;
    color: var(--vu-accent);
    font-weight: 600;
  }
  .tile {
    background: var(--vu-card-surface);
    border: 1px solid var(--vu-border);
    border-radius: var(--vu-radius);
    padding: var(--vu-pad);
  }
  .dim {
    opacity: 0.4;
  }
`;

const NAMED = new Set(["green", "blue", "amber", "red", "grey"]);

export function accentColor(accent?: string): string {
  if (!accent) return "var(--vu-green)";
  return NAMED.has(accent) ? `var(--vu-${accent})` : accent;
}
