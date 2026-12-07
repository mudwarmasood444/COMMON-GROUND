/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { MapPinned } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { DemoNotice, StateCard } from "@/components/ui/demo-badge";
import { ComplaintCard } from "@/components/features/civic/ui";
import { STATUS_COLOR, useCivicMeta, useComplaints, type ComplaintStatus } from "@/lib/civic";
import { DEFAULT_LOCATION } from "@/lib/location";
import { useIsDemo } from "@/stores/auth-store";

const CivicMap = dynamic(() => import("@/components/features/civic/civic-map"), { ssr: false, loading: () => <Skeleton className="h-full w-full" /> });

export default function CivicMapPage() {
  const demo = useIsDemo();
  const meta = useCivicMeta();
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [sel, setSel] = useState<number | null>(null);
  const q = useComplaints({ category: category || undefined, status: status || undefined, limit: 200 });
  const center: [number, number] = [meta.data?.service_area.lat ?? DEFAULT_LOCATION.lat, meta.data?.service_area.lng ?? DEFAULT_LOCATION.lng];
  const items = q.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader title="Issue map" subtitle="Complaints reported by residents. Positions are rounded to about 110 m for privacy." />
      {demo && <DemoNotice>The issue map is loaded from the server, so it needs a real account.</DemoNotice>}
      {!demo && (
        <>
          <div className="flex flex-wrap gap-3">
            <div><label htmlFor="fc" className="sr-only">Category</label><select id="fc" className="field" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{meta.data?.categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
            <div><label htmlFor="fs" className="sr-only">Status</label><select id="fs" className="field" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{meta.data?.statuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
          </div>
          <ul aria-label="Map legend" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
            {(meta.data?.statuses ?? []).map((s) => <li key={s.id} className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-3 rounded-full border border-white/70" style={{ background: STATUS_COLOR[s.id as ComplaintStatus] }} />{s.label}</li>)}
          </ul>
          {q.isError && <StateCard tone="error" title="Couldn’t load complaints">{q.error instanceof Error ? q.error.message : ""}</StateCard>}
          <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
            <div className="h-[55vh] overflow-hidden rounded-3xl lg:h-[70vh]" aria-label="Map of reported issues"><CivicMap items={items} center={center} selectedId={sel} onSelect={setSel} /></div>
            <div className="max-h-[70vh] space-y-3 overflow-y-auto overscroll-contain">
              {q.isLoading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}
              {q.data && items.length === 0 && <EmptyState icon={MapPinned} title="No complaints match">Try different filters.</EmptyState>}
              {items.map((c) => <ComplaintCard key={c.id} c={c} selected={c.id === sel} onHover={setSel} />)}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
