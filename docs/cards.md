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
