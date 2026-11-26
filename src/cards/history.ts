import { css, html, nothing, svg, type PropertyValues } from "lit";
import { state } from "lit/decorators.js";
import { VanCard } from "../base/van-card";
import { fetchHistory, type Point } from "../ha/history";
import type { BaseCardConfig } from "../ha/types";
import { PREFIX } from "../name";
import { defineCard } from "../register";
import { accentColor } from "../styles/tokens";
import { autoRange, buildPaths, decimate } from "../util/geometry";

type SeriesConfig = string | { entity: string; color?: string };

export interface HistoryConfig extends BaseCardConfig {
  title?: string;
  entities: SeriesConfig[];
  hours?: number;
  mode?: "area" | "step";
  y_min?: number;
  y_max?: number;
}

const REFRESH_MS = 5 * 60_000;
const BOX = { w: 300, h: 100 };
const TICKS = 5;
const BUCKETS = 300;
const SEQUENCE = ["green", "blue", "amber", "red", "grey"];

let nextId = 0;

const entityOf = (s: SeriesConfig): string => (typeof s === "string" ? s : s.entity);

export class HistoryCard extends VanCard<HistoryConfig> {
  static gridDefaults = { columns: 12, rows: 4, min_rows: 3 };

  static styles = [
    ...VanCard.styles,
    css`
      :host {
        display: block;
        --vu-card-surface: transparent;
        --vu-border: transparent;
      }
      .tile {
        height: 100%;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: var(--vu-gap);
        font-family: var(--vu-font);
        color: var(--vu-text);
      }
      .title {
        font-size: 16px;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
      }
      stop:first-child {
        stop-opacity: 0.75;
      }
      stop:last-child {
        stop-opacity: 0.2;
      }
      .chart {
        flex: 1;
        min-height: 0;
        display: flex;
        gap: var(--vu-gap);
      }
      .plot {
        flex: 1;
        min-width: 0;
        position: relative;
      }
      svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      .line {
        fill: none;
        stroke-width: 2;
        vector-effect: non-scaling-stroke;
        stroke-linejoin: round;
      }
      .grid {
        stroke: color-mix(in srgb, var(--vu-text) 6%, transparent);
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
      }
      .ylabels {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: flex-end;
      }
      .ylabels span,
      .xlabels span {
        font-size: var(--vu-label-size);
        color: var(--vu-muted);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .xlabels {
        display: flex;
        justify-content: space-between;
        padding-right: 0;
      }
      .empty {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--vu-muted);
      }
    `,
  ];

  @state() private data: Record<string, Point[]> = {};

  private readonly uid = `${PREFIX}-hist-${nextId++}`;
  private timer?: ReturnType<typeof setInterval>;
  private generation = 0;
  private inflight = false;
  private requested = false;
  private warned = false;

  protected validate(config: HistoryConfig): void {
    if (!Array.isArray(config.entities) || config.entities.length === 0) {
      throw new Error("entities must be a non-empty list");
    }
    if (config.entities.some((e) => !entityOf(e))) throw new Error("every entity needs an entity id");
    if (config.hours !== undefined && !(config.hours > 0)) throw new Error("hours must be a positive number");
    if (config.mode !== undefined && config.mode !== "area" && config.mode !== "step") {
      throw new Error('mode must be "area" or "step"');
    }
  }

  protected watchedEntities(): string[] {
    return this.config ? this.config.entities.map(entityOf) : [];
  }

  connectedCallback(): void {
    super.connectedCallback();
    clearInterval(this.timer);
    this.timer = setInterval(() => void this.load(false), REFRESH_MS);
    // Re-attached (HA caches view elements): the data is as old as the detach, so refresh now.
    if (this.requested) void this.load(false);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    clearInterval(this.timer);
    this.timer = undefined;
  }

  protected willUpdate(changed: PropertyValues): void {
    if (!this.hass || !this.isConnected || !this.config) return;
    if (changed.has("config") || !this.requested) void this.load(true);
  }

  /** `force` supersedes any in-flight fetch (config change); the timer path skips while one is pending. */
  private async load(force: boolean): Promise<void> {
    if (!this.hass || !this.config) return;
    if (this.inflight && !force) return;
    this.requested = true;
    this.inflight = true;
    const gen = ++this.generation;
    try {
      const now = Date.now();
      const t0 = now - (this.config.hours ?? 24) * 3600e3;
      const raw = await fetchHistory(this.hass, this.config.entities.map(entityOf), this.config.hours ?? 24, now);
      const data: Record<string, Point[]> = {};
      for (const [id, pts] of Object.entries(raw)) {
        const pre = pts.filter((p) => p.t < t0).pop();
        const inner = decimate(pts.filter((p) => p.t >= t0), t0, now, BUCKETS);
        data[id] = pre ? [pre, ...inner] : inner;
      }
      if (gen === this.generation) this.data = data;
    } catch (err) {
      if (!this.warned) {
        this.warned = true;
        console.warn(`${PREFIX}-history: could not load history`, err);
      }
    } finally {
      if (gen === this.generation) this.inflight = false;
    }
  }

