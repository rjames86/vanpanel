# vanpanel

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=rjames86&repository=vanpanel&category=plugin)

A library of dark-themed custom Lovelace cards for Home Assistant, built for van dashboards on a 1280 x 632 wall panel. Ten cards ship in one ES module (`vanpanel.js`, at most 150 KB, no runtime network loads, `lit` as the only dependency) and are configured in YAML only.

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

Options for every card are in [docs/cards.md](docs/cards.md). Use a card as `type: custom:vanpanel-<card>`.

Example dashboards (HA sections-view YAML) are in [examples/](examples/): `energy.yaml`, `control-center.yaml` and `dev-van.yaml`. The first two use placeholder entity IDs listed in a comment at the top; replace them with your own.

## Install

On each van (Home Assistant with the Marketplace available):

1. Settings, Marketplace, menu (three dots), **Add from link**.
2. Paste the repository URL: `https://github.com/rjames86/vanpanel`, choose the type **Plugin** (dashboard), and confirm.
3. Download the latest release. The Marketplace copies `vanpanel.js` onto the van (it keeps working offline) and registers the dashboard resource itself.
4. Hard-refresh the dashboard, then paste an example from `examples/` into a dashboard's raw configuration editor. This applies to every later update too: an open dashboard keeps running the old version until the page reloads, so on a wall panel use the panel's reload (on the dev van: `button.van_roamiq_reload`) or reload the browser.

## Releasing

```sh
npm run release -- patch      # or minor / major; add --yes to skip the confirmation
```

Run it from a clean `main` with an `origin` remote and `gh` signed in. It runs the tests, typecheck and build, bumps `package.json`, commits `Release vX.Y.Z`, creates an annotated tag, pushes `main` and then the tag, and creates a GitHub release with `dist/vanpanel.js` attached (notes come from the commit subjects since the previous tag, or all commits for the first release; earlier `Release v...` commits are left out). Each van then shows the update in its own Settings.

Before changing anything it checks that `gh` is signed in, `main` is not behind `origin/main`, and the tag does not exist locally or on the remote. If a step fails part-way, the command prints what state was left and the exact command to finish. For example, if only the GitHub release failed: `gh release create vX.Y.Z dist/vanpanel.js --verify-tag --title vX.Y.Z`. A failed build or commit undoes the version bump.

## Updating all vans

`npm run fleet` calls Home Assistant's `update.install` on the vanpanel update entity of every reachable van, over Tailscale, and prints one line per van (updated, up to date, offline or error). It needs Node 22 or newer (global `WebSocket`) and the 1Password CLI (`op`), signed in.

```sh
npm run fleet -- --check            # report installed vs latest, change nothing
npm run fleet                       # update every van that has an update
npm run fleet -- sprinter ducato    # only these vans
```

Vans are listed in the van repo (`VANPANEL_VAN_REPO`, default `../homeassistant-van`) as `vans/<slug>/van.yaml`; the `_template` folder is skipped. Add a block to each:

```yaml
vanpanel:
  ha_url: https://sprinter.tail1234.ts.net:8123
  token_ref: op://Vans/sprinter/vanpanel-token   # 1Password reference to a long-lived access token
```

Tokens are read with `op read` at run time and never stored or printed. Vans that cannot be reached are reported as offline and skipped; the exit code is 1 only if a van reports an error (for example vanpanel not installed).

Installing an update does not touch dashboards that are already open: an always-on wall panel keeps running the old version until its page reloads. After an update, reload each panel with its reload button (on the dev van: `button.van_roamiq_reload`) or reload the browser. When at least one van was updated, `npm run fleet` ends with a line reminding you of this.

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

The name prefix lives in one place: `PREFIX` in `src/name.ts`. Change it and every tag (`<prefix>-<card>`), YAML type (`custom:<prefix>-<card>`) and CSS override variable (`--<prefix>-<token>`) follows. The remaining spots to update by hand are the output file name in `vite.config.ts`, `scripts/` and `hacs.json`, the `name` in `package.json`, and the `custom:vanpanel-` types in `docs/` and `examples/`.
