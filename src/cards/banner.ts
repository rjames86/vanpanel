import { css, html } from "lit";
import { VanCard } from "../base/van-card";
import type { BaseCardConfig } from "../ha/types";
import { PREFIX } from "../name";
import { defineCard } from "../register";

export interface BannerConfig extends BaseCardConfig {
  entity: string;
  /** state -> accent name or CSS color */
  states?: Record<string, string>;
}

const ON = new Set(["on", "true", "active", "open"]);
const OFF = new Set(["off", "false", "inactive", "closed"]);

export class BannerCard extends VanCard<BannerConfig> {
  static gridDefaults = { columns: 12, rows: 1 };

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
        align-items: center;
        gap: var(--vu-gap);
        padding-top: 0;
        padding-bottom: 0;
        font-family: var(--vu-font);
        color: var(--vu-text);
        background: color-mix(in srgb, var(--vu-accent) 15%, transparent);
        border: 1px solid var(--vu-accent);
      }
      ha-icon {
        flex: none;
        color: var(--vu-accent);
        --mdc-icon-size: 20px;
      }
      .text {
        min-width: 0;
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    `,
  ];

  protected validate(config: BannerConfig): void {
    if (!config.entity) throw new Error("entity is required");
  }

  protected accent(): string | undefined {
    const { states, accent, entity } = this.config;
    const state = this.hass?.states[entity]?.state;
    if (state !== undefined && states && states[state]) return states[state];
    if (accent) return accent;
    if (state === undefined) return "grey";
    if (ON.has(state)) return "green";
    if (OFF.has(state)) return "grey";
    return "blue";
  }

  protected render() {
    const c = this.config;
    const s = this.read(c.entity);
    return this.renderTile(
      html`
        <ha-icon .icon=${c.icon ?? "mdi:flash"}></ha-icon>
        <span class="text">${c.name ?? s.name}: ${s.value}</span>
      `,
      { dim: !s.available },
    );
  }
}

defineCard(`${PREFIX}-banner`, BannerCard, {
  name: "Banner",
  description: "A full-width status banner tinted by entity state.",
});
