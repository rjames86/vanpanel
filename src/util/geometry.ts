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
  let lo = Infinity;
  let hi = -Infinity;
  for (const pts of series) {
    for (const p of pts) {
      if (p.v < lo) lo = p.v;
      if (p.v > hi) hi = p.v;
    }
  }
  if (lo === Infinity) return { yMin: yMin ?? 0, yMax: yMax ?? 1 };
  return { yMin: yMin ?? Math.min(0, lo), yMax: yMax ?? niceCeil(hi) };
}

/**
 * Bucket time-sorted points over [t0, t1] and keep each bucket's min and max, in time order.
 * The latest input point is always kept last so the chart ends on the current value
 * (output is at most 2 x buckets + 1 points).
 */
export function decimate(points: Point[], t0: number, t1: number, buckets: number): Point[] {
  if (points.length <= buckets * 2) return points;
  const span = t1 - t0 || 1;
  const out: Point[] = [];
  let cur = -1;
  let min!: Point;
  let max!: Point;
  const flush = () => {
    if (cur < 0) return;
    if (min === max) out.push(min);
    else if (min.t <= max.t) out.push(min, max);
    else out.push(max, min);
  };
  for (const p of points) {
    const b = Math.min(buckets - 1, Math.max(0, Math.floor(((p.t - t0) / span) * buckets)));
    if (b !== cur) {
      flush();
      cur = b;
      min = max = p;
    } else {
      if (p.v < min.v) min = p;
      if (p.v > max.v) max = p;
    }
  }
  flush();
  const last = points[points.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out;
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
