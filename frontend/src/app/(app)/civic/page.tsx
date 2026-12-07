/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, FileText, Info, ListChecks, MapPinned, PhoneCall, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { DemoNotice, StateCard } from "@/components/ui/demo-badge";
import { ComplaintCard, linkPrimary } from "@/components/features/civic/ui";
import { fetchComplaintByRef, useCivicMeta, useCivicSummary, useComplaints } from "@/lib/civic";
import { useIsDemo } from "@/stores/auth-store";

export default function CivicHome() {
  const demo = useIsDemo();
  const router = useRouter();
  const meta = useCivicMeta();
  const summary = useCivicSummary();
  const recent = useComplaints({ limit: 6 });
  const [ref, setRef] = useState("");
  const [refErr, setRefErr] = useState("");
  const [looking, setLooking] = useState(false);

  const track = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ref.trim()) return;
    setRefErr(""); setLooking(true);
    try { const c = await fetchComplaintByRef(ref); router.push(`/civic/complaints/${c.id}`); }
    catch (err) { setRefErr(err instanceof Error ? err.message : "Couldn’t look that up."); }
    finally { setLooking(false); }
  };

  const s = summary.data;
  const stats = [
    { l: "Reported in Nellore", v: s?.total }, { l: "Your complaints", v: s?.mine },
    { l: "In progress", v: s?.by_status.in_progress }, { l: "Resolved", v: s?.by_status.resolved },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Nellore Civic" title="Report it. Track it. Together."
        subtitle="Report potholes, street lights, garbage and other civic problems, follow their status, and support issues your neighbours have already raised."
        actions={<Link href="/civic/report" className={linkPrimary}><FileText className="h-4 w-4" aria-hidden />Report an issue</Link>}
      />
      {demo && <DemoNotice>Civic complaints are stored on the server, so reporting and tracking need a real account.</DemoNotice>}

      <div role="note" className="flex gap-3 rounded-2xl border border-fg/15 bg-fg/5 px-4 py-3 text-sm text-ink-2">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
        <p>{meta.data?.notice ?? "CommonGround is not connected to municipal systems. A complaint is marked “Forwarded” only when a staff member records that they forwarded it."}</p>
      </div>

      {!demo && (
        <>
          <section aria-label="Summary" className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {stats.map((x) => (
              <GlassCard key={x.l} hover={false} className="p-5">
                {summary.isLoading ? <Skeleton className="h-9 w-16" /> : <p className="text-3xl font-extrabold tabular-nums">{x.v ?? "–"}</p>}
                <p className="mt-1 text-sm text-ink-3">{x.l}</p>
              </GlassCard>
            ))}
          </section>
          {summary.isError && <StateCard tone="error" title="Couldn’t load civic summary">{summary.error instanceof Error ? summary.error.message : ""}</StateCard>}

          <section aria-labelledby="track-h" className="glass rounded-3xl p-6">
            <h2 id="track-h" className="text-lg font-bold">Track a complaint</h2>
            <p className="mt-1 text-sm text-ink-3">Enter a reference number such as NC-2026-000123.</p>
            <form onSubmit={track} className="mt-4 flex flex-col gap-3 sm:flex-row">
              <label className="sr-only" htmlFor="ref">Reference number</label>
              <input id="ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="NC-2026-000123" autoComplete="off" className="field sm:max-w-xs" />
              <Button type="submit" loading={looking} disabled={!ref.trim()}><Search className="h-4 w-4" aria-hidden />Track</Button>
            </form>
            {refErr && <p role="alert" className="mt-3 text-sm text-danger-text">{refErr}</p>}
          </section>

          <section aria-labelledby="cat-h">
            <h2 id="cat-h" className="mb-3 text-xl font-bold">What would you like to report?</h2>
            {meta.isLoading ? <Skeleton className="h-32" /> : (
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
                {meta.data?.categories.map((c) => (
                  <li key={c.id}>
                    <Link href={`/civic/report?category=${c.id}`} className="focus-ring glass flex min-h-20 flex-col justify-between rounded-2xl p-4 text-sm font-semibold hover:bg-fg/10">
                      {c.label}
                      <span className="mt-2 text-xs font-normal text-ink-3">{s?.by_category[c.id] ?? 0} reported</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="recent-h">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="recent-h" className="text-xl font-bold">Recently reported</h2>
              <Link href="/civic/map" className="focus-ring inline-flex items-center gap-1 rounded text-sm font-semibold text-secondary">Open issue map <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
            {recent.isLoading && <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}</div>}
            {recent.isError && <StateCard tone="error" title="Couldn’t load complaints">{recent.error instanceof Error ? recent.error.message : ""}</StateCard>}
            {recent.data && recent.data.length === 0 && (
              <EmptyState icon={Building2} title="No complaints yet" action={<Link href="/civic/report" className={linkPrimary}>Report the first issue</Link>}>
                Nothing has been reported yet. Complaints you and your neighbours file will appear here.
              </EmptyState>
            )}
            <div className="grid gap-3 md:grid-cols-2">{recent.data?.map((c) => <ComplaintCard key={c.id} c={c} />)}</div>
          </section>
        </>
      )}

      <nav aria-label="Civic sections" className="grid gap-3 sm:grid-cols-3">
        {[{ h: "/civic/my-complaints", l: "My complaints", i: ListChecks }, { h: "/civic/map", l: "Issue map", i: MapPinned }, { h: "/civic/contacts", l: "Municipal contacts", i: PhoneCall }].map(({ h, l, i: Icon }) => (
          <Link key={h} href={h} className="focus-ring glass flex min-h-14 items-center gap-3 rounded-2xl px-5 font-semibold hover:bg-fg/10"><Icon className="h-5 w-5 text-secondary" aria-hidden />{l}</Link>
        ))}
      </nav>
    </div>
  );
}
