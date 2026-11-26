import { css, html, nothing } from "lit";
import { VanCard } from "../base/van-card";
import type { BaseCardConfig } from "../ha/types";
import { PREFIX } from "../name";
import { defineCard } from "../register";
import { fitVars } from "../styles/tokens";

export type TankKind = "fresh" | "grey" | "black" | "fuel" | "propane" | "custom";

export interface TankConfig extends BaseCardConfig {
  entity: string;
  kind?: TankKind;
  capacity?: number;
  capacity_unit?: string;
}

const KIND_ACCENT: Record<Exclude<TankKind, "custom">, string> = {
  fresh: "blue",
  grey: "green",
  black: "red",
  fuel: "amber",
  propane: "grey",
};

export class TankCard extends VanCard<TankConfig> {
  static gridDefaults = { columns: 6, rows: 2 };

  static styles = [
    ...VanCard.styles,
    css`
      :host {
        display: block;
      }
      .tile {
        height: 100%;
        box-sizing: border-box;
        position: relative;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        gap: var(--vu-gap);
        font-family: var(--vu-font);
        color: var(--vu-text);
        padding: 12px;
        border-radius: var(--vu-radius-sm);
        background: color-mix(in srgb, var(--vu-accent) 35%, var(--vu-card-surface));
      }
      .label {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        letter-spacing: 0.12em;
        color: var(--vu-text);
        opacity: 0.8;
      }
      .fill {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        background: color-mix(in srgb, var(--vu-accent) 70%, var(--vu-card-surface));
      }
      .content {
        position: relative;
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .pct {
        /* Shrinks with the tile; ~0.7em per bold digit or percent sign. */
        font-size: clamp(14px, min(32cqi, calc(100cqi / (var(--fit-chars, 1) * 0.7))), calc(var(--vu-value-size) * 0.875));
        white-space: nowrap;
        line-height: 1.1;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .amount {
        margin-top: auto;
        align-self: flex-end;
        max-width: 100%;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: var(--vu-unit-size);
        color: var(--vu-muted);
      }
    `,
  ];

  protected validate(config: TankConfig): void {
    if (!config.entity) throw new Error("entity is required");
    const { kind, capacity } = config;
    if (kind !== undefined && kind !== "custom" && !(kind in KIND_ACCENT)) {
      throw new Error(`kind must be one of fresh, grey, black, fuel, propane, custom (got "${kind}")`);
    }
    if (capacity !== undefined && !(typeof capacity === "number" && capacity > 0)) {
      throw new Error("capacity must be a positive number");
    }
  }

  protected accent(): string | undefined {
    const { kind, accent } = this.config;
    if (kind && kind !== "custom") return KIND_ACCENT[kind];
    return accent ?? "green";
  }

  protected render() {
    const c = this.config;
    const s = this.read(c.entity);
    const pct = s.num === null ? null : Math.min(100, Math.max(0, s.num));
    const amount =
      pct !== null && c.capacity !== undefined
        ? `${Math.round((c.capacity * pct) / 100)} ${c.capacity_unit ?? "gal"}`
        : undefined;
    const pctText = pct === null ? "—" : `${Math.round(pct)}%`;
    return this.renderTile(
      html`
        <div class="fill" style="height:${pct ?? 0}%"></div>
        <div class="content">
          <span class="label">${c.name ?? s.name}</span>
          <span class="pct" style=${fitVars(pctText)}>${pctText}</span>
          ${amount ? html`<span class="amount">${amount}</span>` : nothing}
        </div>
      `,
      { dim: !s.available },
    );
  }
}

defineCard(`${PREFIX}-tank`, TankCard, {
  name: "Tank",
  description: "A tank level tile with a rising fill, percentage and amount.",
});
