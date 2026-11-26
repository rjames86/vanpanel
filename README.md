# van-ui

A private library of dark-themed custom Lovelace cards for Home Assistant, built for van dashboards on a 1280 x 632 wall panel. Ten cards ship in one ES module (`van-ui.js`, at most 150 KB, no runtime network loads, `lit` as the only dependency) and are configured in YAML only.

## Cards

| Card | Purpose |
| --- | --- |
| `header` | Page banner with clock, date and title |
| `panel` | Titled container that lays out other cards in a grid |
| `stat` | Single value with unit, MAX line and bar |
| `ring` | Circular gauge with status line |
| `list` | Titled label and value rows |
| `toggle` | Compact switch or button tile |
| `tank` | Tank level tile |
| `power-flow` | Sources, battery and loads with animated connectors |
| `history` | Time-series chart |
| `banner` | One-row status banner |

Options for every card are in [docs/cards.md](docs/cards.md). Use a card as `type: custom:van-ui-<card>`.

Example dashboards (HA sections-view YAML) are in [examples/](examples/): `energy.yaml`, `control-center.yaml` and `dev-van.yaml`. The first two use placeholder entity IDs listed in a comment at the top; replace them with your own.

## Install

`npm run deploy` builds the bundle, copies it to Home Assistant over SSH and registers it as a dashboard resource. It needs Node 22 or newer (for the global `WebSocket`), the **Terminal & SSH** app running on Home Assistant, and three environment variables:

| Variable | Meaning |
| --- | --- |
| `HA_URL` | Home Assistant base URL, e.g. `http://homeassistant.local:8123` |
| `HA_TOKEN` | A long-lived access token (kept in the environment only, never written to a file) |
| `HA_SSH` | SSH target for the Terminal & SSH app, e.g. `root@homeassistant.local` |
| `HA_SSH_PORT` | Optional SSH port (default `22`) |

```sh
npm install
HA_URL=... HA_TOKEN=... HA_SSH=... npm run deploy
```

The bundle lands in `/homeassistant/www/van-ui/` (or `/config/www/van-ui/` when that is the config directory name) and is served as `/local/van-ui/van-ui.js?v=<version>+<git short sha>` (plus `.dirty<unix time>` when the working tree has uncommitted changes), registered as a resource of type `module`. Then paste an example from `examples/` into a dashboard's raw configuration editor.

## Update

Change the code, bump `version` in `package.json` if you like, and run `npm run deploy` again. The resource URL carries the version and git short sha, so the deploy updates the registered resource and browsers fetch the new file. Reload the dashboard (the wall panel's browser too) to pick it up.

## Develop

```sh
npm run dev          # preview page with a mock hass at http://localhost:5173
npm test             # vitest (happy-dom)
npm run typecheck    # tsc --noEmit
npm run build        # vite build + bundle size check
npm run check:fit    # Playwright: previews fit 1280 x 632 with at most 8 rows per section
```

## Add a new card

1. Create `src/cards/<card>.ts`. Copy the pattern of a small card such as `src/cards/stat.ts`: extend `VanCard`, set `static gridDefaults`, implement `validate` and `render` (wrap content in `renderTile`), and use only `var(--vu-...)` tokens from `src/styles/tokens.ts`.
2. Register it at the bottom of the file with `defineCard(`${PREFIX}-<card>`, Class, { name, description })`.
3. Import it in `src/index.ts`.
4. Add `tests/<card>.test.ts` (helpers: `mockHass`, `mount`, `tap` in `tests/helpers.ts`).
5. Add a section to `docs/cards.md`: a YAML example and an option table (name, type, default, description).
6. Use it in an example if it helps, then run `npm test`, `npm run typecheck` and `npm run build`.

## Renaming the product

The name prefix lives in one place: `PREFIX` in `src/name.ts`. Change it and every tag (`<prefix>-<card>`), YAML type (`custom:<prefix>-<card>`) and CSS override variable (`--<prefix>-<token>`) follows. The remaining spots to update by hand are the build and deploy names: the output file name in `vite.config.ts` and `scripts/`, the `name` in `package.json`, the install path `/local/van-ui/` in the deploy script, and the `custom:van-ui-` types in `docs/` and `examples/`.
