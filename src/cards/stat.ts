import { css, html, nothing } from "lit";
import { VanCard } from "../base/van-card";
import type { BaseCardConfig } from "../ha/types";
import { PREFIX } from "../name";
import { defineCard } from "../register";
import { fitVars } from "../styles/tokens";

export interface StatConfig extends BaseCardConfig {
  entity: string;
  unit?: string;
  decimals?: number;
  /** number, or an entity id whose state is the maximum */
  max?: number | string;
  min?: number;
  bar?: boolean;
}

export class StatCard extends VanCard<StatConfig> {
  static gridDefaults = { columns: 6, rows: 2, min_rows: 2 };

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
        position: relative;
        overflow: hidden;
        font-family: var(--vu-font);
        color: var(--vu-text);
      }
      .top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: var(--vu-gap);
      }
      ha-icon {
        flex: none;
        color: var(--vu-accent);
        --mdc-icon-size: 18px;
      }
      .main {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: flex-end;
        gap: 6px;
      }
      .max {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: var(--vu-label-size);
        letter-spacing: var(--vu-label-spacing);
        text-transform: uppercase;
        color: var(--vu-muted);
        font-weight: 600;
      }
      .max b {
        color: var(--vu-accent);
        font-size: 13px;
        letter-spacing: normal;
      }
      .bar {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 3px;
        background: var(--vu-surface-raised);
      }
      .bar-fill {
        height: 100%;
        background: var(--vu-accent);
      }
    `,
  ];

  protected validate(config: StatConfig): void {
    if (!config.entity) throw new Error("entity is required");
  }

  protected watchedEntities(): string[] {
    const { entity, max } = this.config;
    return typeof max === "string" ? [entity, max] : [entity];
  }

  private maxNumber(): number | null {
    const { max } = this.config;
    if (typeof max === "number") return max;
    if (typeof max === "string") return this.read(max).num;
    return null;
  }

  private format(num: number): string {
    const d = this.config.decimals;
    const opts = d !== undefined ? { minimumFractionDigits: d, maximumFractionDigits: d } : { maximumFractionDigits: 1 };
    return new Intl.NumberFormat(this.hass?.locale.language, opts).format(num);
  }

  private barWidth(num: number | null, max: number | null): string | undefined {
    if (num === null || max === null) return undefined;
    const min = this.config.min ?? 0;
    if (max === min) return "0.00%";
    const pct = Math.min(100, Math.max(0, ((num - min) / (max - min)) * 100));
    return `${pct.toFixed(2)}%`;
  }

  protected render() {
    const c = this.config;
    const s = this.read(c.entity, { unit: c.unit, decimals: c.decimals });
    const max = this.maxNumber();
    const width = c.bar ? this.barWidth(s.num, max) : undefined;
    return this.renderTile(
      html`
        <div class="top">
          <span class="label">${c.name ?? s.name}</span>
          ${c.icon ? html`<ha-icon .icon=${c.icon}></ha-icon>` : nothing}
        </div>
        <div class="main">
          <span class="value" style=${fitVars(s.value, s.unit)}>${s.value}</span>
          ${s.unit ? html`<span class="unit">${s.unit}</span>` : nothing}
        </div>
        ${max !== null ? html`<div class="max">MAX <b>${this.format(max)}${s.unit ? ` ${s.unit}` : ""}</b></div>` : nothing}
        ${width !== undefined
          ? html`<div class="bar"><div class="bar-fill" style="width:${width}"></div></div>`
          : nothing}
      `,
      { dim: !s.available },
    );
  }
}

defineCard(`${PREFIX}-stat`, StatCard, {
  name: "Stat",
  description: "A single value with unit, optional max line and progress bar.",
});
