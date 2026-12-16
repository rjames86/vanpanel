import type { BaseCardConfig, GridOptions, HomeAssistant } from "../src/ha/types";
import { PREFIX } from "../src/name";

/** HA sections view geometry (per section: 12 columns, 56 px rows, 8 px gap). */
export const GRID = { columns: 12, rowHeight: 56, gap: 8, maxRows: 8 };
/** The wall panel's browser viewport, including HA's own top bar. */
export const FRAME = { width: 1280, height: 632, haBar: 56, padding: 16, sectionGap: 16 };

type CardConfig = BaseCardConfig & Record<string, unknown>;

export interface PageDef {
  title: string;
  /** Three sections (columns), each a list of card configs placed in a 12-column grid. */
  sections: CardConfig[][];
}

const t = (card: string): string => `custom:${PREFIX}-${card}`;

const header: CardConfig = { type: t("header"), title: "Sprinter" };

const energy: PageDef = {
  title: "Energy",
  sections: [
    [
      header,
      {
        type: t("panel"),
        grid_options: { rows: 6 },
        columns: 1,
        cards: [
          {
            type: t("power-flow"),
            // The panel already draws the frame: drop the child's own padding, surface and border.
            style: { pad: "0px", "card-surface": "transparent", border: "transparent" },
            sources: [
              { entity: "sensor.solar_power", name: "Solar", icon: "mdi:solar-panel" },
              { entity: "sensor.shore_power", name: "Shore", icon: "mdi:power-plug" },
            ],
            battery: { entity: "sensor.battery_power", soc: "sensor.battery_soc" },
            loads: [
              { entity: "sensor.dc_load_power", name: "DC load", icon: "mdi:current-dc" },
              { entity: "sensor.ac_load_power", name: "AC load", icon: "mdi:current-ac" },
            ],
          },
        ],
      },
    ],
    [
      {
        type: t("ring"),
        entity: "sensor.battery_soc",
        name: "Battery SoC",
        severity: { red: 0, yellow: 20, green: 50 },
        status: "sensor.battery_state",
        secondary: "sensor.battery_time_remaining",
        grid_options: { rows: 4 },
      },
      {
        type: t("stat"),
        entity: "sensor.battery_current",
        name: "Current",
        icon: "mdi:flash",
        unit: "AMPS",
        decimals: 1,
        max: 50,
        bar: true,
        accent: "blue",
      },
      { type: t("stat"), entity: "sensor.battery_voltage", name: "Voltage", icon: "mdi:flash", unit: "VOLTS", decimals: 1, accent: "amber" },
      { type: t("banner"), entity: "switch.inverter", name: "Inverter", icon: "mdi:flash" },
      {
        type: t("panel"),
        title: "Tanks",
        columns: 3,
        grid_options: { rows: 3 },
        cards: [
          { type: t("tank"), entity: "sensor.fresh_water_level", name: "Fresh", kind: "fresh", capacity: 32 },
          { type: t("tank"), entity: "sensor.grey_water_level", name: "Grey", kind: "grey", capacity: 64 },
          { type: t("tank"), entity: "sensor.black_water_level", name: "Black", kind: "black", capacity: 150 },
        ],
      },
    ],
    [
      { type: t("history"), title: "State of Charge", entities: ["sensor.battery_soc"], y_max: 100, grid_options: { rows: 3 } },
      {
        type: t("history"),
        title: "DC Consumption",
        entities: ["sensor.dc_load_power"],
        mode: "step",
        grid_options: { rows: 3 },
      },
      {
        type: t("list"),
        title: "Solar + inverter",
        rows: [
          { entity: "sensor.solar_power", name: "Solar input" },
          { entity: "sensor.solar_voltage", name: "Solar voltage" },
        ],
      },
    ],
  ],
};

const toggle = (n: number): CardConfig => ({ type: t("toggle"), entity: `switch.dc${n}`, name: `DC${n}` });

