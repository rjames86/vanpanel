# van-ui cards

van-ui is a private library of dark-themed custom Lovelace cards for Home Assistant, built for van dashboards. Every card is shipped in the single `van-ui.js` module and referenced in YAML as `type: custom:van-ui-<card>`.

All cards also accept the shared options `accent` (`green`, `blue`, `amber`, `red`, `grey`, or any CSS color), `style` (token overrides, e.g. `value-size: 32px`), `tap_action`, `hold_action` and `grid_options`.

## stat

A single value with its unit, an optional `MAX` sub-line and an optional progress bar.

```yaml
type: custom:van-ui-stat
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
| `accent` | string | `green` | Accent color for unit, icon, max number and bar. |

Default grid size: 6 columns, 2 rows (minimum 2 rows).

## list

A titled panel of label and value rows (System Info, Solar History style), with a hairline between rows.

```yaml
type: custom:van-ui-list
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
type: custom:van-ui-banner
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
