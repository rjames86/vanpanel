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
