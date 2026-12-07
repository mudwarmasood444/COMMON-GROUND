/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { GlassCard } from "@/components/ui/glass-card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StateCard } from "@/components/ui/demo-badge";
import { useAdminOverview } from "@/lib/admin";
import { fmtDate } from "@/components/features/civic/ui";

const sum = (o?: Record<string, number>) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);

export default function AdminOverview() {
  const q = useAdminOverview();
  const o = q.data;
  const cards = o ? [
    { l: "Users", v: o.users.total, s: `${o.users.active} active · ${o.users.staff} staff` },
    { l: "Help requests", v: sum(o.requests), s: `${o.requests.open ?? 0} open · ${o.requests.removed ?? 0} removed` },
    { l: "Listings", v: sum(o.listings), s: `${o.listings.active ?? 0} active · ${o.listings.removed ?? 0} removed` },
    { l: "Civic complaints", v: sum(o.complaints), s: `${o.complaints.submitted ?? 0} awaiting review` },
    { l: "Verified contacts", v: o.contacts, s: "in the directory" },
  ] : [];
  return (
    <div className="space-y-6">
      <PageHeader title="Administration" subtitle={o ? `Signed in as ${o.role}. Data as of ${fmtDate(o.generated_at, true)}.` : "Platform overview"} />
      {q.isError && <StateCard tone="error" title="Couldn’t load the overview">{q.error instanceof Error ? q.error.message : ""}</StateCard>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {q.isLoading && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
        {cards.map((c) => (
          <GlassCard key={c.l} hover={false} className="p-5"><p className="text-3xl font-extrabold tabular-nums">{c.v}</p><p className="mt-1 font-medium">{c.l}</p><p className="text-xs text-ink-3">{c.s}</p></GlassCard>
        ))}
      </div>
    </div>
  );
}
