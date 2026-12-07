/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StateCard } from "@/components/ui/demo-badge";
import { FilterBar, Pager, ResponsiveTable } from "@/components/features/admin/responsive-table";
import { fmtDate } from "@/components/features/civic/ui";
import { PAGE_SIZE, useAuditLogs } from "@/lib/admin";
import { useAuth } from "@/stores/auth-store";

export default function AdminAudit() {
  const role = useAuth((s) => s.user?.role);
  const [action, setAction] = useState(""); const [offset, setOffset] = useState(0);
  const list = useAuditLogs({ action: action || undefined, offset });
  if (role !== "admin") return <EmptyState title="Administrators only">The audit log is visible to administrators.</EmptyState>;
  return (
    <div className="space-y-5">
      <PageHeader title="Audit log" subtitle="A read-only record of administrative actions. Entries cannot be edited or deleted." />
      <FilterBar>
        <div><label htmlFor="af" className="sr-only">Action</label>
          <select id="af" className="field" value={action} onChange={(e) => { setAction(e.target.value); setOffset(0); }}>
            <option value="">All actions</option>{["user.", "request.", "listing.", "complaint.", "contact.", "admin."].map((a) => <option key={a} value={a}>{a}*</option>)}
          </select></div>
      </FilterBar>
      {list.isLoading && <Skeleton className="h-64" />}
      {list.isError && <StateCard tone="error" title="Couldn’t load the audit log">{list.error instanceof Error ? list.error.message : ""}</StateCard>}
      {list.data && list.data.length === 0 && <EmptyState title="No entries yet" />}
      {list.data && list.data.length > 0 && (
        <>
          <ResponsiveTable caption="Audit log" rows={list.data} rowKey={(a) => a.id} columns={[
            { header: "Action", cell: (a) => <span className="font-mono text-xs">{a.action}</span> },
            { header: "Actor", cell: (a) => <span className="break-all text-sm font-normal">{a.actor}</span> },
            { header: "Target", cell: (a) => <span className="text-sm font-normal">{a.target_type} #{a.target_id}</span> },
            { header: "Detail", cell: (a) => <code className="block max-w-xs whitespace-pre-wrap break-words text-xs font-normal text-ink-3">{JSON.stringify(a.detail)}</code> },
            { header: "When", cell: (a) => <span className="whitespace-nowrap text-sm font-normal">{fmtDate(a.created_at, true)}</span> },
          ]} />
          <Pager offset={offset} pageSize={PAGE_SIZE} count={list.data.length} onChange={setOffset} />
        </>
      )}
    </div>
  );
}
