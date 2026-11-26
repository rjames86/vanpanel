import { css, html, nothing } from "lit";
import { VanCard } from "../base/van-card";
import type { BaseCardConfig, GridOptions } from "../ha/types";
import { PREFIX } from "../name";
import { defineCard } from "../register";

export interface ListRow {
  entity: string;
  name?: string;
  attribute?: string;
  unit?: string;
  decimals?: number;
}

export interface ListConfig extends BaseCardConfig {
  title?: string;
  rows: ListRow[];
}

export class ListCard extends VanCard<ListConfig> {
  static gridDefaults = { columns: 12, rows: 2 };

  static styles = [
    ...VanCard.styles,
    css`
      :host {
        display: block;
      }
      .tile {
        height: 100%;
        box-sizing: border-box;
        font-family: var(--vu-font);
        color: var(--vu-text);
        overflow: hidden;
      }
      .title {
        display: block;
        margin-bottom: var(--vu-gap);
        color: var(--vu-text);
        font-weight: 700;
      }
      .row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: var(--vu-gap);
        height: 40px;
        box-sizing: border-box;
        border-top: 1px solid var(--vu-border);
      }
      .row:first-of-type {
        border-top: none;
      }
      /* The label gives way first so numbers stay whole; only a very long value (over 70%) is cut. */
      .row .label {
        flex: 0 1 auto;
      }
      .reading {
        flex: none;
        max-width: 70%;
        min-width: 0;
        display: flex;
        align-items: baseline;
      }
      .row .value {
        font-size: 15px;
        font-weight: 400;
      }
      .row .unit {
        margin-left: 4px;
      }
    `,
  ];

  protected validate(config: ListConfig): void {
    if (!Array.isArray(config.rows) || config.rows.length === 0) throw new Error("rows must be a non-empty array");
    if (config.rows.some((r) => !r?.entity)) throw new Error("every row needs an entity");
  }

  protected watchedEntities(): string[] {
    return this.config.rows.map((r) => r.entity);
  }

  getGridOptions(): GridOptions {
    const n = this.config?.rows?.length ?? 0;
    return { columns: 12, rows: Math.max(2, Math.ceil((44 + n * 40) / 64)) };
  }

  getCardSize(): number {
    const rows = this.getGridOptions().rows;
    return typeof rows === "number" ? rows : 2;
  }

  protected render() {
    const c = this.config;
    return this.renderTile(html`
      ${c.title ? html`<span class="label title">${c.title}</span>` : nothing}
      ${c.rows.map((row) => {
        const s = this.read(row.entity, { unit: row.unit, decimals: row.decimals, attribute: row.attribute });
        return html`<div class="row">
          <span class="label">${row.name ?? s.name}</span>
          <span class="reading"><span class="value">${s.value}</span>${s.unit ? html`<span class="unit">${s.unit}</span>` : nothing}</span>
        </div>`;
      })}
    `);
  }
}

defineCard(`${PREFIX}-list`, ListCard, {
  name: "List",
  description: "A titled list of label and value rows.",
});
