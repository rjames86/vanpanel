import { LitElement, html, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { defaultTapAction, runAction } from "../ha/actions";
import { readEntity, type FormattedState, type ReadEntityOptions } from "../ha/format";
import type { BaseCardConfig, GridOptions, HomeAssistant } from "../ha/types";
import { PREFIX } from "../name";
import { DEFAULT_PRESET, DEFAULT_THEME_ENTITY, PRESET_NAMES, PRESETS, presetName, type PresetName } from "../styles/presets";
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
  private appliedPreset?: PresetName;
  private holdTimer?: ReturnType<typeof setTimeout>;
  private held = false;

  protected abstract validate(config: C): void;

  setConfig(config: C): void {
    this.validate(config);
    for (const key of Object.keys(config.style ?? {})) {
      if (!STYLE_KEY.test(key)) throw new Error("style keys must be token names");
    }
    if (config.theme !== undefined && !presetName(config.theme)) {
      throw new Error(`theme must be one of ${PRESET_NAMES.join(", ")} (got "${config.theme}")`);
    }
    this.config = config;
  }

  protected watchedEntities(): string[] {
    return this.config?.entity ? [this.config.entity] : [];
  }

  protected accent(): string | undefined {
    return this.config.accent;
  }

  /** The helper entity whose state picks the colour preset. */
  protected themeEntity(): string {
    return this.config?.theme_entity ?? DEFAULT_THEME_ENTITY;
  }

  /** watchedEntities() plus the theme helper, so a preset change re-renders every card. */
  protected allWatchedEntities(): string[] {
    return [...this.watchedEntities(), this.themeEntity()];
  }

  /** config.theme, else the theme helper's state if it names a preset, else green. */
  protected preset(): PresetName {
    return presetName(this.config.theme) ?? presetName(this.hass?.states[this.themeEntity()]?.state) ?? DEFAULT_PRESET;
  }

  /** Writes the preset's tokens as --vanpanel-* host properties, one by one (never cssText). */
  private applyPreset(): void {
    const name = this.preset();
    if (name === this.appliedPreset) return;
    const next: Record<string, string> = PRESETS[name].tokens;
    if (this.appliedPreset) {
      for (const key of Object.keys(PRESETS[this.appliedPreset].tokens)) {
        if (!(key in next)) this.style.removeProperty(`--${PREFIX}-${key}`);
      }
    }
    for (const [key, value] of Object.entries(next)) this.style.setProperty(`--${PREFIX}-${key}`, value);
    this.appliedPreset = name;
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
    return this.allWatchedEntities().some((id) => prev.states[id] !== this.hass!.states[id]);
  }

  protected updated(changed: PropertyValues): void {
    this.applyPreset();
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
    // Cards style :host([pressed]) to show a finger is down.
    this.removeAttribute("pressed");
  };

  protected pressHandlers = {
    pointerdown: (e: PointerEvent) => {
      // Only a primary left-button / touch / pen press starts a tap or hold.
      if (!e.isPrimary || e.button !== 0) return;
      this.cancelPress();
      this.setAttribute("pressed", "");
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
