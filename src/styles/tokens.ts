import { css, unsafeCSS } from "lit";
import { PREFIX } from "../name";

const defaults: Record<string, string> = {
  bg: "#0e1420",
  surface: "#1a2232",
  "surface-raised": "#222b3d",
  border: "rgba(255,255,255,0.06)",
  text: "#e8edf5",
  muted: "#8a94a8",
  green: "#5cc56b",
  blue: "#4fa3f7",
  amber: "#f0b429",
  red: "#e5534b",
  grey: "#9aa5b8",
  radius: "10px",
  "radius-sm": "8px",
  pad: "16px",
  gap: "8px",
  "label-size": "11px",
  "label-spacing": "0.18em",
  "value-size": "32px",
  "unit-size": "11px",
  font: "var(--ha-font-family-body, system-ui, sans-serif)",
};

const declarations = Object.entries(defaults)
  .map(([name, value]) => `--vu-${name}: var(--${PREFIX}-${name}, ${value});`)
  .join("\n  ");

export const tokens = css`
  :host {
    ${unsafeCSS(declarations)}
    --vu-accent: var(--vu-green);
    --vu-card-surface: var(--vu-surface);
    /* Fill the grid cell Home Assistant gives the card (sections view sizes the cell, not the card). */
    display: block;
    height: 100%;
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
    /* Tiles are press targets: no text selection, iOS callout or tap flash on long-press. */
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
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
