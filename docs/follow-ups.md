# Follow-ups after v1

Deferred findings from the task reviews and the final whole-branch review (2026-11-26). Items already fixed or made obsolete (the SSH deploy script was dropped) are left out.

## Before installing on customer vans

- **Text scaling:** values and titles use fixed sizes, so long van or entity names overflow or get cropped. The spec says text should scale down rather than overflow. Use `clamp()` or container queries, plus ellipsis on labels.
- **Fleet:** the 15 s timeout also covers `update.install`, so a slow download is reported as an error even though the install continues. An unavailable update entity is reported as "current". An empty van list exits 0 before the unknown-slug check.
- **Power-flow animation:** measure its CPU cost on the R128 panel; if it's high, use `steps()` timing or a slower cycle.
- **Touch:** `pointerup` lacks the `isPrimary`/`button` guard that `pointerdown` has, so a second finger's release can complete the first press.

## Check during the first live install

- `color-mix()` works in the panel's WebView (needs Chrome 111+). Tank, banner, toggle "on" and history grid lines depend on it.
- Long-press on a toggle opens more-info.
- A thermostat inside a 6-row panel doesn't overflow its cell.
- The Marketplace update entity for vanpanel exists and is enabled.

## Later (minor)

- Format: object-valued attributes render as "[object Object]" (`src/ha/format.ts`); `hass.locale.number_format` is ignored; a new `Intl.NumberFormat` is created per read (cache by language and decimals); stat's `format()` duplicates `formatNumber`.
- Base: the style key `accent` conflicts with the `accent()` writer; `runAction` rejections are unhandled (console noise); `perform_action` without a "." passes an undefined service; cards register with `preview: true` but have no `getStubConfig`.
- Stat: the MAX line loses its unit when the entity is unavailable; a quoted numeric `max` ("50") is treated as an entity id; `bar: true` without `max` renders nothing; hard-coded 18px/13px sizes; no `role=progressbar`.
- Banner: unavailable/unknown is tinted blue (map to grey); `states` lookup is case-sensitive (document it).
- Ring: an unavailable status entity shows a bold "—"; `ringDash` with ±Infinity gives 0; severity tie-break unpinned.
- Tank: `kind in KIND_ACCENT` accepts prototype keys (use `Object.hasOwn`); `capacity: Infinity` passes validation.
- Toggle: an unavailable entity also blocks custom tap/hold actions (no more-info on an offline relay); pointer cursor on a disabled tile.
- Header: uses the browser time zone (ignores `hass.locale.time_zone: server`); date order and AM/PM placement aren't locale-aware.
- Panel: `panel_span`/`columns` not validated; `shouldUpdate` duplicates the badge check; `config.badge` read without `?.`; `getCardSize()` returns 2 for auto rows; `ll-rebuild` not handled for late-defined custom children.
- History: non-finite `hours`/`y_min`/`y_max` give NaN; y labels ignore the locale; x labels span the y-label column; 12/24 h helper duplicated from header; `memoMisses` is public; double-fetch if `setConfig` happens while detached.
- Power-flow: node `name` not required; `idle_threshold` not validated; `read()` called twice per node.
- Build/tooling: console banner colors aren't palette values; `check-size` throws raw ENOENT when dist is missing; check-fit passes when a card renders an error/placeholder and overwrites screenshots on failure; preview screenshots aren't deterministic (the preview header now lags the 1 s = 1 min sim clock); `undoBump` throwing would mask the original release error.
- Visual: tank label straddles the fill edge at high levels; stat bar clipped by the tile's bottom radius.
- Tests to add: base (pointerleave cancel, stray pointerup, config-only shouldUpdate, input_button/scene defaults, action.entity), stat, list, ring, tank, toggle, header (Intl default), panel (render skipping, blend_children false), history (timer, warn-once, labels, colors, carry-in), power-flow (idle_threshold, battery.invert, 1 or 3 nodes), examples (more entity domains, no third-party-branding guard).
