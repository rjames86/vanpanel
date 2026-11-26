import { css, html, nothing } from "lit";
import { VanCard } from "../base/van-card";
import type { BaseCardConfig } from "../ha/types";
import { PREFIX } from "../name";
import { defineCard } from "../register";
import { fitVars } from "../styles/tokens";
import { ringDash } from "../util/geometry";
import { severityColor, type Severity } from "../util/severity";

export interface RingConfig extends BaseCardConfig {
  entity: string;
  min?: number;
  max?: number;
  severity?: Severity;
  /** entity id or literal text */
  status?: string;
  /** entity id */
  secondary?: string;
  unit?: string;
}

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export class RingCard extends VanCard<RingConfig> {
  static gridDefaults = { columns: 6, rows: 3, min_rows: 3 };

  static styles = [
    ...VanCard.styles,
    css`
      :host {
        display: block;
      }
      .tile {
        height: 100%;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: var(--vu-gap);
        font-family: var(--vu-font);
        color: var(--vu-text);
      }
      .ring {
        /* The center value sizes against the ring (cqmin = the circle's diameter). */
        container-type: size;
        flex: 1;
        /* Never collapse: keeps the circle visible even if the host isn't given a height. */
        min-height: 96px;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      svg {
        height: 100%;
        max-width: 100%;
        aspect-ratio: 1;
      }
      .track {
        stroke: var(--vu-surface-raised);
      }
      .track,
      .arc {
        stroke-width: 6;
      }
      .center {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
      }
      .center .value {
        --fit-room: calc(64cqmin - var(--fit-unit, 0) * 8px - 4px);
        font-size: clamp(14px, min(22cqmin, calc(var(--fit-room) / (var(--fit-chars, 1) * 0.62))), var(--vu-value-size));
      }
      .center .unit {
        color: var(--vu-muted);
      }
      .status {
        display: flex;
        justify-content: center;
        font-size: var(--vu-label-size);
        letter-spacing: 0.08em;
        font-weight: 600;
        color: var(--vu-muted);
        min-height: 1em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .status-text,
      .secondary {
        flex: 0 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .status-text {
        text-transform: uppercase;
        font-weight: 600;
      }
      .secondary {
        color: var(--vu-muted);
      }
      .sep {
        flex: none;
        white-space: pre;
      }
    `,
  ];

  protected validate(config: RingConfig): void {
    if (!config.entity) throw new Error("entity is required");
  }

  private statusEntity(): string | undefined {
    const { status } = this.config;
    if (status && status.includes(".") && this.hass?.states[status]) return status;
    return undefined;
  }

  protected watchedEntities(): string[] {
    const { entity, secondary } = this.config;
    return [entity, secondary, this.statusEntity()].filter((id): id is string => !!id);
  }

  protected render() {
    const c = this.config;
    const s = this.read(c.entity, { unit: c.unit });
    const min = c.min ?? 0;
    const max = c.max ?? 100;
    const num = s.num;
    // Normal (and no severity) is the card's accent, so the colour preset recolours it; the warning
    // and critical bands keep their meaning colours (amber, red) whatever the accent.
    const band = num === null || !c.severity ? "green" : severityColor(num, c.severity);
    const color = band === "green" ? "var(--vu-accent)" : `var(--vu-${band})`;
    const { dash, gap } = ringDash(num ?? min, min, max, CIRCUMFERENCE);
    const unit = num === null ? "" : s.unit || c.unit || "%";

    const statusId = this.statusEntity();
    const statusText = statusId ? this.read(statusId).value : (c.status ?? "");
    const secondary = c.secondary ? this.read(c.secondary).value : "";

    return this.renderTile(
      html`
        <span class="label">${c.name ?? s.name}</span>
        <div class="ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <g transform="rotate(-90 50 50)" fill="none" stroke-width="8" stroke-linecap="round">
              <circle class="track" cx="50" cy="50" r=${RADIUS}></circle>
              <circle
                class="arc"
                cx="50"
                cy="50"
                r=${RADIUS}
                stroke=${color}
                stroke-dasharray="${dash.toFixed(2)} ${gap.toFixed(2)}"
              ></circle>
            </g>
          </svg>
          <div class="center">
            <span class="value" style=${fitVars(num === null ? "—" : s.value, unit)}>${num === null ? "—" : s.value}</span>
            ${unit ? html`<span class="unit">${unit}</span>` : nothing}
          </div>
        </div>
        ${statusText || secondary
          ? html`<div class="status">
              ${statusText ? html`<span class="status-text" style="color:${color}">${statusText}</span>` : nothing}
              ${statusText && secondary ? html`<span class="sep"> · </span>` : nothing}${secondary ? html`<span class="secondary">${secondary}</span>` : nothing}
            </div>`
          : nothing}
      `,
      { dim: !s.available },
    );
  }
}

defineCard(`${PREFIX}-ring`, RingCard, {
  name: "Ring",
  description: "A circular gauge with severity coloring, status line and secondary value.",
});
