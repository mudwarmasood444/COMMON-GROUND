/** © 2026 Shaik Mudwar Masood — COMMONGROUND
 * Pure geometry for the SVG charts. No imports, so it can be unit-tested with plain Node.
 * Guarantee: every number in the returned strings/arrays is finite. Bad input yields an `empty` state, never NaN.
 */

export interface AreaGeometry {
  /** "empty" → show an empty-state message instead of drawing. "flat" → all values equal (draw a centred line). */
  state: "empty" | "flat" | "ok";
  line: string;
  area: string;
  points: { x: number; y: number; v: number }[];
  min: number;
  max: number;
}

const EMPTY: AreaGeometry = { state: "empty", line: "", area: "", points: [], min: 0, max: 0 };

/** Keep only finite numbers (drops NaN, ±Infinity, null, strings). */
export const cleanSeries = (data: unknown): number[] =>
  Array.isArray(data) ? data.filter((v): v is number => typeof v === "number" && Number.isFinite(v)) : [];

const f = (n: number) => (Number.isFinite(n) ? Math.round(n * 10) / 10 : 0).toString();

/**
 * @param data   raw values (any junk tolerated)
 * @param width  viewBox width  (> 0)
 * @param height viewBox height (> 0)
 * @param pad    vertical padding inside the viewBox so strokes are not clipped
 * A single value is drawn as a short horizontal segment (needs 2+ x positions); negatives are supported (baseline = min(0, min)).
 */
export function areaGeometry(data: unknown, width: number, height: number, pad = 6): AreaGeometry {
  const w = Number.isFinite(width) && width > 0 ? width : 400;
  const h = Number.isFinite(height) && height > 0 ? height : 140;
  const vals = cleanSeries(data);
  if (vals.length === 0) return EMPTY;

  const series = vals.length === 1 ? [vals[0], vals[0]] : vals; // one point → a flat segment, never a divide by zero
  const lo = Math.min(...series), hi = Math.max(...series);
  const base = Math.min(0, lo);                 // area fills down to zero (or to the minimum when negative)
  const top = Math.max(0, hi);
  const span = top - base;
  const state: AreaGeometry["state"] = span === 0 ? "flat" : "ok";
  const usable = Math.max(1, h - pad * 2);

  const x = (i: number) => (series.length === 1 ? 0 : (i / (series.length - 1)) * w);
  const y = (v: number) => (span === 0 ? h / 2 : pad + (1 - (v - base) / span) * usable);

  const points = series.map((v, i) => ({ x: x(i), y: y(v), v }));
  const line = points.map((p, i) => `${i ? "L" : "M"}${f(p.x)},${f(p.y)}`).join(" ");
  const floor = y(base);
  const area = `${line} L${f(w)},${f(floor)} L0,${f(floor)} Z`;
  return { state, line, area, points, min: lo, max: hi };
}

/** Safe id for use inside url(#id): React's useId() contains colons, which break url() references in some browsers. */
export const safeSvgId = (raw: string, prefix = "g"): string => `${prefix}-${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;

/** Bar heights as 0..100 percentages; non-finite and negative values count as 0; all-zero data gives all zeros. */
export function barPercents(data: unknown): number[] {
  const v = Array.isArray(data) ? data.map((n) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? n : 0)) : [];
  const max = Math.max(0, ...v);
  return v.map((n) => (max === 0 ? 0 : Math.round((n / max) * 1000) / 10));
}
