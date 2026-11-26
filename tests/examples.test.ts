import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { parse } from "yaml";
import { PREFIX } from "../src/name";

const DIR = join(__dirname, "..", "examples");
const FILES = ["energy.yaml", "control-center.yaml", "dev-van.yaml"];
const MAX_SECTION_ROWS = 8;
const TYPE = new RegExp(`^custom:${PREFIX}-(.+)$`);

type Card = { type: string; cards?: Card[]; grid_options?: { rows?: unknown; columns?: unknown }; [k: string]: unknown };
type Section = { cards?: Card[] };
type CardEl = HTMLElement & { setConfig(c: unknown): void; getGridOptions(): { columns?: unknown; rows?: unknown } };

const load = (file: string) => parse(readFileSync(join(DIR, file), "utf-8"));
const sectionsOf = (doc: any): Section[] => (doc.views ?? []).flatMap((v: any) => v.sections ?? []);

/** Every card in a section, including those nested in panels. */
function* walk(cards: Card[] = []): Generator<Card> {
  for (const c of cards) {
    yield c;
    yield* walk(c.cards);
  }
}

const make = (config: Card): CardEl => document.createElement(config.type.replace(/^custom:/, "")) as CardEl;

beforeAll(async () => {
  vi.spyOn(console, "info").mockImplementation(() => {});
  await import("../src/index");
});

describe("example dashboards", () => {
  it("ships the three examples", () => {
    expect(readdirSync(DIR).sort()).toEqual([...FILES].sort());
  });

  for (const file of FILES) {
    describe(file, () => {
      const doc = load(file);
      const sections = sectionsOf(doc);

      it("is a dark sections view with 3 max columns", () => {
        expect(doc.views).toHaveLength(1);
        const view = doc.views[0];
        expect(view.type).toBe("sections");
        expect(view.max_columns).toBe(3);
        expect(view.background).toBe("#0e1420");
        expect(sections.length).toBeGreaterThan(0);
      });

      it("uses only registered cards and every config is accepted", () => {
        let customCards = 0;
        for (const section of sections) {
          for (const card of walk(section.cards)) {
            const m = TYPE.exec(card.type);
            if (!m) continue; // standard HA cards nested in panels
            customCards++;
            expect(customElements.get(`${PREFIX}-${m[1]}`), card.type).toBeDefined();
            expect(() => make(card).setConfig(card), card.type).not.toThrow();
          }
        }
        expect(customCards).toBeGreaterThan(0);
      });

      it(`keeps every section within ${MAX_SECTION_ROWS} rows`, () => {
        for (const [i, section] of sections.entries()) {
          let total = 0;
          let lineCols = 0;
          let lineRows = 0;
          for (const card of section.cards ?? []) {
            const el = make(card);
            el.setConfig(card);
            const grid = { ...el.getGridOptions(), ...(card.grid_options ?? {}) };
            const cols = grid.columns === "full" || grid.columns === undefined ? 12 : Number(grid.columns);
            const rows = typeof grid.rows === "number" ? grid.rows : 0; // "auto" is skipped
            if (lineCols + cols > 12) {
              total += lineRows;
              lineCols = 0;
              lineRows = 0;
            }
            lineCols += cols;
            lineRows = Math.max(lineRows, rows);
          }
          total += lineRows;
          expect(total, `${file} section ${i}`).toBeLessThanOrEqual(MAX_SECTION_ROWS);
        }
      });
    });
  }

  it("dev-van uses the Sprinter title, three sections and only the listed entities", () => {
    const text = readFileSync(join(DIR, "dev-van.yaml"), "utf-8");
    const doc = parse(text);
    const cards = sectionsOf(doc).flatMap((s) => [...walk(s.cards)]);
    expect(cards.some((c) => c.type === `custom:${PREFIX}-header` && c.title === "Sprinter")).toBe(true);
    expect(sectionsOf(doc)).toHaveLength(3);
    const allowed = new Set(
      `climate.van_roamiq_thermostat sensor.van_roamiq_temperature sensor.van_roamiq_humidity sensor.van_roamiq_cpu_usage
       sensor.van_roamiq_ram_usage sensor.van_roamiq_soc_temperature switch.van_roamiq_relay_1 switch.van_roamiq_relay_2
       switch.van_roamiq_io_output_1 switch.van_roamiq_io_output_2 light.van_roamiq_led button.van_roamiq_wake_screen
       button.van_roamiq_sleep_screen button.van_roamiq_reload sensor.system_monitor_processor_temperature
       sensor.system_monitor_disk_usage sensor.system_monitor_processor_use sensor.system_monitor_memory_usage
       sensor.roamiq_up_since binary_sensor.van_roamiq_screen`.split(/\s+/),
    );
    const used = text.match(/\b(?:sensor|switch|light|button|climate|binary_sensor|weather|input_\w+)\.[a-z0-9_]+/g) ?? [];
    expect(used.length).toBeGreaterThan(0);
    for (const id of used) expect(allowed.has(id), id).toBe(true);
    expect(text).toMatch(/relay[\s\S]*(immediate|no confirmation)/i);
  });
});
