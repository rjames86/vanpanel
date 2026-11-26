// Build, copy the bundle to Home Assistant over SSH, and register it as a Lovelace resource.
// Env: HA_URL, HA_TOKEN, HA_SSH (user@host), optional HA_SSH_PORT (default 22).
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { planResource } from "./resource-plan.mjs";
import { validatePort, validateSshTarget } from "./validate.mjs";

const TIMEOUT_MS = 15000;
const REMOTE_SUBDIR = "www/van-ui";
const PUBLIC_PATH = "/local/van-ui/van-ui.js";

function fail(message) {
  console.error(`deploy: ${message}`);
  process.exit(1);
}

const { HA_URL, HA_TOKEN, HA_SSH } = process.env;
const HA_SSH_PORT = process.env.HA_SSH_PORT || "22";

if (!HA_URL || !HA_TOKEN || !HA_SSH) fail("HA_URL, HA_TOKEN and HA_SSH are required");
if (!validateSshTarget(HA_SSH)) fail("HA_SSH must look like user@host");
if (!validatePort(HA_SSH_PORT)) fail("HA_SSH_PORT must be a port number from 1 to 65535");

let baseUrl;
try {
  baseUrl = new URL(HA_URL);
} catch {
  fail("HA_URL is not a valid URL");
}
if (!["http:", "https:"].includes(baseUrl.protocol)) fail("HA_URL must start with http:// or https://");
const wsUrl = `${baseUrl.protocol === "https:" ? "wss:" : "ws:"}//${baseUrl.host}/api/websocket`;

function run(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: "utf8", timeout: 60000, ...opts });
}

// 1. Build.
const build = spawnSync("npm", ["run", "build"], { stdio: "inherit" });
if (build.status !== 0) fail("build failed");

// 2. Version string.
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const sha = run("git", ["rev-parse", "--short", "HEAD"]).trim();
const dirty = run("git", ["status", "--porcelain"]).trim() !== "";
const version = `${pkg.version}+${sha}${dirty ? `.dirty${Math.floor(Date.now() / 1000)}` : ""}`;
const resourceUrl = `${PUBLIC_PATH}?v=${version}`;

// 3. Copy over SSH.
const sshOpts = ["-o", "ConnectTimeout=15", "-o", "BatchMode=yes"];
const sshArgs = ["-p", HA_SSH_PORT, ...sshOpts];
let configDir;
try {
  configDir = run("ssh", [...sshArgs, "--", HA_SSH, "if [ -d /homeassistant ]; then echo /homeassistant; else echo /config; fi"]).trim();
  if (!/^\/(homeassistant|config)$/.test(configDir)) fail(`unexpected config dir from host: ${configDir}`);
  const target = `${configDir}/${REMOTE_SUBDIR}`;
  run("ssh", [...sshArgs, "--", HA_SSH, `mkdir -p ${target}`]);
  run("scp", ["-P", HA_SSH_PORT, ...sshOpts, "--", "dist/van-ui.js", `${HA_SSH}:${target}/van-ui.js`]);
} catch (err) {
  fail(`ssh/scp failed: ${err.message.split("\n")[0]}`);
}
console.log(`Copied dist/van-ui.js to ${configDir}/${REMOTE_SUBDIR}/`);

// 4. Register the resource over the websocket API.
function register() {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const timer = setTimeout(() => {
      reject(new Error(`timed out after ${TIMEOUT_MS / 1000}s talking to Home Assistant`));
      try { ws.close(); } catch {}
    }, TIMEOUT_MS);
    const done = (err, value) => {
      clearTimeout(timer);
      try { ws.close(); } catch {}
      err ? reject(err) : resolve(value);
    };
    const call = (payload) =>
      new Promise((res, rej) => {
        const id = nextId++;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, ...payload }));
      });

    ws.addEventListener("error", () => done(new Error(`could not connect to ${wsUrl}`)));
    ws.addEventListener("close", () => done(new Error("connection closed before finishing")));
    ws.addEventListener("message", async (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.type === "auth_required") {
        ws.send(JSON.stringify({ type: "auth", access_token: HA_TOKEN }));
      } else if (msg.type === "auth_invalid") {
        done(new Error("authentication failed (auth_invalid): check HA_TOKEN"));
      } else if (msg.type === "auth_ok") {
        try {
          const resources = await call({ type: "lovelace/resources" });
          const plan = planResource(resources, resourceUrl);
          if (plan.op === "create") {
            await call({ type: "lovelace/resources/create", res_type: "module", url: resourceUrl });
            console.log("Registered new dashboard resource.");
          } else if (plan.op === "update") {
            await call({ type: "lovelace/resources/update", resource_id: plan.id, res_type: "module", url: resourceUrl });
            console.log(`Updated dashboard resource ${plan.id}.`);
            if (plan.duplicates.length) console.warn(`Warning: duplicate resources with the same path (ids ${plan.duplicates.join(", ")}); remove them in Settings > Dashboards > Resources.`);
          } else {
            console.log("Dashboard resource already up to date.");
          }
          done(null);
        } catch (err) {
          done(err);
        }
      } else if (msg.type === "result" && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.success ? res(msg.result) : rej(new Error(msg.error?.message ?? "request failed"));
      }
    });
  });
}

try {
  await register();
} catch (err) {
  fail(err.message);
}
console.log(`Resource URL: ${resourceUrl}`);
console.log("Hard-refresh open dashboards (and the wall panel's browser) to load the new bundle.");
