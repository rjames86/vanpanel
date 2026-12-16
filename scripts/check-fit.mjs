// Fit check for the mock preview pages: serves dev/ with Vite, opens each page in Playwright
// Chromium at the wall panel's 1280 x 632 viewport, and fails if the view would scroll, a
// section exceeds 8 grid rows, or any card's content spills out of its grid cell. Saves a
// screenshot per page to screenshots/preview/<YYYY-MM-DD>/<page>.png (same-day files are
// overwritten). The energy page is also shot in the copper and ocean colour presets
// (energy-copper.png, energy-ocean.png). Usage: node scripts/check-fit.mjs [page ...]
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const VIEWPORT = { width: 1280, height: 632 };
const HA_BAR = 56;
const MAX_SECTION = 8 * 56 + 7 * 8;
const PAGES = process.argv.slice(2).length ? process.argv.slice(2) : ["energy", "control", "stress", "buttons"];
const THEMED = { energy: ["copper", "ocean"] };
const RUNS = PAGES.flatMap((page) => [{ page }, ...(THEMED[page] ?? []).map((theme) => ({ page, theme }))]);
const SETTLE_MS = 1500;

const d = new Date();
const day = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
const outDir = join("screenshots", "preview", day);
mkdirSync(outDir, { recursive: true });

/** Runs in the page: returns a list of human-readable fit problems. */
function measure({ haBar, viewport, maxSection }) {
  const problems = [];
  const view = document.getElementById("view");
  const total = haBar + view.scrollHeight;
  if (total > viewport.height) problems.push(`content is ${total}px tall (HA bar + view), over ${viewport.height}px`);
  if (view.scrollWidth > view.clientWidth) problems.push(`view scrolls horizontally (${view.scrollWidth} > ${view.clientWidth})`);

  for (const sec of document.querySelectorAll(".section")) {
    const h = sec.getBoundingClientRect().height;
    if (h > maxSection + 0.5) problems.push(`section ${sec.dataset.section} is ${Math.round(h)}px tall, over 8 rows (${maxSection}px)`);
  }

  const describe = (el, card) => {
    const cls = typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).join(".") : "";
    return `${card} ${el.tagName.toLowerCase()}${cls}`;
  };
  const walk = function* (root) {
    for (const el of root.querySelectorAll("*")) {
      yield el;
      if (el.shadowRoot) yield* walk(el.shadowRoot);
    }
  };

  document.querySelectorAll(".cell").forEach((cell, i) => {
    const card = `[${cell.closest(".section").dataset.section}:${i} ${cell.dataset.card}]`;
    const box = cell.getBoundingClientRect();
    const fixed = cell.dataset.rows !== undefined;
    const host = cell.firstElementChild;
    const reported = new Set();
    for (const el of [host, ...walk(host.shadowRoot ?? host)]) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const where = describe(el, card);
      if (reported.has(where)) continue;
      if (r.left < box.left - 1 || r.right > box.right + 1) {
        problems.push(`${where} overflows its cell horizontally (${Math.round(r.left - box.left)}..${Math.round(r.right - box.left)} of ${Math.round(box.width)}px)`);
        reported.add(where);
      } else if (fixed && (r.top < box.top - 1 || r.bottom > box.bottom + 1)) {
        problems.push(`${where} overflows its cell vertically (bottom ${Math.round(r.bottom - box.top)} of ${Math.round(box.height)}px)`);
        reported.add(where);
      } else if (el instanceof HTMLElement && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) {
        if (getComputedStyle(el).overflowX === "visible") {
          problems.push(`${where} content is wider than the element (${el.scrollWidth} > ${el.clientWidth}px)`);
          reported.add(where);
        }
      }
    }
  });
  return problems;
}

const server = await createServer({ configFile: "vite.config.ts", root: "dev", server: { port: 5199, strictPort: false }, logLevel: "warn" });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch();
let failed = false;

try {
  for (const run of RUNS) {
    const name = run.page;
    const label = run.theme ? `${name}-${run.theme}` : name;
    const page = await browser.newPage({ viewport: VIEWPORT });
    const errors = [];
    page.on("pageerror", (e) => errors.push(`page error: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`console error: ${m.text()}`);
    });
    await page.goto(`${base}?page=${name}${run.theme ? `&theme=${run.theme}` : ""}&bare`);
    await page.waitForSelector(`body[data-ready="${name}"]`, { timeout: 15000 });
    await page.waitForTimeout(SETTLE_MS);
    const problems = [...errors, ...(await page.evaluate(measure, { haBar: HA_BAR, viewport: VIEWPORT, maxSection: MAX_SECTION }))];
    const file = join(outDir, `${label}.png`);
    await page.locator("#frame").screenshot({ path: file });
    if (problems.length) {
      failed = true;
      console.error(`FAIL ${label} (${file})`);
      for (const p of problems) console.error(`  - ${p}`);
    } else {
      console.log(`PASS ${label} (${file})`);
    }
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
