/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { Clock, HeartHandshake, Sparkles } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { AreaChart } from "@/components/ui/area-chart";
import { PageHeader } from "@/components/ui/page-header";
import { monthlyGrowth, successStories } from "@/lib/mock-data";
import { DemoBadge, DemoNotice } from "@/components/ui/demo-badge";
import { useAuth, useIsDemo } from "@/stores/auth-store";

/** Counts up once when scrolled into view. Reduced motion: shows the final number immediately. */
function Counter({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const target = Number.isFinite(to) ? Math.max(0, Math.round(to)) : 0;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduce) { setN(target); return; }
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1200);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, reduce]);
  return <span ref={ref} className="tabular-nums">{(reduce ? target : n).toLocaleString()}</span>;
}

export default function Impact() {
  const user = useAuth((s) => s.user);
  const demo = useIsDemo();
  // Only figures the backend actually tracks. No invented "people helped" / "reach" figures.
  const metrics = [
    { l: "Hours contributed", v: Math.round(user?.hoursContributed ?? 0), icon: Clock, tone: "text-secondary" },
    { l: "Tasks completed", v: user?.completedTasks ?? 0, icon: HeartHandshake, tone: "text-accent" },
    { l: "Community impact score", v: user?.communityImpactScore ?? 0, icon: Sparkles, tone: "text-violet" },
  ];

  return (
    <div className="space-y-8">
      {demo && <DemoNotice />}
      {/* Static hero: no scroll-linked parallax or fade, so content never moves or disappears while scrolling. */}
      <section className="glass-flat relative overflow-hidden rounded-[2rem] px-6 py-12 text-center md:py-16">
        <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
        <p className="eyebrow relative">Your impact</p>
        <h1 className="relative mx-auto mt-4 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
          {metrics[0].v} hours given, <span className="text-gradient">{metrics[1].v} tasks completed.</span>
        </h1>
        <p className="relative mx-auto mt-4 max-w-xl text-ink-2">Every hour you give ripples outward — helped neighbours go on to help others.</p>
      </section>

      <section aria-label="Impact metrics" className="grid gap-4 sm:grid-cols-3">
        {metrics.map((m) => (
          <GlassCard key={m.l} hover={false} className="text-center">
            <m.icon className={`mx-auto h-6 w-6 ${m.tone}`} aria-hidden />
            <p className="mt-3 text-4xl font-extrabold md:text-5xl"><Counter to={m.v} /></p>
            <p className="mt-1 text-sm text-ink-3">{m.l}</p>
          </GlassCard>
        ))}
      </section>

      <GlassCard hover={false}>
        <h2 className="flex flex-wrap items-center gap-2 font-semibold">Monthly growth <DemoBadge>Illustrative sample</DemoBadge></h2>
        <div className="mt-4"><AreaChart data={monthlyGrowth} color="rgb(var(--c-accent))" label="Sample: hours contributed each month" /></div>
      </GlassCard>

      <section aria-labelledby="stories">
        <h2 id="stories" className="mb-4 flex flex-wrap items-center gap-3 text-2xl font-bold">Success stories <DemoBadge>Illustrative sample</DemoBadge></h2>
        <div className="grid gap-4 md:grid-cols-3">
          {successStories.map((s) => (
            <article key={s.id} className="glass-flat content-auto relative overflow-hidden rounded-3xl p-6">
              <p className="text-gradient text-3xl font-extrabold">{s.metric}</p>
              <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-ink-2">{s.body}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
