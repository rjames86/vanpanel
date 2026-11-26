import { css, html, nothing, svg } from "lit";
import { VanCard } from "../base/van-card";
import { formatNumber } from "../ha/format";
import type { BaseCardConfig } from "../ha/types";
import { PREFIX } from "../name";
import { defineCard } from "../register";
import { fitVars } from "../styles/tokens";
import { batteryLabel, flowDirection, type FlowDir } from "./power-flow-logic";

export interface FlowNode {
  entity: string;
  name: string;
  icon?: string;
  invert?: boolean;
}

export interface PowerFlowConfig extends BaseCardConfig {
  sources: FlowNode[];
  battery: { entity: string; soc?: string; name?: string; icon?: string; invert?: boolean };
  loads: FlowNode[];
  idle_threshold?: number;
  /** false keeps the dashes static (default true) */
  animate?: boolean;
}

const BUS_HEIGHT = 40;
const MID = BUS_HEIGHT / 2;

export class PowerFlowCard extends VanCard<PowerFlowConfig> {
  static gridDefaults = { columns: 12, rows: 6, min_rows: 6 };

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
        flex-direction: column;
        justify-content: space-between;
        font-family: var(--vu-font);
        color: var(--vu-text);
      }
      .row {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: minmax(0, 1fr);
        gap: var(--vu-gap);
        justify-content: center;
      }
      .row.single {
        grid-template-columns: minmax(0, 50%);
      }
      .battery-row {
        display: flex;
        justify-content: center;
      }
      .battery-row .node {
        min-width: 50%;
      }
      .node {
        /* Values and names size against the node's width. */
        container-type: inline-size;
        background: var(--vu-surface-raised);
        border: 1px solid var(--vu-border);
        border-radius: var(--vu-radius-sm);
        padding: 8px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0;
        min-width: 0;
        box-sizing: border-box;
      }
      .node ha-icon {
        color: var(--vu-accent);
        --mdc-icon-size: 20px;
      }
      .reading {
        display: flex;
        align-items: baseline;
        max-width: 100%;
        min-width: 0;
      }
      .node .value {
        --fit-room: calc(100cqi - var(--fit-unit, 0) * 8px - 3px);
        font-size: clamp(12px, min(14cqi, calc(var(--fit-room) / (var(--fit-chars, 1) * 0.62))), 22px);
        font-weight: 600;
        line-height: 1.15;
      }
      .node .unit {
        margin-left: 3px;
        font-size: 11px;
      }
      .state {
        color: var(--vu-blue);
        font-size: var(--vu-label-size);
        font-weight: 600;
      }
      .connectors {
        display: block;
        width: 100%;
        height: 22px;
        flex: none;
        overflow: visible;
      }
      .flow {
        fill: none;
        stroke-width: 2;
        vector-effect: non-scaling-stroke;
      }
      .flow.idle {
        stroke: var(--vu-grey);
        opacity: 0.3;
      }
      .flow.forward,
      .flow.reverse {
        stroke: var(--vu-blue);
        stroke-dasharray: 4 4;
      }
      /* Stepped, not smooth: four repaints per 1.6 s dash cycle keeps an always-on panel cool. */
      .flow.animated {
        animation: vu-flow 1.6s steps(4) infinite;
      }
      .flow.animated.reverse {
        animation-direction: reverse;
      }
      /* Page hidden or card off-screen. */
      :host([paused]) .flow.animated {
        animation-play-state: paused;
      }
      @keyframes vu-flow {
        to {
          stroke-dashoffset: -8;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .flow.animated {
          animation: none;
        }
      }
    `,
  ];

  protected validate(config: PowerFlowConfig): void {
    if (!config.battery?.entity) throw new Error("battery.entity is required");
    for (const key of ["sources", "loads"] as const) {
      const list = config[key];
      if (!Array.isArray(list) || list.length < 1 || list.length > 3) {
        throw new Error(`${key} must list 1 to 3 nodes`);
      }
      if (list.some((n) => !n?.entity)) throw new Error(`each of ${key} needs an entity`);
    }
    if (config.animate !== undefined && typeof config.animate !== "boolean") {
      throw new Error("animate must be true or false");
    }
  }

  private pageHidden = false;
  private offscreen = false;
  private observer?: IntersectionObserver;

  connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("visibilitychange", this.onVisibility);
    this.pageHidden = document.visibilityState === "hidden";
    this.offscreen = false;
    if (typeof IntersectionObserver !== "undefined") {
      this.observer = new IntersectionObserver((entries) => {
        const last = entries[entries.length - 1];
        if (!last) return;
        this.offscreen = !last.isIntersecting;
        this.syncPaused();
      });
      this.observer.observe(this);
    }
    this.syncPaused();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.observer?.disconnect();
    this.observer = undefined;
  }

  private onVisibility = (): void => {
    this.pageHidden = document.visibilityState === "hidden";
    this.syncPaused();
  };

  private syncPaused(): void {
    this.toggleAttribute("paused", this.pageHidden || this.offscreen);
  }

  protected watchedEntities(): string[] {
    const { sources, battery, loads } = this.config;
    return [...sources.map((n) => n.entity), battery.entity, ...(battery.soc ? [battery.soc] : []), ...loads.map((n) => n.entity)];
  }

  private threshold(): number {
    return this.config.idle_threshold ?? 5;
  }

  private watts(entity: string) {
    const s = this.read(entity);
    return { s, num: s.num, text: s.num === null ? s.value : formatNumber(this.hass?.locale.language, Math.abs(s.num)) };
  }

  private renderNode(id: string, name: string, icon: string | undefined, entity: string, dir: FlowDir, extra?: unknown) {
    const { s, text } = this.watts(entity);
    return html`<div class="node ${dir === "idle" ? "dim" : ""}" data-node=${id}>
      ${icon ? html`<ha-icon .icon=${icon}></ha-icon>` : nothing}
      <div class="reading"><span class="value" style=${fitVars(text, s.unit)}>${text}</span>${s.unit ? html`<span class="unit">${s.unit}</span>` : nothing}</div>
      <span class="label">${name}</span>
      ${extra ?? nothing}
    </div>`;
  }

  /** Elbow connectors between a row of n nodes and the battery. */
  private renderConnectors(prefix: "source" | "load", dirs: FlowDir[]) {
    const n = dirs.length;
    const paths = dirs.map((dir, i) => {
      const x = ((i + 0.5) / n) * 100;
      const d = prefix === "source" ? `M${x} 0V${MID}H50V${BUS_HEIGHT}` : `M50 0V${MID}H${x}V${BUS_HEIGHT}`;
      const animated = dir !== "idle" && this.config.animate !== false ? " animated" : "";
      return svg`<path class="flow ${dir}${animated}" data-node="${prefix}-${i}" d=${d}></path>`;
    });
    return html`<svg class="connectors" viewBox="0 0 100 ${BUS_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>`;
  }

  protected render() {
    const c = this.config;
    const th = this.threshold();
    const dirOf = (n: FlowNode) => flowDirection(this.read(n.entity).num, th, n.invert);
    const srcDirs = c.sources.map(dirOf);
    const loadDirs = c.loads.map(dirOf);
    const bNum = this.read(c.battery.entity).num;
    const bDir = flowDirection(bNum, th, c.battery.invert);
    const label = batteryLabel(bNum, th, c.battery.invert);
    const soc = c.battery.soc ? this.read(c.battery.soc) : undefined;
    const socText = soc?.available ? html`<span class="label">${soc.value}%</span>` : nothing;
    const rowClass = (n: number) => `row${n === 1 ? " single" : ""}`;
    return this.renderTile(html`
      <div class=${rowClass(c.sources.length)}>
        ${c.sources.map((n, i) => this.renderNode(`source-${i}`, n.name, n.icon, n.entity, srcDirs[i]!))}
      </div>
      ${this.renderConnectors("source", srcDirs)}
      <div class="battery-row">
        ${this.renderNode(
          "battery",
          c.battery.name ?? "Battery",
          c.battery.icon ?? "mdi:battery",
          c.battery.entity,
          bDir,
          html`<span class="state">${label}</span>${socText}`,
        )}
      </div>
      ${this.renderConnectors("load", loadDirs)}
      <div class=${rowClass(c.loads.length)}>
        ${c.loads.map((n, i) => this.renderNode(`load-${i}`, n.name, n.icon, n.entity, loadDirs[i]!))}
      </div>
    `);
  }
}

defineCard(`${PREFIX}-power-flow`, PowerFlowCard, {
  name: "Power flow",
  description: "Animated sources, battery and loads with elbow connectors.",
});
