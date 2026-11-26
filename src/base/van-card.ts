import { LitElement, html, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { defaultTapAction, runAction } from "../ha/actions";
import { readEntity, type FormattedState, type ReadEntityOptions } from "../ha/format";
import type { BaseCardConfig, GridOptions, HomeAssistant } from "../ha/types";
import { accentColor, shared, tokens } from "../styles/tokens";

const HOLD_MS = 500;
const STYLE_KEY = /^[a-z-]+$/;
// Long-press on touch and right-click would otherwise open the browser's context menu.
const preventDefault = (e: Event): void => e.preventDefault();

export abstract class VanCard<C extends BaseCardConfig> extends LitElement {
  static styles = [tokens, shared];
  static gridDefaults: GridOptions = { columns: 6, rows: 2 };

  @property({ attribute: false }) hass?: HomeAssistant;
  @state() protected config!: C;

  private appliedStyleKeys = new Set<string>();
  private holdTimer?: ReturnType<typeof setTimeout>;
  private held = false;

  protected abstract validate(config: C): void;

  setConfig(config: C): void {
    this.validate(config);
    for (const key of Object.keys(config.style ?? {})) {
      if (!STYLE_KEY.test(key)) throw new Error("style keys must be token names");
    }
    this.config = config;
  }

  protected watchedEntities(): string[] {
    return this.config?.entity ? [this.config.entity] : [];
  }

  protected accent(): string | undefined {
    return this.config.accent;
  }

  getGridOptions(): GridOptions {
    return { ...(this.constructor as typeof VanCard).gridDefaults };
  }

  getCardSize(): number {
    const rows = (this.constructor as typeof VanCard).gridDefaults.rows;
    return typeof rows === "number" ? rows : 2;
  }

  protected read(entityId?: string, opts?: ReadEntityOptions): FormattedState {
    if (!this.hass) {
      return { available: false, value: "—", unit: "", raw: "", num: null, name: entityId ?? "" };
    }
    return readEntity(this.hass, entityId, opts);
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    const prev = changed.get("hass") as HomeAssistant | undefined;
    if (changed.size > 1 || !changed.has("hass") || !prev || !this.hass) return true;
    return this.watchedEntities().some((id) => prev.states[id] !== this.hass!.states[id]);
  }

  protected updated(changed: PropertyValues): void {
    this.style.setProperty("--vu-accent", accentColor(this.accent()));
    if (!changed.has("config")) return;
    const next = this.config.style ?? {};
    for (const key of this.appliedStyleKeys) {
      if (!(key in next)) this.style.removeProperty(`--vu-${key}`);
    }
    for (const [key, value] of Object.entries(next)) this.style.setProperty(`--vu-${key}`, value);
    this.appliedStyleKeys = new Set(Object.keys(next));
  }

  protected handleTap(): void {
    if (!this.hass) return;
    void runAction(this, this.hass, this.config.entity, this.config.tap_action ?? defaultTapAction(this.config.entity));
  }

  protected handleHold(): void {
    if (!this.hass) return;
    void runAction(this, this.hass, this.config.entity, this.config.hold_action ?? { action: "more-info" });
  }

  private cancelPress = (): void => {
    clearTimeout(this.holdTimer);
    this.holdTimer = undefined;
    this.held = false;
  };

  protected pressHandlers = {
    pointerdown: (e: PointerEvent) => {
      // Only a primary left-button / touch / pen press starts a tap or hold.
      if (!e.isPrimary || e.button !== 0) return;
      this.cancelPress();
      this.holdTimer = setTimeout(() => {
        this.holdTimer = undefined;
        this.held = true;
      }, HOLD_MS);
    },
    pointerup: (e: PointerEvent) => {
      // A second finger's (or another button's) release must not complete the primary press.
      if (!e.isPrimary || e.button !== 0) return;
      const pressing = this.holdTimer !== undefined || this.held;
      const wasHold = this.held;
      this.cancelPress();
      if (!pressing) return;
      if (wasHold) this.handleHold();
      else this.handleTap();
    },
    pointerleave: this.cancelPress,
    pointercancel: this.cancelPress,
  };

  protected renderTile(content: TemplateResult, classes: Record<string, boolean> = {}): TemplateResult {
    return html`<div
      class="tile ${classMap(classes)}"
      @pointerdown=${this.pressHandlers.pointerdown}
      @pointerup=${this.pressHandlers.pointerup}
      @pointerleave=${this.pressHandlers.pointerleave}
      @pointercancel=${this.pressHandlers.pointercancel}
      @contextmenu=${preventDefault}
    >${content}</div>`;
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.cancelPress();
  }
}
