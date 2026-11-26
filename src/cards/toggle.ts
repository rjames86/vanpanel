import { css, html, type PropertyValues } from "lit";
import { VanCard } from "../base/van-card";
import { domainOf } from "../ha/format";
import type { BaseCardConfig } from "../ha/types";
import { PREFIX } from "../name";
import { defineCard } from "../register";

export type ToggleVariant = "switch" | "button";

export interface ToggleConfig extends BaseCardConfig {
  entity: string;
  variant?: ToggleVariant;
}

const BUTTON_DOMAINS = new Set(["button", "input_button", "script", "scene"]);

export class ToggleCard extends VanCard<ToggleConfig> {
  static gridDefaults = { columns: 6, rows: 1 };

  static styles = [
    ...VanCard.styles,
    css`
      :host {
        display: block;
      }
      .tile {
        height: 100%;
        min-height: 44px;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 12px;
        padding-top: 0;
        padding-bottom: 0;
        font-family: var(--vu-font);
        color: var(--vu-text);
        cursor: pointer;
      }
      :host([on]) .tile {
        border-color: color-mix(in srgb, var(--vu-accent) 45%, transparent);
        background: color-mix(in srgb, var(--vu-accent) 8%, var(--vu-card-surface));
      }
      .pill {
        position: relative;
        flex: none;
        width: 40px;
        height: 22px;
        border-radius: 11px;
        background: var(--vu-surface-raised);
      }
      .knob {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: var(--vu-grey);
        transition: left 0.15s ease;
      }
      :host([on]) .pill {
        background: color-mix(in srgb, var(--vu-accent) 40%, var(--vu-surface-raised));
      }
      :host([on]) .knob {
        left: 21px;
        background: var(--vu-accent);
      }
      ha-icon {
        flex: none;
        color: var(--vu-accent);
        --mdc-icon-size: 20px;
      }
      .label {
        flex: 1;
        text-align: center;
        font-weight: 700;
        color: var(--vu-text);
      }
    `,
  ];

  protected validate(config: ToggleConfig): void {
    if (!config.entity) throw new Error("entity is required");
    if (config.variant !== undefined && config.variant !== "switch" && config.variant !== "button") {
      throw new Error("variant must be switch or button");
    }
  }

  private variant(): ToggleVariant {
    const { variant, entity } = this.config;
    return variant ?? (BUTTON_DOMAINS.has(domainOf(entity)) ? "button" : "switch");
  }

  private entityState(): string | undefined {
    return this.hass?.states[this.config.entity]?.state;
  }

  private disabled(): boolean {
    const state = this.entityState();
    return state === undefined || state === "unavailable";
  }

  protected handleTap(): void {
    if (this.disabled()) return;
    super.handleTap();
  }

  protected handleHold(): void {
    if (this.disabled()) return;
    super.handleHold();
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    this.toggleAttribute("on", this.entityState() === "on");
  }

  protected render() {
    const c = this.config;
    const label = c.name ?? this.read(c.entity).name;
    const lead =
      this.variant() === "switch"
        ? html`<span class="pill"><span class="knob"></span></span>`
        : html`<ha-icon .icon=${c.icon ?? "mdi:power"}></ha-icon>`;
    return this.renderTile(html`${lead}<span class="label">${label}</span>`, { dim: this.disabled() });
  }
}

defineCard(`${PREFIX}-toggle`, ToggleCard, {
  name: "Toggle",
  description: "A switch or button tile that toggles or presses an entity.",
});
