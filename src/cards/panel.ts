import { css, html, nothing, type PropertyValues } from "lit";
import { VanCard } from "../base/van-card";
import type { BaseCardConfig, HomeAssistant } from "../ha/types";
import { PREFIX } from "../name";
import { defineCard } from "../register";

export interface PanelChildConfig {
  type: string;
  panel_span?: number;
  [key: string]: unknown;
}

export interface PanelConfig extends BaseCardConfig {
  title?: string;
  /** entity id (shows its formatted state) or literal text */
  badge?: string;
  columns?: number;
  cards: PanelChildConfig[];
  blend_children?: boolean;
}

const LIBRARY_PREFIX = `custom:${PREFIX}-`;

const BLEND_VARS: Record<string, string> = {
  "--ha-card-background": "transparent",
  "--ha-card-border-width": "0",
  "--ha-card-box-shadow": "none",
  "--primary-text-color": "var(--vu-text)",
  "--secondary-text-color": "var(--vu-muted)",
};

interface CardHelpers {
  createCardElement(config: Record<string, unknown>): HTMLElement;
}

function slot(className: string, text: string): HTMLElement {
  const div = document.createElement("div");
  div.className = className;
  div.textContent = text;
  return div;
}

export class PanelCard extends VanCard<PanelConfig> {
  static gridDefaults = { columns: 12, rows: "auto" as const };

  static styles = [
    ...VanCard.styles,
    css`
      :host {
        display: block;
      }
      .tile {
        box-sizing: border-box;
        font-family: var(--vu-font);
        color: var(--vu-text);
      }
      /* With numeric grid_options.rows the panel fills its cell and child rows share the height. */
      :host([fixed-rows]) .tile {
        height: 100%;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      /* Rows shrink to fit the panel instead of spilling out of it; oversized children are clipped. */
      :host([fixed-rows]) .grid {
        flex: 1;
        min-height: 0;
        grid-auto-rows: minmax(0, 1fr);
      }
      :host([fixed-rows]) .grid > * {
        min-height: 0;
        overflow: hidden;
      }
      .head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: var(--vu-gap);
        margin-bottom: var(--vu-gap);
      }
      .title,
      .badge {
        flex: 0 1 auto;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* The title gives way first so a badge reading stays whole; only very long badges are cut. */
      .badge {
        flex-shrink: 0;
        max-width: 60%;
        box-sizing: border-box;
      }
      .title {
        font-weight: 700;
        letter-spacing: 0.18em;
        text-transform: uppercase;
        font-size: var(--vu-label-size);
        color: var(--vu-text);
      }
      .badge {
        border: 1px solid var(--vu-accent);
        color: var(--vu-accent);
        border-radius: 999px;
        padding: 2px 10px;
        font-size: var(--vu-label-size);
        font-weight: 600;
        letter-spacing: var(--vu-label-spacing);
        text-transform: uppercase;
      }
      .grid {
        display: grid;
        gap: var(--vu-gap);
      }
      .grid > * {
        min-width: 0;
      }
      .placeholder,
      .error {
        box-sizing: border-box;
        padding: var(--vu-pad);
        border: 1px dashed var(--vu-border);
        border-radius: var(--vu-radius);
        color: var(--vu-muted);
        font-size: var(--vu-label-size);
      }
      .error {
        color: var(--vu-text);
        border-style: solid;
      }
    `,
  ];

  /** The created child elements, in config order (named to avoid Element.children). */
  private kids: HTMLElement[] = [];
  private generation = 0;

  protected validate(config: PanelConfig): void {
    if (!Array.isArray(config.cards) || config.cards.length === 0) throw new Error("cards must be a non-empty array");
    if (config.cards.some((c) => !c || typeof c.type !== "string")) throw new Error("every card needs a type");
  }

  setConfig(config: PanelConfig): void {
    super.setConfig(config);
    void this.buildChildren(config);
  }

  protected watchedEntities(): string[] {
    const badge = this.config?.badge;
    return badge && this.isEntityBadge(badge) ? [badge] : [];
  }

