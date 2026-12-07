/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useId } from "react";
import { cn } from "@/lib/utils";

/** Original LOLA AI mascot (inline SVG — no external asset, scales crisply, themeable). */
export function Robot({ size = 64, talking = false, className }: { size?: number; talking?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={cn("shrink-0", className)} aria-hidden>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#aebcff" />
        </linearGradient>
        <linearGradient id={`${id}v`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#10163f" /><stop offset="1" stopColor="#070a24" />
        </linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22d3ee" /><stop offset="1" stopColor="#2f6bff" />
        </linearGradient>
        <filter id={`${id}g`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      {/* antenna */}
      <line x1="60" y1="26" x2="60" y2="12" stroke="#aebcff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="10" r="5" fill="#22d3ee" /><circle cx="60" cy="10" r="8" fill="#22d3ee" opacity="0.35" filter={`url(#${id}g)`} />
      {/* headset */}
      <path d="M20 62 C20 24 100 24 100 62" fill="none" stroke={`url(#${id}c)`} strokeWidth="5" strokeLinecap="round" />
      <rect x="9" y="50" width="14" height="28" rx="7" fill={`url(#${id}c)`} />
      <rect x="97" y="50" width="14" height="28" rx="7" fill={`url(#${id}c)`} />
      {/* head */}
      <rect x="22" y="28" width="76" height="64" rx="30" fill={`url(#${id}b)`} />
      <rect x="31" y="40" width="58" height="38" rx="19" fill={`url(#${id}v)`} />
      {/* eyes: happy arcs, glowing */}
      <g className="lola-blink" stroke="#22d3ee" strokeWidth="4.5" strokeLinecap="round" fill="none">
        <path d="M42 60 q7 -10 14 0" /><path d="M64 60 q7 -10 14 0" />
      </g>
      <g className="lola-blink" stroke="#22d3ee" strokeWidth="9" strokeLinecap="round" fill="none" opacity="0.28" filter={`url(#${id}g)`}>
        <path d="M42 60 q7 -10 14 0" /><path d="M64 60 q7 -10 14 0" />
      </g>
      {/* mouth */}
      <path d="M53 68 q7 6 14 0" className={talking ? "lola-talk" : undefined} stroke="#7dd3fc" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* cheeks */}
      <circle cx="37" cy="70" r="3" fill="#a855f7" opacity="0.35" /><circle cx="83" cy="70" r="3" fill="#a855f7" opacity="0.35" />
      {/* chin / body hint */}
      <path d="M44 92 q16 10 32 0" fill="none" stroke="#aebcff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}
