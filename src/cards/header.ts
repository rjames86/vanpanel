import { css, html, nothing, type PropertyValues } from "lit";
import { state } from "lit/decorators.js";
import { VanCard } from "../base/van-card";
import type { BaseCardConfig } from "../ha/types";
import { PREFIX } from "../name";
import { defineCard } from "../register";
import { fitVars } from "../styles/tokens";

export interface HeaderConfig extends BaseCardConfig {
  title?: string;
  subtitle?: string;
  clock?: "12" | "24";
}

const MINUTE = 60_000;
/** Fire just after the minute boundary so the clock never renders the previous minute. */
const TICK_SLACK_MS = 20;

export class HeaderCard extends VanCard<HeaderConfig> {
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
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--vu-gap);
        font-family: var(--vu-font);
        color: var(--vu-text);
      }
      .clock {
        flex: 0 1 auto;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .time {
        white-space: nowrap;
        font-size: clamp(18px, 9cqi, var(--vu-value-size));
        font-weight: 600;
        line-height: 1;
      }
      .period {
        font-size: var(--vu-unit-size);
        margin-left: 6px;
        color: var(--vu-muted);
      }
      .date {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: var(--vu-label-size);
        letter-spacing: var(--vu-label-spacing);
        color: var(--vu-muted);
        font-weight: 600;
      }
      /* Takes the room the clock leaves; the title sizes against it (cqi) and ends in an ellipsis. */
      .titles {
        flex: 1;
        min-width: 0;
        container-type: inline-size;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 4px;
        text-align: right;
      }
      .title {
        /* ~0.95em per uppercase letter with its 0.3em tracking. */
        font-size: clamp(12px, calc(100cqi / (var(--fit-chars, 1) * 0.95)), calc(var(--vu-value-size) * 0.75));
        font-weight: 300;
        letter-spacing: 0.3em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100%;
        text-transform: uppercase;
        line-height: 1;
      }
    `,
  ];

  /** Render time; a reactive state so a tick re-renders even when batched with a hass update. */
  @state() private now = Date.now();
  private timer?: ReturnType<typeof setTimeout>;

  protected validate(config: HeaderConfig): void {
    if (config.clock !== undefined && config.clock !== "12" && config.clock !== "24") {
      throw new Error('clock must be "12" or "24"');
    }
  }

  connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("visibilitychange", this.onVisibility);
    this.tick();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener("visibilitychange", this.onVisibility);
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  private onVisibility = (): void => {
    if (document.visibilityState !== "hidden") this.tick();
  };

  /** Refresh the time and schedule the next tick just after the next minute boundary. */
  private tick(): void {
    this.now = Date.now();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.tick(), MINUTE - (this.now % MINUTE) + TICK_SLACK_MS);
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    const prev = changed.get("hass") as { locale?: unknown } | undefined;
    if (prev && this.hass && prev.locale !== this.hass.locale) return true;
    return super.shouldUpdate(changed);
  }

  private hour12(lang: string | undefined): boolean | undefined {
    const c = this.config.clock ?? this.hass?.locale.time_format;
    if (c === "12") return true;
    if (c === "24") return false;
    return new Intl.DateTimeFormat(lang, { hour: "numeric" }).resolvedOptions().hour12;
  }

  private time(now: Date, lang: string | undefined): { time: string; period: string } {
    const h12 = this.hour12(lang);
    const parts = new Intl.DateTimeFormat(lang, {
      hour: h12 ? "numeric" : "2-digit",
      minute: "2-digit",
      hourCycle: h12 ? "h12" : "h23",
    }).formatToParts(now);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    return { time: `${get("hour")}:${get("minute")}`, period: get("dayPeriod") };
  }

  private date(now: Date, lang: string | undefined): string {
    const parts = new Intl.DateTimeFormat(lang, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).formatToParts(now);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    return [get("weekday"), `${get("month")} ${get("day")}`, get("year")].join(" · ").toUpperCase();
  }

  protected render() {
    const lang = this.hass?.locale.language;
    const now = new Date(this.now);
    const { time, period } = this.time(now, lang);
    const { title, subtitle } = this.config;
    return this.renderTile(html`
      <div class="clock">
        <div class="time">${time}${period ? html`<span class="period">${period}</span>` : nothing}</div>
        <div class="date">${this.date(now, lang)}</div>
      </div>
      ${title || subtitle
        ? html`<div class="titles">
            ${title ? html`<div class="title" style=${fitVars(title)}>${title}</div>` : nothing}
            ${subtitle ? html`<div class="label">${subtitle}</div>` : nothing}
          </div>`
        : nothing}
    `);
  }
}

defineCard(`${PREFIX}-header`, HeaderCard, {
  name: "Header",
  description: "Clock and date with a title, for the top of a page.",
});
