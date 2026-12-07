/** © 2026 Shaik Mudwar Masood — COMMONGROUND — static, accessible stand-in when WebGL is unavailable or fails. */
import { MapPin } from "lucide-react";
import { DemoBadge } from "@/components/ui/demo-badge";
import type { GlobeLocation } from "./globe-data";

export function GlobeFallback({ locations, reason }: { locations: GlobeLocation[]; reason: string }) {
  return (
    <div className="grid gap-5 md:grid-cols-2" role="group" aria-label="Locations (3D globe unavailable)">
      <div className="grid place-items-center">
        <svg viewBox="0 0 200 200" className="h-56 w-56" role="img" aria-label="Simple globe illustration. Nellore, India is highlighted.">
          <defs>
            <radialGradient id="gf-sea" cx="35%" cy="30%"><stop offset="0" stopColor="rgb(var(--c-primary-glow))" stopOpacity="0.55" /><stop offset="1" stopColor="rgb(var(--c-bg2))" /></radialGradient>
          </defs>
          <circle cx="100" cy="100" r="86" fill="url(#gf-sea)" stroke="rgb(var(--c-secondary))" strokeOpacity="0.5" />
          {[-50, -25, 0, 25, 50].map((y) => <ellipse key={y} cx="100" cy={100 + y} rx={Math.sqrt(86 * 86 - y * y)} ry="6" fill="none" stroke="rgb(var(--c-fg))" strokeOpacity="0.12" />)}
          <ellipse cx="100" cy="100" rx="40" ry="86" fill="none" stroke="rgb(var(--c-fg))" strokeOpacity="0.12" />
          <circle cx="132" cy="92" r="9" fill="rgb(var(--c-secondary))" fillOpacity="0.25" /><circle cx="132" cy="92" r="4" fill="rgb(var(--c-secondary))" />
        </svg>
      </div>
      <div>
        <p className="text-sm text-ink-3">{reason}</p>
        <ul className="mt-3 space-y-2">
          {locations.map((l) => (
            <li key={l.id} className="flex items-start gap-2 text-sm">
              <MapPin className={l.kind === "illustrative" ? "mt-0.5 h-4 w-4 text-ink-3" : "mt-0.5 h-4 w-4 text-secondary"} aria-hidden />
              <span><b>{l.label}</b>{l.kind === "illustrative" ? <> <DemoBadge>Illustrative</DemoBadge></> : l.kind === "home" ? " — home community" : " — your saved location"}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
