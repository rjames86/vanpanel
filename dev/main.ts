/**
 * Mock preview page: renders the library cards in an HA-like sections view inside the wall
 * panel's 1280 x 632 viewport, driven by a simulated scenario.
 *
 * URL parameters: `page` (energy | control | stress | buttons), `theme` (colour preset: green | copper | ocean;
 * sets the mock input_select.vanpanel_theme helper), `start` (simulated start time, "HH:MM", default
 * 07:20), `freeze` (stop the clock at the start time), `bare` (hide the toolbar; used by
 * scripts/check-fit.mjs).
 */
import "./ha-icon";
import "../src/index";
import type { HomeAssistant } from "../src/ha/types";
import { DEFAULT_PRESET, DEFAULT_THEME_ENTITY, PRESET_NAMES, PRESETS, presetName } from "../src/styles/presets";
import { createMockHass } from "./mock-hass";
import { PAGES, renderPage } from "./pages";
import { createScenario, installSimClock, SCENARIO_NAME, todayAt } from "./scenario";

type WithHass = HTMLElement & { hass?: HomeAssistant; updateComplete?: Promise<unknown> };

const params = new URLSearchParams(location.search);
const frozen = params.has("freeze");
const start = todayAt(params.get("start") ?? "07:20");
const simNow = installSimClock(start, frozen);
const scenario = createScenario(start);
const mock = createMockHass(scenario.initial, { history: scenario.history });

// The theme helper, as Home Assistant would expose a Dropdown helper with the preset display names.
const themeOptions = PRESET_NAMES.map((n) => PRESETS[n].label);
const setTheme = (name: string): void =>
  mock.setState(DEFAULT_THEME_ENTITY, PRESETS[presetName(name) ?? DEFAULT_PRESET].label, { options: themeOptions });
setTheme(params.get("theme") ?? DEFAULT_PRESET);

const themeSelect = document.getElementById("theme") as HTMLSelectElement;
for (const name of PRESET_NAMES) themeSelect.add(new Option(PRESETS[name].label, name));
themeSelect.value = presetName(params.get("theme") ?? undefined) ?? DEFAULT_PRESET;
themeSelect.addEventListener("change", () => {
  const url = new URL(location.href);
  url.searchParams.set("theme", themeSelect.value);
  history.replaceState(null, "", url);
  setTheme(themeSelect.value);
});

const select = document.getElementById("page") as HTMLSelectElement;
const view = document.getElementById("view")!;
const clock = document.getElementById("clock")!;
document.getElementById("scenario")!.textContent = `${SCENARIO_NAME} · 1 s = 1 min${frozen ? " · frozen" : ""}`;
if (params.has("bare")) document.body.classList.add("bare");

let cards: WithHass[] = [];

async function show(name: string): Promise<void> {
  const page = PAGES[name] ?? PAGES.energy!;
  document.body.removeAttribute("data-ready");
  cards = renderPage(view, page, mock.hass);
  // Let Lit render and panels build their children, then flag the page as ready for screenshots.
  await Promise.all(cards.map((c) => c.updateComplete));
  await new Promise((r) => setTimeout(r, 50));
  await Promise.all(cards.map((c) => c.updateComplete));
  document.body.dataset.ready = name;
}

for (const name of Object.keys(PAGES)) select.add(new Option(PAGES[name]!.title, name));
const initial = params.get("page") ?? "energy";
select.value = PAGES[initial] ? initial : "energy";
select.addEventListener("change", () => {
  const url = new URL(location.href);
  url.searchParams.set("page", select.value);
  history.replaceState(null, "", url);
  void show(select.value);
});

mock.subscribe((hass) => {
  for (const card of cards) card.hass = hass;
});

const showClock = () => {
  clock.textContent = new Date(simNow()).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};

function tick(): void {
  const inverterOn = mock.hass.states["switch.inverter"]?.state === "on";
  const next = scenario.step(simNow(), inverterOn);
  for (const [id, value] of Object.entries(next)) {
    if (mock.hass.states[id]?.state !== value) mock.setState(id, value);
  }
  showClock();
}

showClock();
void show(select.value);
if (!frozen) setInterval(tick, 1000);
