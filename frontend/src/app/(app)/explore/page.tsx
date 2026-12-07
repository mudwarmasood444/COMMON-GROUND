/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock, MapPin, Search } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { DemoBadge, DemoNotice, StateCard } from "@/components/ui/demo-badge";
import { nearbyRequests as demoRequests } from "@/lib/mock-data";
import { placeFor } from "@/lib/location";
import { useNearby } from "@/lib/queries";
import { useAuth, useIsDemo } from "@/stores/auth-store";
import type { ApiRequest } from "@/types";
import { cn, fmtDistance } from "@/lib/utils";

const MapView = dynamic(() => import("@/components/features/map-view"), {
  ssr: false,
  loading: () => <div className="skeleton h-full w-full" aria-label="Loading map" />,
});

const CATS = ["Tech Help", "Tutoring", "Gardening", "Repairs", "Digital Assistance", "Errands", "Elder Care", "Other"];
const bands = [{ l: "Any", v: 100 }, { l: "< 1 km", v: 1 }, { l: "< 3 km", v: 3 }, { l: "< 5 km", v: 5 }];

/** Demo profile only: adapt sample data to the API shape so the same UI renders. */
const demoAsApi: ApiRequest[] = demoRequests.map((r, i) => ({
  id: i + 1, author_id: 0, helper_id: null, author_name: r.author ?? null, title: r.title, description: r.description,
  category: r.category, required_skill: r.requiredSkill, estimated_hours: r.estimatedHours, latitude: r.lat, longitude: r.lng,
  radius_km: r.radiusKm, preferred_time: r.preferredTime, privacy: r.privacy, status: "open", created_at: "", distance_km: r.distanceKm ?? null,
}));

export default function Explore() {
  const user = useAuth((s) => s.user);
  const demo = useIsDemo();
  const place = placeFor(user);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [cat, setCat] = useState("All");
  const [radius, setRadius] = useState(10);
  const [band, setBand] = useState(100);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => { const t = setTimeout(() => setDebouncedQ(q.trim()), 300); return () => clearTimeout(t); }, [q]);

  const effectiveRadius = Math.min(radius, band);
  const query = useNearby({ lat: place.lat, lng: place.lng, radius: effectiveRadius, category: cat === "All" ? undefined : cat, q: debouncedQ || undefined });

  const list: ApiRequest[] = useMemo(() => {
    if (!demo) return query.data ?? [];
    return demoAsApi.filter((r) =>
      (cat === "All" || r.category === cat) && (r.distance_km ?? 0) <= effectiveRadius &&
      `${r.title} ${r.description}`.toLowerCase().includes(debouncedQ.toLowerCase()));
  }, [demo, query.data, cat, effectiveRadius, debouncedQ]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <PageHeader eyebrow="Explore" title="Requests near you" subtitle={<span className="flex items-center gap-1 text-sm"><MapPin className="h-4 w-4 shrink-0" aria-hidden /><span className="truncate">Around {place.label}{place.isDefault ? " (default — set yours in Profile)" : ""}</span></span>} />
        {demo && <DemoNotice>Sample requests shown. Sign in with a real account to see requests from your neighbours.</DemoNotice>}
        <div className="glass-flat flex items-center gap-2 rounded-2xl px-4 focus-within:border-secondary">
          <Search className="h-4 w-4 text-ink-3" aria-hidden />
          <input aria-label="Search requests" placeholder="Search requests…" value={q} onChange={(e) => setQ(e.target.value)} className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-3 md:text-sm" />
        </div>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible" role="group" aria-label="Category filter">
          {["All", ...CATS].map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Distance bands">
          {bands.map((b) => <Chip key={b.l} active={band === b.v} onClick={() => setBand(b.v)}>{b.l}</Chip>)}
        </div>
        <div>
          <label htmlFor="rad" className="mb-1 flex justify-between text-sm text-ink-2">Search radius <b className="text-ink-1">{radius} km</b></label>
          <input id="rad" type="range" min={1} max={50} value={radius} onChange={(e) => setRadius(+e.target.value)} className="w-full accent-secondary" />
        </div>

        {!demo && query.isLoading && <div className="space-y-3" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-28" />)}</div>}
        {!demo && query.isError && <StateCard tone="error" title="Couldn’t load nearby requests">{query.error instanceof Error ? query.error.message : "Please try again."} <button onClick={() => void query.refetch()} className="focus-ring underline">Retry</button></StateCard>}

        <ul className="space-y-3">
          {list.map((r) => (
            <li key={r.id} className="content-auto">
              <button onClick={() => setSelected(r.id)} aria-pressed={selected === r.id} className={cn("focus-ring glass-flat w-full rounded-2xl p-4 text-left transition hover:bg-fg/10", selected === r.id && "border-secondary shadow-glow-cyan")}>
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 break-words font-medium">{r.title}</p>
                  <span className="shrink-0 text-xs text-secondary">{fmtDistance(r.distance_km ?? 0)}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-ink-3">{r.description || "No description provided."}</p>
                <p className="mt-1 text-xs text-ink-3">{demo ? <DemoBadge /> : <>Requested by {r.author_name ?? "a neighbour"}</>}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-ink-2">
                  <Chip>{r.category}</Chip>
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden />{r.estimated_hours}h{r.preferred_time ? ` · ${r.preferred_time}` : ""}</span>
                </div>
                {selected === r.id && !demo && (
                  <p className="mt-3 rounded-xl bg-fg/5 p-2 text-xs text-ink-2">
                    Helpers are chosen by the requester. Make sure your profile skills and location are up to date in <Link href="/profile" className="underline">Profile</Link> so you appear in their matches.
                  </p>
                )}
              </button>
            </li>
          ))}
          {!list.length && !query.isLoading && !query.isError && (
            <EmptyState icon={Search} title="No requests match these filters">Try a wider radius or another category.</EmptyState>
          )}
        </ul>
      </div>

      <div className="h-[360px] min-w-0 overflow-hidden rounded-3xl border border-fg/10 shadow-float sm:h-[420px] lg:sticky lg:top-24 lg:h-[calc(100dvh-8rem)]">
        <MapView requests={list} radiusKm={effectiveRadius} center={[place.lat, place.lng]} onSelect={setSelected} />
      </div>
    </div>
  );
}
