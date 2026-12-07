/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useId } from "react";
import { CheckCircle2, MapPin, ShieldCheck, Star } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { GlassCard } from "@/components/ui/glass-card";
import { fmtDistance } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { HelperMatch } from "@/types";

export function HelperCard({ h, index, onSelect, busy, disabled, actionLabel }: { h: HelperMatch; index: number; onSelect?: () => void; busy?: boolean; disabled?: boolean; actionLabel?: string }) {
  const C = 2 * Math.PI * 26;
  const gid = `mg-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const pct = Number.isFinite(h.matchPercent) ? Math.min(100, Math.max(0, h.matchPercent)) : 0;
  return (
    <GlassCard glow={index === 0 ? "cyan" : "none"} transition={{ delay: Math.min(index, 6) * 0.06 }}>
      <div className="flex items-start gap-4">
        <Avatar name={h.name} size={56} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">{h.name}</h3>
            {index === 0 && <Chip className="border-accent/40 bg-accent/15 text-accent">Best match</Chip>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-2">
            <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-current text-warn-text" aria-hidden />{h.rating}</span>
            <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-secondary" aria-hidden />Trust {h.trustScore}</span>
            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{fmtDistance(h.distanceKm)}</span>
          </div>
        </div>
        <div className="relative h-16 w-16 shrink-0" role="img" aria-label={`${pct} percent match`}>
          <svg viewBox="0 0 64 64" className="-rotate-90">
            <circle cx="32" cy="32" r="26" fill="none" style={{ stroke: "rgb(var(--c-fg) / 0.12)" }} strokeWidth="5" />
            <circle cx="32" cy="32" r="26" fill="none" stroke={`url(#${gid})`} strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} />
            <defs><linearGradient id={gid}><stop offset="0" style={{ stopColor: "rgb(var(--c-secondary))" }} /><stop offset="1" style={{ stopColor: "rgb(var(--c-accent))" }} /></linearGradient></defs>
          </svg>
          <span className="absolute inset-0 grid place-items-center text-sm font-bold">{pct}%</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">{h.skills.map((s) => <Chip key={s}>{s}</Chip>)}</div>
      <p className="mt-3 text-sm text-ink-3">{h.availability}</p>

      <ul className="mt-4 space-y-1.5" aria-label="Reasons for match">
        {h.reasons.map((r) => (
          <li key={r} className="flex items-center gap-2 text-sm text-ink-2"><CheckCircle2 className="h-4 w-4 text-accent" aria-hidden />{r}</li>
        ))}
      </ul>

      {onSelect && (
        <Button onClick={onSelect} loading={busy} disabled={disabled} className="mt-5 w-full">
          {actionLabel ?? `Request ${h.name.split(" ")[0]}’s help`}
        </Button>
      )}
    </GlassCard>
  );
}