  private hour12(): boolean {
    const f = this.hass?.locale.time_format;
    if (f === "12") return true;
    if (f === "24") return false;
    return new Intl.DateTimeFormat(this.hass?.locale.language, { hour: "numeric" }).resolvedOptions().hour12 ?? false;
  }

  private timeLabel(ms: number, h12: boolean): string {
    const d = new Date(ms);
    const mm = String(d.getMinutes()).padStart(2, "0");
    if (!h12) return `${String(d.getHours()).padStart(2, "0")}:${mm}`;
    const h = d.getHours();
    return `${h % 12 || 12}:${mm}${h < 12 ? "a" : "p"}`;
  }

  private colorOf(i: number): string {
    const s = this.config.entities[i];
    const own = typeof s === "string" ? undefined : s.color;
    if (own) return accentColor(own);
    // The first series is the card accent: `accent` if set, else the theme accent.
    if (i === 0) return accentColor(this.config.accent);
    return accentColor(SEQUENCE[i % SEQUENCE.length]);
  }

  private fmt(n: number): string {
    return String(Number(n.toFixed(2)));
  }

  /** Counts memo recomputations (exposed for tests). */
  memoMisses = 0;
  private memo?: {
    key: unknown[];
    value: { shapes: unknown[]; xLabels: string[]; range: { yMin: number; yMax: number }; hasData: boolean; gradId: string };
  };

  /** Series for the window: carry the pre-window value in at t0 and extend the last value to t1. */
  private windowed(points: Point[], t0: number, t1: number): Point[] {
    let pre: Point | undefined;
    const inWin: Point[] = [];
    for (const p of points) {
      if (p.t < t0) pre = p;
      else if (p.t <= t1) inWin.push(p);
    }
    if (inWin.length === 0 && !pre) return [];
    if (pre && (inWin.length === 0 || inWin[0].t > t0)) inWin.unshift({ t: t0, v: pre.v });
    const last = inWin[inWin.length - 1];
    if (last.t < t1) inWin.push({ t: t1, v: last.v });
    return inWin;
  }

  private computed() {
    const cfg = this.config;
    const now = Date.now();
    const key = [this.data, cfg, this.hass?.locale.time_format, this.hass?.locale.language, Math.floor(now / 60_000)];
    if (this.memo && this.memo.key.every((k, i) => k === key[i])) return this.memo.value;
    this.memoMisses++;
    const t1 = now;
    const t0 = now - (cfg.hours ?? 24) * 3600e3;
    const series = cfg.entities.map((e) => this.windowed(this.data[entityOf(e)] ?? [], t0, t1));
    const hasData = series.some((s) => s.length > 0);
    const range = autoRange(series, cfg.y_min, cfg.y_max);
    const mode = cfg.mode ?? "area";
    const h12 = this.hour12();
    const xLabels = Array.from({ length: TICKS }, (_, i) => this.timeLabel(t0 + ((t1 - t0) * i) / (TICKS - 1), h12));
    const gradId = `${this.uid}-g`;
    const shapes = series.map((points, i) => {
      const { line, area } = buildPaths(points, BOX, { t0, t1, yMin: range.yMin, yMax: range.yMax }, mode);
      if (!line) return nothing;
      const color = this.colorOf(i);
      return i === 0
        ? svg`<path class="area" d=${area} fill="url(#${gradId})"></path>
            <path class="line" d=${line} style="stroke:${color}"></path>`
        : svg`<path class="line" d=${line} style="stroke:${color}"></path>`;
    });
    const value = { shapes, xLabels, range, hasData, gradId };
    this.memo = { key, value };
    return value;
  }

  protected render() {
    const cfg = this.config;
    const ids = cfg.entities.map(entityOf);
    const unit = this.read(ids[0]).unit;
    const { shapes, xLabels, range, hasData, gradId } = this.computed();
    const yLabels = Array.from({ length: TICKS }, (_, i) => {
      const v = range.yMax - ((range.yMax - range.yMin) * i) / (TICKS - 1);
      return `${this.fmt(v)}${unit ? ` ${unit}` : ""}`;
    });

    return this.renderTile(html`
      ${cfg.title ? html`<div class="title">${cfg.title}</div>` : nothing}
      <div class="chart">
        <div class="plot">
          <svg viewBox="0 0 ${BOX.w} ${BOX.h}" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id=${gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style="stop-color:${this.colorOf(0)}" stop-opacity="0.6"></stop>
                <stop offset="1" style="stop-color:${this.colorOf(0)}" stop-opacity="0.15"></stop>
              </linearGradient>
            </defs>
            ${[0, 0.25, 0.5, 0.75, 1].map(
              (f) => svg`<line class="grid" x1="0" x2=${BOX.w} y1=${f * BOX.h} y2=${f * BOX.h}></line>`,
            )}
            ${shapes}
          </svg>
          ${hasData ? nothing : html`<div class="empty">No data</div>`}
        </div>
        <div class="ylabels">${yLabels.map((l) => html`<span>${l}</span>`)}</div>
      </div>
      <div class="xlabels">${xLabels.map((l) => html`<span>${l}</span>`)}</div>
    `);
  }
}

defineCard(`${PREFIX}-history`, HistoryCard, {
  name: "History",
  description: "Time-series chart of one or more entities over the last hours.",
});
