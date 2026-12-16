# vanpanel cards

vanpanel is a private library of dark-themed custom Lovelace cards for Home Assistant, built for van dashboards. Every card is shipped in the single `vanpanel.js` module and referenced in YAML as `type: custom:vanpanel-<card>`.

All cards also accept the shared options `accent` (`green`, `blue`, `amber`, `red`, `grey`, or any CSS color; default: the colour preset's accent), `style` (token overrides, e.g. `value-size: 32px`), `theme` and `theme_entity` (see [Colour presets](#colour-presets)), `tap_action`, `hold_action` and `grid_options`.

Text never spills out of a card. Big values (stat, ring, tank, power-flow) and the header title and clock shrink to fit the card's width, down to a floor; past that, and for single-line labels, names, titles, badges and list values, text ends in an ellipsis. Labels give way before numbers, so a reading is cut only when it alone is wider than its space. The `dev/` preview's `stress` page exercises this with long names and big values.

## stat

A single value with its unit, an optional `MAX` sub-line and an optional progress bar.

```yaml
type: custom:vanpanel-stat
entity: sensor.battery_current
name: Current
icon: mdi:flash
unit: AMPS
decimals: 1
max: 50
bar: true
accent: blue
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `entity` | string | required | Entity whose state is shown. |
| `name` | string | friendly name | Label shown top left. |
| `icon` | string | none | Icon shown top right, in the accent color. |
| `unit` | string | entity unit | Overrides the unit shown after the value (and in the MAX line). |
| `decimals` | number | up to 1 | Decimal places for the value and the MAX number. |
| `max` | number or entity id | none | Shows a `MAX <value> <unit>` line; an entity id is read live. |
| `min` | number | `0` | Lower bound used for the bar. |
| `bar` | boolean | `false` | Show a bottom bar filled `(value - min) / (max - min)`; needs `max`. |
| `accent` | string | theme accent | Accent color for unit, icon, max number and bar. |

Default grid size: 6 columns, 2 rows (minimum 2 rows).

## list

A titled panel of label and value rows (System Info, Solar History style), with a hairline between rows.

```yaml
type: custom:vanpanel-list
title: System info
rows:
  - entity: sensor.solar_power
    name: Solar input
  - entity: sensor.solar_yield
    attribute: yield_today
    name: Today yield
    unit: kWh
    decimals: 2
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | none | Uppercase label shown above the rows. |
| `rows` | list | required | Non-empty list of row objects (below). |
| `rows[].entity` | string | required | Entity to show. |
| `rows[].name` | string | friendly name | Row label. |
| `rows[].attribute` | string | state | Show this attribute instead of the state. |
| `rows[].unit` | string | entity unit | Overrides the unit. |
| `rows[].decimals` | number | up to 1 | Decimal places for numeric values. |

Default grid size: 12 columns, `max(2, ceil((44 + rows * 40) / 64))` rows.

## banner

A one-row status banner: icon plus `Name: State`, tinted with the state color.

```yaml
type: custom:vanpanel-banner
entity: switch.inverter
name: Inverter
icon: mdi:flash
states:
  fault: red
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `entity` | string | required | Entity whose state is shown and colored. |
| `name` | string | friendly name | Text before the colon. |
| `icon` | string | `mdi:flash` | Icon shown at the left. |
| `states` | map | none | State to accent color (name or CSS color), e.g. `fault: red`. |
| `accent` | string | none | Fixed accent used when `states` has no entry for the current state. |

Color precedence: `states[state]`, then `accent`, then built-in mapping (`on`/`true`/`active`/`open` green, `off`/`false`/`inactive`/`closed` grey, anything else blue). Background is the accent at 15% opacity with an accent border and icon.

Default grid size: 12 columns, 1 row.

## ring

A circular gauge (battery state-of-charge style): label, severity-colored ring with the value in the center, and a status line below.

```yaml
type: custom:vanpanel-ring
entity: sensor.battery_soc
name: Battery SoC
severity:
  red: 0
  yellow: 20
  green: 50
status: sensor.battery_state
secondary: sensor.battery_time_to_full
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `entity` | string | required | Entity whose numeric state fills the ring. |
| `name` | string | friendly name | Label at the top left. |
| `min` | number | `0` | Value at which the ring is empty. |
| `max` | number | `100` | Value at which the ring is full. |
| `severity` | map | none | `green`, `yellow`, `red`: each is the lower bound where that band starts (same as the HA gauge card). The normal (`green`) band and a ring without severity use the card accent (`accent`, else the preset accent); `yellow` is amber and `red` is red whatever the accent. |
| `status` | string | none | Entity id (shown as its formatted state) or literal text; shown uppercase in the ring color. |
| `secondary` | string | none | Entity id whose formatted state follows the status after ` · ` in muted text. |
| `unit` | string | entity unit, else `%` | Unit shown beside the value. |

A non-numeric or unavailable state shows an empty ring with `—` in the center. The ring color does not change the card accent.

Default grid size: 6 columns, 3 rows (minimum 3).

## tank

A tank level tile (TANKS panel style): the tile is tinted with the accent, a stronger accent fill rises from the bottom to the level, with the name top-left, a big `NN%`, and the amount bottom-right.

```yaml
type: custom:vanpanel-tank
entity: sensor.fresh_water_level
name: Fresh water
kind: fresh
capacity: 32
capacity_unit: gal
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `entity` | string | required | Entity whose numeric state is the level in percent. |
| `name` | string | friendly name | Label at the top left. |
| `kind` | string | `custom` | One of `fresh` (blue), `grey` (green), `black` (red), `fuel` (amber), `propane` (grey), `custom`. |
| `capacity` | number | none | Tank capacity (positive); enables the amount line `round(capacity * level / 100)`. |
| `capacity_unit` | string | `gal` | Unit shown after the amount. |
| `accent` | string | theme accent | Accent used only when `kind` is `custom`; a non-custom kind color always wins. |

The level is clamped to 0-100. An unavailable or non-numeric state shows `—`, an empty fill, a dimmed tile and no amount.

Default grid size: 6 columns, 2 rows.

## toggle

A compact switch tile (BLUETTI SWITCHES style): a pill switch on the left and an uppercase label. The tile border takes the accent tint while the entity is on. Buttons, scripts and scenes use the `button` variant: an icon instead of the pill.

```yaml
type: custom:vanpanel-toggle
entity: switch.dc1
name: DC1
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `entity` | string | required | Entity to toggle or press. |
| `name` | string | friendly name | Label shown beside the switch. |
| `icon` | string | `mdi:power` | Icon for the `button` variant. |
| `variant` | string | `button` for `button`, `input_button`, `script`, `scene`; else `switch` | `switch` shows a pill (green with knob right when on, dark with knob left when off); `button` shows an icon and no pill. |
| `layout` | string | `row` | `row`: pill or icon beside the label in a short tile. `square`: a larger icon (or the pill) above the label in a tile as tall as it is wide, an easier touch target. In a `panel`, the panel's `columns` sets the square size. |

Tap toggles or presses through the default tap action (override with `tap_action`). An `unavailable` or missing entity dims the tile and taps do nothing; a `button.*` state of `unknown` or a timestamp stays usable. The host element carries an `on` attribute while the state is `on`.

Press feedback: while a finger is down the tile shades with the accent colour and shrinks slightly (host attribute `pressed`); after a tap it stays shaded for a moment and fades back (host attribute `flash`). Buttons have no on state, so this is their only sign a press registered. Dimmed tiles show neither.

A square button panel:

```yaml
type: custom:vanpanel-panel
title: Roof fan
columns: 3
cards:
  - {type: custom:vanpanel-toggle, entity: button.fan_power, name: Power, icon: "mdi:power", layout: square}
  - {type: custom:vanpanel-toggle, entity: button.fan_speed_up, name: Speed up, icon: "mdi:fan-plus", layout: square}
```

Default grid size: 6 columns, 1 row (`layout: square`: 3 columns, 2 rows).

## tabs

A row of large view tabs, for touch panels where Home Assistant's own header tabs are too small to hit. Hide HA's header on the panel (for example with the panel app's kiosk mode) and put this card at the top of every view, in a section that spans the full width (`column_span` equal to the view's `max_columns`). The tab for the current view is outlined and tinted with the accent; a tab shades while pressed.

```yaml
type: custom:vanpanel-tabs
tabs:
  - {path: controls, name: Controls, icon: "mdi:gesture-tap"}
  - {path: van, name: Van, icon: "mdi:van-utility"}
  - {path: /van-admin/van, name: Admin}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `tabs` | list | required | One entry per tab, in order. |
| `tabs[].path` | string | required | A view `path` of this dashboard (`controls`), or a full path starting with `/` (`/van-admin/van`) to open another dashboard. |
| `tabs[].name` | string | required | Label. |
| `tabs[].icon` | string | none | Icon before the label. |

The active tab is the one whose path matches the page; on the dashboard's root URL (no view in it) the first tab is active. Tapping the current tab does nothing. The card has no entity and ignores `tap_action`/`hold_action`.

Default grid size: 12 columns, 1 row.

## header

A page banner: a large clock with the date beneath it on the left, and the title (large, light, widely spaced caps) with an optional muted subtitle on the right. It has no entity and ignores taps unless you set `tap_action`. The clock re-renders at each minute boundary.

```yaml
type: custom:vanpanel-header
title: Sprinter
subtitle: Home base
clock: "12"
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | none | Title shown on the right, uppercased. |
| `subtitle` | string | none | Muted label under the title. |
| `clock` | string | Home Assistant time format | `"12"` or `"24"`; any other value is a config error. Without it the card follows `hass.locale.time_format`, falling back to the locale default for `language` and `system`. |

The date line reads like `THU · NOV 26 · 2026` and follows the Home Assistant language.

Default grid size: 12 columns, 2 rows.

## history

A time-series chart: bold title, a gradient-filled area for the first entity (lines only for the others), value labels on the right and five time labels underneath. History is fetched when the card first gets `hass`, whenever its config changes, and then every 5 minutes; ordinary state updates never trigger a fetch. If the fetch fails the previous data stays (a warning is logged once); with no data the card shows "No data".

```yaml
type: custom:vanpanel-history
title: State of Charge
hours: 24
entities:
  - sensor.battery_soc
  - entity: sensor.solar_power
    color: amber
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | none | Bold heading above the chart. |
| `entities` | list | required | Non-empty list of entity ids or `{ entity, color? }`. `color` is a named accent (`green`, `blue`, `amber`, `red`, `grey`) or any CSS color. Without it the first series uses the card accent (`accent`, else the theme accent) and the others use blue, amber, red, grey, green in order. The unit of the first entity is appended to the y labels. |
| `hours` | number | `24` | Time window ending now. |
| `mode` | string | `area` | `area` (straight segments) or `step` (holds each value until the next). |
| `accent` | string | theme accent | Color of the first series (see `color`). |
| `y_min` | number | `0` or the data minimum if lower | Fixed bottom of the y axis. |
| `y_max` | number | highest value rounded up to 1/2/5 x 10^n | Fixed top of the y axis. |

Time labels use `7:30a` / `12:30p` for 12-hour locales and `HH:mm` for 24-hour ones, following `hass.locale.time_format`.

The chart sits directly on the page (no tile surface or border). To give it a tile, override both tokens, e.g. `style: { card-surface: "#1a2232", border: "rgba(255,255,255,0.06)" }`.

Default grid size: 12 columns, 4 rows (minimum 3).

## panel

A titled container that lays out other cards in a grid. Library cards are created directly and get a raised surface; any other card type (weather, map, thermostat, ...) is created through Home Assistant's card helpers and, by default, blended into the panel (transparent background, no border or shadow, panel text colors).

```yaml
type: custom:vanpanel-panel
title: Bluetti switches
badge: Linked
columns: 2
cards:
  - type: custom:vanpanel-toggle
    entity: switch.bluetti_ac
  - type: custom:vanpanel-toggle
    entity: switch.bluetti_dc
  - type: weather-forecast
    entity: weather.home
    panel_span: 2
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | none | Uppercase heading on the left of the header row. |
| `badge` | string | none | Pill on the right. An entity id that exists shows its formatted state and unit and updates live; any other text is shown literally. |
| `columns` | number | `2` | Number of equal grid columns. |
| `cards` | list | required | Non-empty list of card configs. |
| `cards[].panel_span` | number | `1` | Columns the child spans. Removed from the config before it reaches the child. |
| `blend_children` | boolean | `true` | Blend non-library children into the panel (see above). Library children are never blended. |

Nesting built-in cards: put any standard card config in `cards` (`type: weather-forecast`, `type: map`, `type: thermostat`, ...). Use `type: custom:vanpanel-<card>` for library cards. If Home Assistant's card helpers are unavailable, a placeholder showing the card type is rendered; a child whose config is invalid renders a small error message in its slot.

With a numeric `grid_options.rows`, the panel fills its grid cell and the child rows share the height evenly; with `auto` rows (the default) each child keeps its natural height.

Library children pick their own colour preset; a panel's `theme` and `theme_entity` are handed to library children that don't set their own. Built-in children don't change with the preset.

The panel has no tap action of its own; taps go to the children. Default grid size: 12 columns, auto rows.

## power-flow

Sources on top, the battery in the middle and loads at the bottom, joined by elbow connectors. Active connectors are blue and dashed with an animated flow; idle ones are grey and still. Idle node tiles are dimmed. The flow moves in small steps (four per 1.6 s cycle) rather than smoothly, pauses while the page is hidden or the card is scrolled off-screen, and stops under `prefers-reduced-motion`. Set `animate: false` to keep the dashes static.

```yaml
type: custom:vanpanel-power-flow
sources:
  - entity: sensor.solar_power
    name: Solar
    icon: mdi:solar-panel
  - entity: sensor.shore_power
    name: Shore
    icon: mdi:power-plug
battery:
  entity: sensor.battery_power
  soc: sensor.battery_soc
loads:
  - entity: sensor.dc_load
    name: DC load
    icon: mdi:flash
  - entity: sensor.ac_load
    name: AC load
    icon: mdi:power-socket
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `sources` | list | required | 1 to 3 nodes: `entity`, `name`, optional `icon`, optional `invert`. |
| `battery.entity` | string | required | Battery power sensor in watts. |
| `battery.soc` | string | none | State of charge entity, shown as `NN%`. |
| `battery.name` / `battery.icon` | string | `Battery` / `mdi:battery` | Tile label and icon. |
| `battery.invert` | boolean | `false` | Flip the battery sign convention. |
| `loads` | list | required | 1 to 3 nodes, same fields as sources. |
| `idle_threshold` | number | `5` | Watts below which (absolute value) a flow is idle. |
| `animate` | boolean | `true` | `false` turns the flow animation off; active connectors stay blue and dashed. |

Sign conventions: a source with a positive value is producing (flows toward the battery); a load with a positive value is consuming (flows from the battery to the load); a battery with a positive value is charging, negative is discharging. A negative source or load animates the opposite way. Set `invert: true` on a node whose sensor uses the opposite sign. Tiles always show the absolute value; the direction is conveyed by the connector (and the Charging / Discharging / Idle label on the battery).

Default grid size: 12 columns, 6 rows (minimum 6).

## Colour presets

vanpanel ships its own accent colour presets, so they install and update with the card module (no Home Assistant theme files). One helper picks the accent for every vanpanel card on that Home Assistant. Presets change only the accent; backgrounds and surfaces stay the same.

| Preset | Accent |
| --- | --- |
| `green` (default) | `#5cc56b` |
| `copper` | `#d98a4e` (orange) |
| `ocean` | `#3fc7c9` (teal) |

The accent is the default card accent: units, icons, the toggle's on state, the stat bar, the panel badge, a ring's arc in its normal band (or with no `severity`), the first history series and a `custom` tank. The meaning colours stay the same in every preset: green (ok), blue (info), amber (warning), red (critical) and grey (inactive), so a ring's warning and critical bands, banner states and tank kinds look the same whatever the preset.

To pick the preset for the whole dashboard, create the helper in Home Assistant: Settings → Devices & services → Helpers → Create helper → Dropdown, name it `vanpanel theme` and give it the options `Green`, `Copper`, `Ocean`. Its entity becomes `input_select.vanpanel_theme`. Every card watches it, so changing the option re-themes open dashboards at once. Option names match case-insensitively; an unknown option (or no helper) means `green`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `theme` | string | none | Preset for this card (`green`, `copper`, `ocean`); wins over the helper. Any other value is a config error. |
| `theme_entity` | string | `input_select.vanpanel_theme` | Helper whose state names the preset. |

```yaml
type: custom:vanpanel-stat
entity: sensor.solar_power
theme: copper
```

Per-card `accent` and `style` still win over the preset (e.g. `accent: blue`, or `style: { surface: "#101010" }`). A preset is written onto each card as `--vanpanel-<token>` properties, so it also wins over the same `--vanpanel-*` variables set in a Home Assistant theme.

Presets don't change Home Assistant's own UI: the sidebar, the top bar, built-in cards inside a panel and the dashboard view background stay as they are. Set the view background yourself (for example with a view `background:` or a Home Assistant theme) if you want it to match.
