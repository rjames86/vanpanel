export interface Severity {
  green?: number;
  yellow?: number;
  red?: number;
}

export type SeverityColor = "green" | "amber" | "red";

/** HA gauge semantics: each number is the lower bound where that color starts. */
export function severityColor(value: number, severity?: Severity): SeverityColor {
  if (!severity) return "green";
  const bands: [SeverityColor, number | undefined][] = [
    ["green", severity.green],
    ["amber", severity.yellow],
    ["red", severity.red],
  ];
  let best: SeverityColor = "green";
  let bound = -Infinity;
  for (const [color, start] of bands) {
    if (typeof start === "number" && start <= value && start >= bound) {
      best = color;
      bound = start;
    }
  }
  return best;
}