const control: PageDef = {
  title: "Control",
  sections: [
    [
      header,
      {
        type: t("panel"),
        title: "DC outputs",
        badge: "sensor.dc_load_power",
        columns: 2,
        grid_options: { rows: 5 },
        cards: [1, 2, 3, 4, 5, 6].map(toggle).concat([
          { type: t("toggle"), entity: "button.wake", name: "Wake", icon: "mdi:power", panel_span: 2 },
        ]),
      },
    ],
    [
      {
        type: t("list"),
        title: "System info",
        rows: [
          { entity: "sensor.boot_count", name: "System boot count" },
          { entity: "sensor.system_temperature", name: "System temperature" },
          { entity: "sensor.battery_health", name: "State of health" },
        ],
      },
      { type: t("stat"), entity: "sensor.battery_current", name: "Current", icon: "mdi:flash", unit: "AMPS", decimals: 1, max: 50, bar: true, accent: "blue" },
      { type: t("stat"), entity: "sensor.battery_voltage", name: "Voltage", icon: "mdi:flash", unit: "VOLTS", decimals: 1, accent: "amber" },
      { type: t("stat"), entity: "sensor.solar_power", name: "Solar", icon: "mdi:solar-panel", max: 600, bar: true, accent: "amber" },
      { type: t("stat"), entity: "sensor.dc_load_power", name: "DC load", icon: "mdi:current-dc" },
      { type: t("banner"), entity: "switch.inverter", name: "Inverter", icon: "mdi:flash" },
    ],
    [
      {
        type: t("history"),
        title: "Solar Power History",
        entities: [{ entity: "sensor.solar_power", color: "green" }],
        grid_options: { rows: 4 },
      },
      {
        type: t("history"),
        title: "Solar Voltage History",
        entities: ["sensor.solar_voltage"],
        grid_options: { rows: 4 },
      },
    ],
  ],
};

/** Long names, long titles and big values on every card kind: text must shrink or ellipsize, never overflow. */
const stress: PageDef = {
  title: "Stress",
  sections: [
    [
      { type: t("header"), title: "Grand Tour Expedition Sprinter 4x4", subtitle: "Boondocking somewhere very far from anywhere" },
      {
        type: t("panel"),
        title: "Electrical system overview and energy flow",
        badge: "sensor.stress_inverter_power",
        grid_options: { rows: 6 },
        columns: 1,
        cards: [
          {
            type: t("power-flow"),
            style: { pad: "0px", "card-surface": "transparent", border: "transparent" },
            sources: [
              { entity: "sensor.stress_solar", name: "Roof solar array (600 W)", icon: "mdi:solar-panel" },
              { entity: "sensor.stress_alternator", name: "Alternator via DC-DC charger", icon: "mdi:engine" },
              { entity: "sensor.stress_shore", name: "Shore power inlet (campground)", icon: "mdi:power-plug" },
            ],
            battery: { entity: "sensor.stress_battery", soc: "sensor.stress_soc", name: "Rear auxiliary battery bank voltage sensor" },
            loads: [
              { entity: "sensor.stress_dc_load", name: "DC distribution panel", icon: "mdi:current-dc" },
              { entity: "sensor.stress_ac_load", name: "Inverter AC outlets and microwave", icon: "mdi:current-ac" },
              { entity: "sensor.stress_fridge", name: "Compressor fridge and freezer", icon: "mdi:fridge" },
            ],
          },
        ],
      },
    ],
    [
      { type: t("stat"), entity: "sensor.stress_inverter_power", icon: "mdi:flash", max: 999999, bar: true, accent: "blue" },
      { type: t("stat"), entity: "sensor.stress_aux_voltage", icon: "mdi:flash", unit: "VOLTS", decimals: 1, max: 99999, accent: "amber" },
      {
        type: t("ring"),
        entity: "sensor.stress_soc",
        max: 10000,
        status: "sensor.stress_status",
        secondary: "sensor.stress_remaining",
        grid_options: { rows: 3 },
      },
      {
        type: t("panel"),
        title: "Fresh and grey water holding tanks",
        badge: "Winterized since last November",
        columns: 2,
        grid_options: { columns: 6, rows: 3 },
        cards: [
          { type: t("tank"), entity: "sensor.stress_fresh", kind: "fresh", capacity: 12345 },
          { type: t("tank"), entity: "sensor.stress_grey", kind: "grey", capacity: 99999, capacity_unit: "litres" },
        ],
      },
      { type: t("banner"), entity: "switch.stress_inverter", icon: "mdi:flash" },
    ],
    [
      {
        type: t("list"),
        title: "Charge controller and battery monitor diagnostics",
        rows: [
          { entity: "sensor.stress_firmware" },
          { entity: "sensor.stress_serial" },
          { entity: "sensor.stress_energy" },
        ],
      },
      {
        type: t("panel"),
        title: "Auxiliary DC outputs and accessory relays",
        badge: "sensor.stress_dc_load",
        columns: 2,
        grid_options: { rows: 3 },
        cards: [
          { type: t("toggle"), entity: "switch.stress_heater" },
          { type: t("toggle"), entity: "switch.stress_lights" },
          { type: t("toggle"), entity: "button.stress_reset", icon: "mdi:restart", panel_span: 2 },
        ],
      },
      { type: t("toggle"), entity: "switch.stress_fan" },
      { type: t("toggle"), entity: "switch.stress_pump" },
    ],
  ],
};

