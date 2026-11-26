import type { Point } from "../ha/history";

/** Stroke dash/gap lengths for a ring arc filled to `value` within [min, max]. */
export function ringDash(
  value: number,
  min: number,
  max: number,
  circumference: number,
): { dash: number; gap: number } {
  const span = max - min;
  const raw = span === 0 ? 0 : (value - min) / span;
  const fraction = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
  const dash = fraction * circumference;
  return { dash, gap: circumference - dash };
}

/** Smallest 1/2/5 x 10^n that is >= x (1 when x <= 0). */
export function niceCeil(x: number): number {
  if (!(x > 0) || !Number.isFinite(x)) return 1;
  const mag = 10 ** Math.floor(Math.log10(x));
  const n = x / mag;
  const step = [1, 2, 5, 10].find((s) => s >= n - 1e-9) ?? 10;
  return Number((step * mag).toPrecision(12));
}

export function autoRange(series: Point[][], yMin?: number, yMax?: number): { yMin: number; yMax: number } {
  const values = series.flat().map((p) => p.v);
  if (values.length === 0) return { yMin: yMin ?? 0, yMax: yMax ?? 1 };
  return {
    yMin: yMin ?? Math.min(0, ...values),
    yMax: yMax ?? niceCeil(Math.max(...values)),
  };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function buildPaths(
  points: Point[],
  box: { w: number; h: number },
  range: { t0: number; t1: number; yMin: number; yMax: number },
  mode: "area" | "step",
): { line: string; area: string } {
  if (points.length === 0) return { line: "", area: "" };
  const { w, h } = box;
  const tSpan = range.t1 - range.t0 || 1;
  const vSpan = range.yMax - range.yMin || 1;
  const xy = points.map((p) => ({
    x: r2(((p.t - range.t0) / tSpan) * w),
    y: r2(Math.min(h, Math.max(0, h - ((p.v - range.yMin) / vSpan) * h))),
  }));
  let line = `M${xy[0].x},${xy[0].y}`;
  for (const p of xy.slice(1)) line += mode === "step" ? `H${p.x}V${p.y}` : `L${p.x},${p.y}`;
  const first = xy[0];
  const last = xy[xy.length - 1];
  return { line, area: `${line}L${last.x},${h}L${first.x},${h}Z` };
}
