/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowUpRight, Coins, HeartHandshake, MapPin, Mic, ShieldCheck, Star, Zap } from "lucide-react";
import { useAssistant } from "@/stores/assistant-store";
import { GlassCard } from "@/components/ui/glass-card";
import { AreaChart, BarChart } from "@/components/ui/area-chart";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { RippleGraph } from "@/components/features/ripple-graph";
import { useAuth, useIsDemo } from "@/stores/auth-store";
import { helperMatches, nearbyRequests, weeklyContributions } from "@/lib/mock-data";
import { DemoBadge, DemoNotice } from "@/components/ui/demo-badge";
import { placeFor } from "@/lib/location";
import { useMyRequests, useNearby, useTransactions } from "@/lib/queries";
import { fmtDistance } from "@/lib/utils";

/** Lazy WebGL globe: loaded client-side only, below the fold, so it never blocks the dashboard's first paint. */
const GlobeSection = dynamic(() => import("@/components/features/globe/globe-section").then((m) => m.GlobeSection), {
  ssr: false,
  loading: () => <div className="skeleton h-[420px] rounded-3xl" role="status" aria-label="Loading globe" />,
});

export default function Dashboard() {
  const user = useAuth((s) => s.user);
  const openPanel = useAssistant((s) => s.open);
  const demo = useIsDemo();
  const place = placeFor(user);
  const mine = useMyRequests();
  const nearby = useNearby({ lat: place.lat, lng: place.lng, radius: 10 });
  const txs = useTransactions();
  const myList = mine.data ?? [];
  const active = myList.filter((r) => r.status !== "completed").length;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning," : hour < 17 ? "Good afternoon," : "Good evening,";
  const nearbyList = demo
    ? nearbyRequests.slice(0, 3).map((r) => ({ id: r.id, title: r.title, category: r.category, hours: r.estimatedHours, km: r.distanceKm ?? 0 }))
    : (nearby.data ?? []).slice(0, 3).map((r) => ({ id: String(r.id), title: r.title, category: r.category, hours: r.estimated_hours, km: r.distance_km ?? 0 }));
  // Activity is built only from real records: transactions and the user's own requests.
  const activity = demo
    ? [{ t: "Sample: Meera accepted your help with Python", time: "demo" }, { t: "Sample: You earned 30 credits", time: "demo" }]
    : [
        ...(txs.data ?? []).slice(0, 4).map((t) => ({ t: `${t.label} (${t.amount > 0 ? "+" : ""}${t.amount} credits)`, time: new Date(t.created_at + "Z").toLocaleDateString(), at: t.created_at })),
        ...myList.slice(0, 4).map((r) => ({ t: `Your request “${r.title}” is ${r.status.replace("_", " ")}`, time: new Date(r.created_at + "Z").toLocaleDateString(), at: r.created_at })),
      ].sort((a, b) => String((b as { at?: string }).at ?? "").localeCompare(String((a as { at?: string }).at ?? ""))).slice(0, 5);
  const history = !demo && txs.data ? [...txs.data].reverse().reduce<number[]>((acc, t) => [...acc, (acc.at(-1) ?? 0) + t.amount], []) : [];
  const stats = [
    { label: "Credit balance", value: user?.credits ?? 0, icon: Coins, color: "text-accent", glow: "emerald" as const },
    { label: "Community impact", value: user?.communityImpactScore ?? 0, icon: HeartHandshake, color: "text-secondary", glow: "cyan" as const },
    { label: "Reputation", value: `${user?.trustScore ?? 0}/100`, icon: ShieldCheck, color: "text-primary-glow", glow: "blue" as const },
    { label: demo ? "Rating" : "Active requests", value: demo ? user?.rating ?? 0 : active, icon: demo ? Star : Zap, color: "text-warn-text", glow: "none" as const },
  ];

  return (
    <div className="space-y-6">
      {demo && <DemoNotice>Demo profile: the numbers and lists below are sample data.</DemoNotice>}
      <PageHeader
        eyebrow={greeting.replace(",", "")}
        title={<>{user?.displayName ?? "Friend"} <span className="text-gradient">— welcome to {place.label.split(",")[0]}.</span></>}
        actions={
          <button
            type="button"
            onClick={() => openPanel("voice")}
            className="focus-ring group relative flex items-center gap-3 rounded-full bg-grad-brand py-2 pl-2 pr-5 text-sm font-semibold text-white shadow-glow transition hover:brightness-110"
          >
            <span className="relative grid h-10 w-10 place-items-center rounded-full bg-white/15">
              <span aria-hidden className="lola-ring absolute inset-0 rounded-full border border-white/40" />
              <Mic className="h-5 w-5" aria-hidden />
            </span>
            Talk to LOLA <span className="hidden font-normal text-white/80 sm:inline">· తెలుగులో మాట్లాడండి</span>
          </button>
        }
      />

      <section aria-label="Key metrics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, color, glow }, i) => (
          <GlassCard key={label} glow={glow} transition={{ delay: i * 0.05 }} className="p-4 sm:p-5">
            <Icon className={`h-5 w-5 ${color}`} aria-hidden />
            <p className="mt-4 text-3xl font-bold tabular-nums">{value}</p>
            <p className="text-xs text-ink-3">{label}</p>
          </GlassCard>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard className="lg:col-span-2" hover={false}>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold">{demo ? "Weekly contributions" : "My requests"} {demo && <DemoBadge />}</h2>
            {!demo && <Link href="/create" className="focus-ring rounded text-sm text-secondary">New request →</Link>}
          </div>
          {demo ? (
            <div className="mt-6"><BarChart data={weeklyContributions} labels={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]} label="Sample hours contributed per day" /></div>
          ) : mine.isLoading ? <div className="skeleton mt-4 h-32" aria-busy="true" /> : mine.isError ? (
            <p role="alert" className="mt-4 text-sm text-danger-text">Couldn’t load your requests. {mine.error instanceof Error ? mine.error.message : ""}</p>
          ) : myList.length === 0 ? (
            <p className="mt-4 text-sm text-ink-3">You haven’t posted or accepted any requests yet. <Link href="/create" className="underline">Create your first request</Link>.</p>
          ) : (
            <ul className="mt-4 divide-y divide-fg/10">
              {myList.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <Link href={r.status === "open" ? `/matches?request=${r.id}` : `/tasks/${r.id}`} className="focus-ring flex items-center justify-between gap-3 rounded-xl py-3 transition hover:bg-fg/5">
                    <div className="min-w-0"><p className="truncate text-sm font-medium">{r.title}</p><p className="text-xs text-ink-3">{r.category} · {r.author_id === Number(user?.id) ? "you asked" : "you’re helping"}</p></div>
                    <Chip>{r.status.replace("_", " ")}</Chip>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>

        <GlassCard hover={false} className="flex flex-col">
          <h2 className="font-semibold">Activity</h2>
          <ul className="mt-4 space-y-4">
            {activity.length === 0 && <li className="text-sm text-ink-3">No activity yet.</li>}
            {activity.map((a) => (
              <li key={a.t + a.time} className="flex gap-3 text-sm">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-secondary shadow-glow-cyan" />
                <div><p className="text-ink-2">{a.t}</p><p className="text-xs text-ink-3">{a.time}</p></div>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard hover={false}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Nearby requests</h2>
            <Link href="/explore" className="focus-ring flex items-center gap-1 rounded text-sm text-secondary">Explore <ArrowUpRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          <ul className="mt-4 divide-y divide-fg/10">
            {nearbyList.length === 0 && <li className="py-3 text-sm text-ink-3">{demo || !nearby.isLoading ? "No open requests near you right now." : "Loading…"}</li>}
            {nearbyList.map((r) => (
              <li key={r.id}>
                <Link href="/explore" className="focus-ring flex items-center justify-between gap-3 rounded-xl py-3 transition hover:bg-fg/5">
                  <div><p className="text-sm font-medium">{r.title}</p><p className="text-xs text-ink-3">{r.category} · ~{r.hours}h</p></div>
                  <span className="flex items-center gap-1 text-xs text-ink-2"><MapPin className="h-3.5 w-3.5" aria-hidden />{fmtDistance(r.km)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard hover={false}>
          <h2 className="flex items-center gap-2 font-semibold">Suggested helpers {demo && <DemoBadge />}</h2>
          {demo ? (
            <ul className="mt-4 space-y-3">
              {helperMatches.map((h) => (
                <li key={h.id} className="flex items-center gap-3">
                  <Avatar name={h.name} size={40} />
                  <div className="flex-1"><p className="text-sm font-medium">{h.name}</p><p className="text-xs text-ink-3">{h.skills.slice(0, 2).join(" · ")}</p></div>
                  <span className="flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent"><Zap className="h-3 w-3" aria-hidden />{h.matchPercent}%</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-sm text-ink-3">Helpers are ranked per request. Open one of your requests to see real matches on the <Link href="/matches" className="underline">Matches</Link> page.</p>}
        </GlassCard>
      </div>

      <GlassCard hover={false}>
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold">Ripple effect <DemoBadge>Illustrative sample</DemoBadge></h2>
          <Link href="/ripple" className="focus-ring rounded text-sm text-secondary">Open full view →</Link>
        </div>
        <div className="mt-4 h-64"><RippleGraph compact /></div>
      </GlassCard>

      <GlobeSection />

      {(demo || history.length >= 2) && (
        <GlassCard hover={false}>
          <h2 className="flex items-center gap-2 font-semibold">Credits trend {demo && <DemoBadge />}</h2>
          <div className="mt-4"><AreaChart data={demo ? [40, 52, 61, 75, 90, 120, 158, 190, 220, 248] : history.map((v) => Math.max(v, 0))} label={demo ? "Sample credit balance trend" : "Credit balance built from your transactions"} /></div>
        </GlassCard>
      )}
    </div>
  );
}