/** Square toggles (layout: square): a fan controller's momentary buttons, and square switches. */
const sq = (entity: string, name: string, icon?: string): CardConfig => ({ type: t("toggle"), entity, name, icon, layout: "square" });
const buttons: PageDef = {
  title: "Buttons",
  sections: [
    [
      header,
      {
        type: t("panel"),
        title: "Roof fan",
        columns: 3,
        cards: [
          sq("button.fan_power", "Power", "mdi:power"),
          sq("button.fan_lid", "Lid", "mdi:window-open-variant"),
          sq("button.fan_direction", "Direction", "mdi:swap-vertical"),
          sq("button.fan_auto", "Auto", "mdi:thermostat-auto"),
          sq("button.fan_speed_down", "Speed down", "mdi:fan-minus"),
          sq("button.fan_speed_up", "Speed up", "mdi:fan-plus"),
        ],
      },
    ],
    [
      {
        type: t("tabs"),
        tabs: [
          { path: "controls", name: "Controls", icon: "mdi:gesture-tap" },
          { path: "buttons", name: "Buttons", icon: "mdi:van-utility" },
          { path: "settings", name: "Settings", icon: "mdi:cog" },
        ],
      },
      {
        type: t("panel"),
        title: "Outputs",
        columns: 3,
        cards: [sq("switch.dc1", "DC1"), sq("switch.dc2", "DC2"), sq("switch.dc3", "DC3")],
      },
    ],
    [
      {
        type: t("panel"),
        title: "Row layout (default)",
        columns: 2,
        cards: [
          { type: t("toggle"), entity: "button.fan_power", name: "Power", icon: "mdi:power" },
          { type: t("toggle"), entity: "switch.dc4", name: "DC4" },
        ],
      },
    ],
  ],
};

export const PAGES: Record<string, PageDef> = { energy, control, stress, buttons };

type CardElement = HTMLElement & {
  setConfig(c: unknown): void;
  getGridOptions?(): GridOptions;
  hass?: HomeAssistant;
};

/** HA merges the card's own grid options with the user's `grid_options` (user wins). */
export function gridOf(el: CardElement, config: CardConfig): { columns: number; rows: number | "auto" } {
  const merged = { ...(el.getGridOptions?.() ?? {}), ...(config.grid_options ?? {}) };
  const columns = merged.columns === "full" || merged.columns === undefined ? GRID.columns : merged.columns;
  const rows = merged.rows ?? "auto";
  return { columns: Math.min(GRID.columns, columns), rows };
}

export const rowsHeight = (rows: number): number => rows * GRID.rowHeight + (rows - 1) * GRID.gap;

/**
 * Render a page as an HA-like sections view into `view`. Each section is a 12-column CSS grid
 * with dense auto-flow; numeric rows get a fixed height, `auto` rows take their natural height.
 * Returns the created card elements (so the caller can hand them `hass`).
 */
export function renderPage(view: HTMLElement, page: PageDef, hass: HomeAssistant): CardElement[] {
  view.replaceChildren();
  const cards: CardElement[] = [];
  page.sections.forEach((section, si) => {
    const sec = document.createElement("div");
    sec.className = "section";
    sec.dataset.section = String(si);
    for (const config of section) {
      const tag = config.type.replace(/^custom:/, "");
      const el = document.createElement(tag) as CardElement;
      el.setConfig(config);
      const { columns, rows } = gridOf(el, config);
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.style.gridColumn = `span ${columns}`;
      if (rows !== "auto") {
        cell.style.gridRow = `span ${rows}`;
        cell.style.height = `${rowsHeight(rows)}px`;
        cell.dataset.rows = String(rows);
        el.style.height = "100%";
      }
      cell.dataset.card = tag.slice(PREFIX.length + 1);
      el.hass = hass;
      cell.append(el);
      sec.append(cell);
      cards.push(el);
    }
    view.append(sec);
  });
  return cards;
}
