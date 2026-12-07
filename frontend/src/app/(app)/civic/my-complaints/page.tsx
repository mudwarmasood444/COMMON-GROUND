/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useState } from "react";
import Link from "next/link";
import { FileText, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { DemoNotice, StateCard } from "@/components/ui/demo-badge";
import { ComplaintCard, linkPrimary } from "@/components/features/civic/ui";
import { useCivicMeta, useMyComplaints } from "@/lib/civic";
import { useIsDemo } from "@/stores/auth-store";

export default function MyComplaints() {
  const demo = useIsDemo();
  const q = useMyComplaints();
  const meta = useCivicMeta();
  const [status, setStatus] = useState("all");
  const rows = (q.data ?? []).filter((c) => status === "all" || c.status === status);

  return (
    <div className="space-y-6">
      <PageHeader title="My complaints" subtitle="Everything you’ve reported, with the latest status recorded by CommonGround staff."
        actions={<Link href="/civic/report" className={linkPrimary}><FileText className="h-4 w-4" aria-hidden />New complaint</Link>} />
      {demo && <DemoNotice>Complaints are stored on the server, so they need a real account.</DemoNotice>}
      {!demo && (
        <>
          <div className="flex items-center gap-3">
            <label htmlFor="st" className="text-sm text-ink-3">Status</label>
            <select id="st" value={status} onChange={(e) => setStatus(e.target.value)} className="field max-w-[14rem]">
              <option value="all">All</option>
              {meta.data?.statuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          {q.isLoading && <div className="space-y-3" role="status" aria-label="Loading">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}</div>}
          {q.isError && <StateCard tone="error" title="Couldn’t load your complaints">{q.error instanceof Error ? q.error.message : ""}<div className="mt-4"><Button size="sm" onClick={() => void q.refetch()}>Try again</Button></div></StateCard>}
          {q.data && rows.length === 0 && (
            <EmptyState icon={ListChecks} title={q.data.length === 0 ? "You haven’t reported anything yet" : "No complaints with that status"}
              action={q.data.length === 0 ? <Link href="/civic/report" className={linkPrimary}>Report an issue</Link> : undefined}>
              {q.data.length === 0 ? "When you file a complaint it appears here with a reference number you can track." : "Try another status filter."}
            </EmptyState>
          )}
          <div className="space-y-3">{rows.map((c) => <ComplaintCard key={c.id} c={c} />)}</div>
        </>
      )}
    </div>
  );
}
