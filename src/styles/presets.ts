import { PREFIX } from "../name";

/**
 * Built-in colour presets. Each sets a subset of the design tokens (written onto a card host as
 * `--vanpanel-<token>`); anything a preset leaves out keeps its default. The meaning colours
 * (green, blue, amber, red, grey: ok, info, warn, critical, inactive) are never changed.
 */
export interface Preset {
  /** Display name, as offered by the theme helper (matched case-insensitively). */
  label: string;
  tokens: Record<string, string>;
}

export const PRESETS = {
  green: { label: "Green", tokens: { accent: "#5cc56b" } },
  copper: {
    label: "Copper",
    tokens: {
      accent: "#d98a4e",
      surface: "#221c18",
      "surface-raised": "#2c241f",
      border: "rgba(255,220,190,0.08)",
    },
  },
  ocean: { label: "Ocean", tokens: { accent: "#4fa3f7", surface: "#162236", "surface-raised": "#1d2c44" } },
} satisfies Record<string, Preset>;

export type PresetName = keyof typeof PRESETS;

export const PRESET_NAMES = Object.keys(PRESETS) as PresetName[];
export const DEFAULT_PRESET: PresetName = "green";
/** The Home Assistant helper that picks the preset for every card on that HA. */
export const DEFAULT_THEME_ENTITY = `input_select.${PREFIX}_theme`;

/** The preset a name or display name refers to (case-insensitive), or undefined. */
export function presetName(value: string | undefined): PresetName | undefined {
  const v = value?.trim().toLowerCase();
  if (!v) return undefined;
  return PRESET_NAMES.find((n) => n === v || PRESETS[n].label.toLowerCase() === v);
}
