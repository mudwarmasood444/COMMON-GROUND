/** © 2026 Shaik Mudwar Masood — COMMONGROUND
 * Dashboard section: lazy-loaded 3D globe + keyboard-accessible location list + details.
 * Nothing heavy loads until the section is near the viewport, so it never blocks the dashboard.
 * Usage: <GlobeSection />  (no props)
 */
"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Globe2, MapPin } from "lucide-react";
import { DemoBadge } from "@/components/ui/demo-badge";
import { useAuth } from "@/stores/auth-store";
import { cn } from "@/lib/utils";
import { GlobeFallback } from "./globe-fallback";
import { buildLocations, webglAvailable } from "./globe-data";

const EarthGlobe = dynamic(() => import("./earth-globe").then((m) => m.EarthGlobe), {
  ssr: false,
  loading: () => <div className="mx-auto aspect-square w-full max-w-[560px] animate-pulse rounded-full bg-fg/5" aria-hidden />,
});

export function GlobeSection() {
  const user = useAuth((s) => s.user);
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>("nellore");
  const locations = useMemo(() => buildLocations(user), [user]);
  const active = locations.find((l) => l.id === selected) ?? null;

  // Start loading only when the section is about to scroll into view.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => { if (near && !webglAvailable()) setFailed("Your browser or device doesn’t support WebGL, so the 3D globe can’t be shown."); }, [near]);

  return (
    <section ref={ref} aria-labelledby="globe-title" className="glass overflow-hidden rounded-3xl p-5 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="globe-title" className="flex items-center gap-2 font-display text-xl font-bold"><Globe2 className="h-5 w-5 text-secondary" aria-hidden />Our community, on the globe</h2>
          <p className="text-sm text-ink-3">Drag to rotate, scroll or pinch to zoom, tap a marker for details. Nellore is highlighted.</p>
        </div>
        <DemoBadge>Illustrative connections</DemoBadge>
      </div>

      <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-h-[280px]">
          {failed ? (
            <GlobeFallback locations={locations} reason={failed} />
          ) : near ? (
            <EarthGlobe locations={locations} selectedId={selected} onSelect={setSelected} onUnavailable={setFailed} />
          ) : (
            <div className="mx-auto aspect-square w-full max-w-[560px] rounded-full bg-fg/5" aria-hidden />
          )}
        </div>

        <div className="space-y-4">
          <div role="status" aria-live="polite" className="rounded-2xl border border-fg/15 bg-fg/5 p-4 text-sm">
            {active ? (
              <>
                <p className="flex flex-wrap items-center gap-2 font-semibold"><MapPin className="h-4 w-4 text-secondary" aria-hidden />{active.label}{active.kind === "illustrative" && <DemoBadge>Illustrative</DemoBadge>}</p>
                <p className="mt-2 text-ink-2">{active.detail}</p>
                <p className="mt-2 text-xs text-ink-3">{active.lat.toFixed(2)}°, {active.lng.toFixed(2)}°</p>
              </>
            ) : <p className="text-ink-3">Select a location to see details.</p>}
          </div>
          <ul aria-label="Locations" className="max-h-56 space-y-1 overflow-y-auto pr-1">
            {locations.map((l) => (
              <li key={l.id}>
                <button type="button" aria-pressed={selected === l.id} onClick={() => setSelected(l.id)}
                  className={cn("focus-ring flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-sm transition", selected === l.id ? "bg-primary/15 text-ink-1" : "text-ink-2 hover:bg-fg/5")}>
                  <span>{l.label}</span>
                  <span className="text-xs text-ink-3">{l.kind === "home" ? "Home community" : l.kind === "you" ? "Your location" : "Illustrative"}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink-3">Only Nellore {user?.lat != null ? "and your saved location are" : "is"} real CommonGround places. Other cities and the arcs between them are an illustrative network, not member activity.</p>
        </div>
      </div>
    </section>
  );
}
