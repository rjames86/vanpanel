// Pure helpers for scripts/fleet.mjs.
import { parse } from "yaml";

/** Read the `vanpanel:` block of a van.yaml; null when absent or incomplete. */
export function parseVan(yamlText, slug) {
  let doc;
  try {
    doc = parse(yamlText);
  } catch {
    return null;
  }
  const block = doc && typeof doc === "object" ? doc.vanpanel : null;
  if (!block || typeof block !== "object") return null;
  const { ha_url: haUrl, token_ref: tokenRef } = block;
  if (typeof haUrl !== "string" || !haUrl || typeof tokenRef !== "string" || !tokenRef) return null;
  return { slug, haUrl, tokenRef };
}

/** The vanpanel update entity: entity_id match preferred over title match. */
export function findUpdateEntity(states) {
  const updates = states.filter((s) => s.entity_id.startsWith("update."));
  const byId = updates.find((s) => s.entity_id.toLowerCase().includes("vanpanel"));
  if (byId) return byId.entity_id;
  const byTitle = updates.find((s) => String(s.attributes?.title ?? "").toLowerCase().includes("vanpanel"));
  return byTitle ? byTitle.entity_id : null;
}

/** One aligned line per van. `current` with a `to` means an update is available (check mode). */
export function summarize(results) {
  if (!results.length) return "No vans.";
  const width = Math.max(...results.map((r) => r.slug.length)) + 2;
  return results
    .map((r) => {
      const name = r.slug.padEnd(width);
      switch (r.status) {
        case "updated": return `${name}${r.from ?? "?"} → ${r.to ?? "?"}  ✓`;
        case "current": return r.to ? `${name}${r.from ?? "?"} → ${r.to}  available` : `${name}${r.from ?? "?"}  up to date`;
        case "offline": return `${name}offline — skipped`;
        default: return `${name}error: ${r.message ?? "unknown error"}`;
      }
    })
    .join("\n");
}

/** Closing reminder after a run that updated at least one van; null otherwise. */
export function reloadNote(results) {
  if (!results.some((r) => r.status === "updated")) return null;
  return "Open dashboards keep running the old version until the page reloads: use the wall panel's reload, or reload the browser.";
}