  private isEntityBadge(badge: string): boolean {
    return badge.includes(".") && !!this.hass?.states[badge];
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    if (changed.has("hass") && this.hass) {
      for (const kid of this.kids) (kid as HTMLElement & { hass?: HomeAssistant }).hass = this.hass;
    }
    if (changed.size === 0 || changed.has("config") || !changed.has("hass") || changed.size > 1) return true;
    const prev = changed.get("hass") as HomeAssistant | undefined;
    if (!prev || !this.hass) return true;
    const ids = [this.config.badge, this.themeEntity()].filter((id): id is string => !!id);
    return ids.some((id) => prev.states[id] !== this.hass!.states[id]);
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has("config")) this.toggleAttribute("fixed-rows", typeof this.config.grid_options?.rows === "number");
  }

  private async buildChildren(config: PanelConfig): Promise<void> {
    const gen = ++this.generation;
    const kids = await Promise.all(config.cards.map((c) => this.createChild(c, config)));
    if (gen !== this.generation) return;
    for (const kid of kids) {
      if (this.hass) (kid as HTMLElement & { hass?: HomeAssistant }).hass = this.hass;
    }
    this.kids = kids;
    this.requestUpdate();
  }

  private async createChild(cardConfig: PanelChildConfig, panel: PanelConfig): Promise<HTMLElement> {
    const { panel_span, ...childConfig } = cardConfig;
    // Library children pick their own preset; they inherit the panel's theme options unless they set their own.
    if (childConfig.type.startsWith(LIBRARY_PREFIX)) {
      if (panel.theme !== undefined && childConfig.theme === undefined) childConfig.theme = panel.theme;
      if (panel.theme_entity !== undefined && childConfig.theme_entity === undefined) childConfig.theme_entity = panel.theme_entity;
    }
    let el: HTMLElement;
    const isLibrary = childConfig.type.startsWith(LIBRARY_PREFIX);
    try {
      if (isLibrary) {
        el = document.createElement(childConfig.type.slice("custom:".length));
        (el as HTMLElement & { setConfig(c: unknown): void }).setConfig(childConfig);
        el.style.setProperty("--vu-card-surface", "var(--vu-surface-raised)");
      } else {
        const loader = (window as unknown as { loadCardHelpers?: () => Promise<CardHelpers> }).loadCardHelpers;
        if (!loader) {
          el = slot("placeholder", childConfig.type);
        } else {
          el = (await loader()).createCardElement(childConfig);
          if (panel.blend_children !== false) {
            for (const [k, v] of Object.entries(BLEND_VARS)) el.style.setProperty(k, v);
          }
        }
      }
    } catch (err) {
      el = slot("error", err instanceof Error ? err.message : String(err));
    }
    if (panel_span && panel_span > 1) el.style.gridColumn = `span ${panel_span}`;
    return el;
  }

  private renderBadge() {
    const badge = this.config.badge;
    if (!badge) return nothing;
    let text = badge;
    if (this.isEntityBadge(badge)) {
      const s = this.read(badge);
      text = s.unit ? `${s.value} ${s.unit}` : s.value;
    }
    return html`<span class="badge">${text}</span>`;
  }

  protected render() {
    const c = this.config;
    const columns = c.columns && c.columns > 0 ? c.columns : 2;
    // The frame uses the shared .tile look but deliberately binds no press handlers,
    // so children's own taps are not intercepted (the panel itself has no tap action).
    return html`<div class="tile">
      ${c.title || c.badge
        ? html`<div class="head"><span class="title">${c.title ?? ""}</span>${this.renderBadge()}</div>`
        : nothing}
      <div class="grid" style="grid-template-columns: repeat(${columns}, minmax(0, 1fr))">${this.kids}</div>
    </div>`;
  }
}

defineCard(`${PREFIX}-panel`, PanelCard, {
  name: "Panel",
  description: "A titled container that lays out other cards in a grid.",
});
