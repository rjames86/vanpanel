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
    /* The colour preset's accent (see presets.ts); a card's own accent defaults to it. */
    --vu-theme-accent: var(--${unsafeCSS(PREFIX)}-accent, var(--vu-green));
    --vu-accent: var(--vu-theme-accent);
    --vu-card-surface: var(--vu-surface);
    /* Fill the grid cell Home Assistant gives the card (sections view sizes the cell, not the card). */
    display: block;
    height: 100%;
  }
`;

export const shared = css`
  /* Single-line text: never wraps or spills out of its box; ends in an ellipsis instead. */
  .label,
  .ellipsis {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
    max-width: 100%;
  }
  .label {
    text-transform: uppercase;
    color: var(--vu-muted);
    font-size: var(--vu-label-size);
    letter-spacing: var(--vu-label-spacing);
    font-weight: 600;
  }
  /*
   * Big values shrink to fit their tile (the nearest size container) instead of overflowing:
   * the smaller of a share of the tile width and the width the text needs (from --fit-chars and
   * --fit-unit, set by fitVars()), never above the normal size and never below 18px. At normal
   * sizes this resolves to --vu-value-size; past the floor, the ellipsis is the last resort.
   */
  .value {
    --fit-room: calc(100cqi - var(--fit-unit, 0) * 8px - 6px);
    font-size: clamp(18px, min(20cqi, calc(var(--fit-room) / (var(--fit-chars, 1) * 0.62))), var(--vu-value-size));
    font-weight: 300;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }
  .unit {
    flex: none;
    white-space: nowrap;
    font-size: var(--vu-unit-size);
    text-transform: uppercase;
    color: var(--vu-accent);
    font-weight: 600;
  }
  .tile {
    /* Text inside sizes against the tile's width (cqi units). */
    container-type: inline-size;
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

/** Inline custom properties for a value that shrinks to fit: its length and its unit's length. */
export function fitVars(text: string, unit = ""): string {
  return `--fit-chars:${Math.max(1, text.length)};--fit-unit:${unit.length}`;
}

const NAMED = new Set(["green", "blue", "amber", "red", "grey"]);

/** CSS colour for an accent option: a named colour, any CSS colour, or (unset) the theme accent. */
export function accentColor(accent?: string): string {
  if (!accent) return "var(--vu-theme-accent)";
  return NAMED.has(accent) ? `var(--vu-${accent})` : accent;
}
