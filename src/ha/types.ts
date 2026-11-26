export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
  last_changed: string;
  last_updated: string;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  locale: { language: string; time_format?: "12" | "24" | "language" | "system"; number_format?: string };
  callService(domain: string, service: string, data?: Record<string, unknown>, target?: Record<string, unknown>): Promise<unknown>;
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
  formatEntityState?(stateObj: HassEntity, state?: string): string;
}

export type ActionConfig = {
  action: "more-info" | "toggle" | "perform-action" | "navigate" | "none";
  perform_action?: string;
  target?: Record<string, unknown>;
  data?: Record<string, unknown>;
  navigation_path?: string;
  entity?: string;
  confirmation?: boolean | { text?: string };
};

export interface GridOptions {
  columns?: number | "full";
  rows?: number | "auto";
  min_columns?: number;
  min_rows?: number;
}

export interface BaseCardConfig {
  type: string;
  entity?: string;
  name?: string;
  icon?: string;
  accent?: string;
  /** colour preset name (green, copper, ocean); overrides the theme helper */
  theme?: string;
  /** helper whose state names the preset; default input_select.vanpanel_theme */
  theme_entity?: string;
  /** token overrides, e.g. { "value-size": "32px" } -> --vu-value-size */
  style?: Record<string, string>;
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  grid_options?: GridOptions;
}
