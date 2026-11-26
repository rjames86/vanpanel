import type { ActionConfig, HomeAssistant } from "./types";
import { domainOf } from "./format";

const TOGGLE_DOMAINS = new Set(["switch", "light", "fan", "input_boolean", "cover", "lock"]);
const PRESS_DOMAINS = new Set(["button", "input_button"]);
const RUN_DOMAINS = new Set(["script", "scene"]);

export function defaultTapAction(entityId: string | undefined): ActionConfig {
  if (!entityId) return { action: "none" };
  const domain = domainOf(entityId);
  if (TOGGLE_DOMAINS.has(domain)) return { action: "toggle" };
  if (PRESS_DOMAINS.has(domain)) {
    return { action: "perform-action", perform_action: `${domain}.press`, target: { entity_id: entityId } };
  }
  if (RUN_DOMAINS.has(domain)) {
    return { action: "perform-action", perform_action: `${domain}.turn_on`, target: { entity_id: entityId } };
  }
  return { action: "more-info" };
}

function confirmText(c: ActionConfig["confirmation"]): string | undefined {
  if (!c) return undefined;
  if (c === true) return "Are you sure?";
  return c.text ?? "Are you sure?";
}

export async function runAction(
  el: HTMLElement,
  hass: HomeAssistant,
  entityId: string | undefined,
  action: ActionConfig | undefined,
  confirmFn: (text: string) => boolean = (t) => window.confirm(t),
): Promise<void> {
  if (!action || action.action === "none") return;
  const text = confirmText(action.confirmation);
  if (text !== undefined && !confirmFn(text)) return;

  const target = action.entity ?? entityId;
  switch (action.action) {
    case "toggle":
      if (target) await hass.callService("homeassistant", "toggle", { entity_id: target });
      return;
    case "perform-action": {
      if (!action.perform_action) return;
      const [domain, service] = action.perform_action.split(".");
      await hass.callService(domain, service, action.data, action.target);
      return;
    }
    case "more-info":
      if (target) {
        el.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: target } }));
      }
      return;
    case "navigate":
      if (action.navigation_path) {
        history.pushState(null, "", action.navigation_path);
        window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
      }
      return;
  }
}
