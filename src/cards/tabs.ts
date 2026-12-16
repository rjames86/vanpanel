import { css, html, nothing } from "lit";
import { VanCard } from "../base/van-card";
import { runAction } from "../ha/actions";
import type { BaseCardConfig } from "../ha/types";
import { PREFIX } from "../name";
import { defineCard } from "../register";

export interface TabConfig {
  /** A view path of this dashboard ("controls"), or a full path starting with "/" ("/van-admin/van"). */
  path: string;
  name: string;
  icon?: string;
}

export interface TabsConfig extends BaseCardConfig {
  tabs: TabConfig[];
}

/** The path a tab navigates to: a full path as given, a view path under the current dashboard. */
export function tabHref(tabPath: string, pathname: string): string {
  if (tabPath.startsWith("/")) return tabPath;
  const dashboard = pathname.split("/").filter(Boolean)[0] ?? "";
  return `/${dashboard}/${tabPath}`;
}

/** Index of the tab for the current page; the first tab when the URL names only the dashboard. */
export function activeTab(tabs: TabConfig[], pathname: string): number {
  const clean = pathname.replace(/\/+$/, "");
  // A tab given as a full path wins over a view path that resolves to the same page.
  const full = tabs.findIndex((t) => t.path.startsWith("/") && t.path.replace(/\/+$/, "") === clean);
  if (full >= 0) return full;
  const hit = tabs.findIndex((t) => tabHref(t.path, clean) === clean);
  if (hit >= 0) return hit;
  return clean.split("/").filter(Boolean).length <= 1 ? 0 : -1;
}

/**
 * A row of large view tabs, to replace Home Assistant's small header tabs on a wall panel
 * (hide HA's header, e.g. with the panel app's kiosk mode). Tapping a tab opens that view.
 */
export class TabsCard extends VanCard<TabsConfig> {
  static gridDefaults = { columns: 12, rows: 1 };

  static styles = [
    ...VanCard.styles,
    css`
      :host {
        display: block;
      }
      .row {
        height: 100%;
        min-height: 48px;
        box-sizing: border-box;
        display: flex;
        gap: var(--vu-gap);
        font-family: var(--vu-font);
      }
      .tab {
        flex: 1 1 0;
        min-width: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        box-sizing: border-box;
        padding: 0 12px;
        background: var(--vu-card-surface);
        border: 1px solid var(--vu-border);
        border-radius: var(--vu-radius);
        color: var(--vu-text);
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
        transition:
          background-color 0.2s ease,
          border-color 0.2s ease,
          transform 0.08s ease;
      }
      .tab .label {
        color: inherit;
        font-weight: 700;
        font-size: 13px;
        letter-spacing: 0.1em;
      }
      .tab ha-icon {
        flex: none;
        color: var(--vu-muted);
        --mdc-icon-size: 24px;
      }
      .tab.active {
        border-color: var(--vu-accent);
        background: color-mix(in srgb, var(--vu-accent) 16%, var(--vu-card-surface));
      }
      .tab.active ha-icon {
        color: var(--vu-accent);
      }
      .tab.pressed {
        border-color: var(--vu-accent);
        background: color-mix(in srgb, var(--vu-accent) 24%, var(--vu-card-surface));
        transform: scale(0.97);
        transition:
          background-color 0.05s ease,
          border-color 0.05s ease,
          transform 0.08s ease;
      }
    `,
  ];

  private pressed = -1;
  private onLocation = (): void => this.requestUpdate();

  protected validate(config: TabsConfig): void {
    if (!Array.isArray(config.tabs) || config.tabs.length === 0) throw new Error("tabs is required");
    for (const t of config.tabs) {
      if (!t || typeof t.path !== "string" || !t.path) throw new Error("each tab needs a path");
      if (typeof t.name !== "string" || !t.name) throw new Error("each tab needs a name");
    }
  }

  connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener("location-changed", this.onLocation);
    window.addEventListener("popstate", this.onLocation);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener("location-changed", this.onLocation);
    window.removeEventListener("popstate", this.onLocation);
  }

  private setPressed(i: number): void {
    if (this.pressed === i) return;
    this.pressed = i;
    this.requestUpdate();
  }

  private open(i: number): void {
    if (!this.hass) return;
    const href = tabHref(this.config.tabs[i]!.path, location.pathname);
    if (href === location.pathname.replace(/\/+$/, "")) return;
    void runAction(this, this.hass, undefined, { action: "navigate", navigation_path: href });
  }

  protected render() {
    const active = activeTab(this.config.tabs, location.pathname);
    return html`<div class="row" role="tablist">
      ${this.config.tabs.map(
        (t, i) => html`<div
          class="tab ${i === active ? "active" : ""} ${i === this.pressed ? "pressed" : ""}"
          role="tab"
          aria-selected=${i === active ? "true" : "false"}
          @pointerdown=${(e: PointerEvent) => {
            if (e.isPrimary && e.button === 0) this.setPressed(i);
          }}
          @pointerup=${(e: PointerEvent) => {
            if (!e.isPrimary || e.button !== 0 || this.pressed !== i) return;
            this.setPressed(-1);
            this.open(i);
          }}
          @pointerleave=${() => this.setPressed(-1)}
          @pointercancel=${() => this.setPressed(-1)}
          @contextmenu=${(e: Event) => e.preventDefault()}
        >
          ${t.icon ? html`<ha-icon .icon=${t.icon}></ha-icon>` : nothing}<span class="label">${t.name}</span>
        </div>`,
      )}
    </div>`;
  }
}

defineCard(`${PREFIX}-tabs`, TabsCard, {
  name: "Tabs",
  description: "A row of large view tabs for touch panels.",
});
