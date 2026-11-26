// Update vanpanel on every reachable van via Home Assistant's update.install.
// Usage: npm run fleet -- [--check] [--all | <slug>...]
// Env:   VANPANEL_VAN_REPO (default ../homeassistant-van). Tokens come from `op read`, never printed.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findUpdateEntity, parseVan, reloadNote, summarize } from "./fleet-lib.mjs";

const TIMEOUT_MS = 15000;
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const vanRepo = resolve(process.env.VANPANEL_VAN_REPO || join(repoRoot, "..", "homeassistant-van"));

class Offline extends Error {}

const args = process.argv.slice(2);
const check = args.includes("--check");
const slugs = args.filter((a) => !a.startsWith("--"));

function listVans() {
  const dir = join(vanRepo, "vans");
  if (!existsSync(dir)) return [];
  const vans = [];
  for (const slug of readdirSync(dir).sort()) {
    if (slug === "_template" || slug.startsWith(".")) continue;
    const file = join(dir, slug, "van.yaml");
    if (!existsSync(file)) continue;
    const van = parseVan(readFileSync(file, "utf8"), slug);
    if (van) vans.push(van);
  }
  return vans;
}

function readToken(ref) {
  try {
    return execFileSync("op", ["read", ref], { encoding: "utf8", timeout: 30000, stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    throw new Error("could not read token with op (signed in? token_ref correct?)");
  }
}

// Open the websocket, authenticate, then run `work(call)`. Never includes the token in errors.
function withHa(haUrl, token, work) {
  const base = new URL(haUrl);
  const wsUrl = `${base.protocol === "https:" ? "wss:" : "ws:"}//${base.host}/api/websocket`;
  return new Promise((resolvePromise, reject) => {
    let ws;
    let nextId = 1;
    let connected = false;
    const pending = new Map();
    let finished = false;
    const finish = (err, value) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      try { ws.close(); } catch {}
      err ? reject(err) : resolvePromise(value);
    };
    const timer = setTimeout(() => finish(connected ? new Error("timed out") : new Offline("timed out connecting")), TIMEOUT_MS);
    const call = (payload) =>
      new Promise((res, rej) => {
        const id = nextId++;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, ...payload }));
      });
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      finish(new Offline("could not open websocket"));
      return;
    }
    ws.addEventListener("error", () => finish(connected ? new Error("connection error") : new Offline("could not connect")));
    ws.addEventListener("close", () => finish(connected ? new Error("connection closed early") : new Offline("could not connect")));
    ws.addEventListener("message", async (event) => {
      let msg;
      try {
        msg = JSON.parse(String(event.data));
      } catch {
        finish(new Error("received a non-JSON message from Home Assistant"));
        return;
      }
      if (msg.type === "auth_required") {
        connected = true;
        ws.send(JSON.stringify({ type: "auth", access_token: token }));
      } else if (msg.type === "auth_invalid") {
        finish(new Error("authentication failed (auth_invalid)"));
      } else if (msg.type === "auth_ok") {
        try {
          finish(null, await work(call));
        } catch (err) {
          finish(new Error(err instanceof Error ? err.message : "request failed"));
        }
      } else if (msg.type === "result" && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.success ? res(msg.result) : rej(new Error(msg.error?.message ?? "request failed"));
      }
    });
  });
}

async function updateVan(van) {
  const token = readToken(van.tokenRef);
  return withHa(van.haUrl, token, async (call) => {
    const states = await call({ type: "get_states" });
    const entityId = findUpdateEntity(states);
    if (!entityId) return { slug: van.slug, status: "error", message: "vanpanel not installed" };
    const entity = states.find((s) => s.entity_id === entityId);
    const from = entity.attributes?.installed_version;
    const latest = entity.attributes?.latest_version;
    if (entity.state !== "on") return { slug: van.slug, status: "current", from };
    if (check) return { slug: van.slug, status: "current", from, to: latest };
    await call({ type: "call_service", domain: "update", service: "install", service_data: { entity_id: entityId } });
    return { slug: van.slug, status: "updated", from, to: latest };
  });
}

const all = listVans();
if (!all.length) {
  console.log(`No vans configured (looked in ${join(vanRepo, "vans")}; each needs a vanpanel: block with ha_url and token_ref).`);
  process.exit(0);
}
const vans = slugs.length ? all.filter((v) => slugs.includes(v.slug)) : all;
const unknown = slugs.filter((s) => !all.some((v) => v.slug === s));
if (unknown.length) {
  console.error(`fleet: no vanpanel config for: ${unknown.join(", ")}`);
  process.exit(1);
}

const results = [];
for (const van of vans) {
  try {
    results.push(await updateVan(van));
  } catch (err) {
    results.push(
      err instanceof Offline
        ? { slug: van.slug, status: "offline" }
        : { slug: van.slug, status: "error", message: err instanceof Error ? err.message : "failed" },
    );
  }
}
console.log(summarize(results));
const note = reloadNote(results);
if (note) console.log(`\n${note}`);
process.exit(results.some((r) => r.status === "error") ? 1 : 0);
