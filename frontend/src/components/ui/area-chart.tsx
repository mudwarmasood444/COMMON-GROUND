/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { motion, useReducedMotion } from "framer-motion";
import { useId } from "react";
import { areaGeometry, barPercents, safeSvgId } from "@/lib/chart-math";

const W = 400;

/**
 * Lightweight SVG area chart (no chart library). All geometry comes from lib/chart-math, which never emits NaN/Infinity;
 * empty or unusable data shows a message instead of an invalid <path>. Colours are theme tokens (CSS variables) by default.
 */
export function AreaChart({
  data, height = 140, color = "rgb(var(--c-secondary))", label, emptyMessage = "No data yet.",
}: { data: number[]; height?: number; color?: string; label: string; emptyMessage?: string }) {
  const id = safeSvgId(useId(), "area");
  const reduce = useReducedMotion();
  const g = areaGeometry(data, W, height);

  if (g.state === "empty") {
    return (
      <div role="img" aria-label={`${label}: no data`} style={{ height }} className="grid place-items-center rounded-2xl border border-dashed border-fg/15 text-sm text-ink-3">
        {emptyMessage}
      </div>
    );
  }
  const summary = `${label}. ${g.points.length} points, from ${g.min} to ${g.max}.`;
  const last = g.points[g.points.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="block w-full" style={{ height }} role="img" aria-label={summary} preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" style={{ stopColor: color }} stopOpacity="0.4" />
          <stop offset="100%" style={{ stopColor: color }} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((t) => (
        <line key={t} x1="0" x2={W} y1={height * t} y2={height * t} style={{ stroke: "rgb(var(--c-fg) / 0.08)" }} strokeWidth="1" vectorEffect="non-scaling-stroke" />
      ))}
      <motion.path d={g.area} fill={`url(#${id})`} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} />
      <motion.path d={g.line} fill="none" style={{ stroke: color }} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray="1"
        initial={reduce ? false : { strokeDashoffset: 1 }} animate={{ strokeDashoffset: 0 }} transition={{ duration: 1.1, ease: "easeInOut" }} />
      {last && <circle cx={last.x} cy={last.y} r="3.5" style={{ fill: color }} vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

export function BarChart({ data, labels, label }: { data: number[]; labels: string[]; label: string }) {
  const reduce = useReducedMotion();
  const pct = barPercents(data);
  if (pct.length === 0) {
    return <div role="img" aria-label={`${label}: no data`} className="grid h-36 place-items-center rounded-2xl border border-dashed border-fg/15 text-sm text-ink-3">No data yet.</div>;
  }
  return (
    <div role="img" aria-label={`${label}: ${data.join(", ")}`} className="flex h-36 items-end gap-2 sm:gap-3">
      {pct.map((p, i) => (
        <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
          <motion.div
            initial={reduce ? false : { height: 0 }} animate={{ height: `${Math.max(p, 3)}%` }}
            transition={{ duration: 0.6, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
            className="w-full rounded-lg bg-grad-brand opacity-90"
          />
          <span className="max-w-full truncate text-xs text-ink-3">{labels[i] ?? ""}</span>
        </div>
      ))}
    </div>
  );
}
