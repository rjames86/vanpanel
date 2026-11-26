export type FlowDir = "forward" | "reverse" | "idle";
export type BatteryLabel = "Charging" | "Discharging" | "Idle";

export function flowDirection(watts: number | null, idleThreshold: number, invert = false): FlowDir {
  if (watts === null || Math.abs(watts) < idleThreshold) return "idle";
  const signed = invert ? -watts : watts;
  return signed > 0 ? "forward" : "reverse";
}

export function batteryLabel(watts: number | null, idleThreshold: number, invert = false): BatteryLabel {
  const dir = flowDirection(watts, idleThreshold, invert);
  return dir === "forward" ? "Charging" : dir === "reverse" ? "Discharging" : "Idle";
}
