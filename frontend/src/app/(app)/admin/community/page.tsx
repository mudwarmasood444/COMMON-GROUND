/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { StateCard } from "@/components/ui/demo-badge";
import { FilterBar, Pager, ResponsiveTable } from "@/components/features/admin/responsive-table";
import { fmtDate } from "@/components/features/civic/ui";
import { PAGE_SIZE, useAdminRequests, useModerateRequest, type AdminRequest } from "@/lib/admin";

export default function AdminCommunity() {
  const { push } = useToast();
  const [q, setQ] = useState(""); const [status, setStatus] = useState(""); const [offset, setOffset] = useState(0);
  const [target, setTarget] = useState<AdminRequest | null>(null); const [reason, setReason] = useState("");
  const list = useAdminRequests({ q: q.trim() || undefined, status: status || undefined, offset });
  const mod = useModerateRequest();
  const run = (r: AdminRequest, action: "remove" | "restore", why: string) => mod.mutate({ id: r.id, action, reason: why }, {
    onSuccess: () => { push({ title: action === "remove" ? "Request removed" : "Request restored", tone: "success" }); setTarget(null); setReason(""); },
    onError: (e: Error) => push({ title: "Action failed", body: e.message, tone: "error" }),
  });
  return (
    <div className="space-y-5">
      <PageHeader title="Community moderation" subtitle="Only open requests can be removed; accepted or completed work stays part of members’ records." />
      <FilterBar>
        <div><label htmlFor="cq" className="sr-only">Search</label><input id="cq" type="search" className="field" placeholder="Search title or description" value={q} onChange={(e) => { setQ(e.target.value); setOffset(0); }} /></div>
        <div><label htmlFor="cs" className="sr-only">Status</label><select id="cs" className="field" value={status} onChange={(e) => { setStatus(e.target.value); setOffset(0); }}><option value="">All statuses</option>{["open", "accepted", "in_progress", "completed", "removed"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select></div>
      </FilterBar>
      {list.isLoading && <Skeleton className="h-64" />}
      {list.isError && <StateCard tone="error" title="Couldn’t load requests">{list.error instanceof Error ? list.error.message : ""}</StateCard>}
      {list.data && list.data.length === 0 && <EmptyState title="No requests found" />}
      {list.data && list.data.length > 0 && (
        <>
          <ResponsiveTable caption="Help requests" rows={list.data} rowKey={(r) => r.id} columns={[
            { header: "Request", cell: (r) => <span>{r.title}<span className="block text-xs font-normal text-ink-3">{r.category} · {r.privacy}</span></span> },
            { header: "Author", cell: (r) => r.author_name },
            { header: "Status", cell: (r) => <Badge tone={r.status === "removed" ? "danger" : r.status === "open" ? "info" : "neutral"}>{r.status.replace("_", " ")}</Badge> },
            { header: "Posted", cell: (r) => fmtDate(r.created_at) },
            { header: "", cell: (r) => r.status === "open" ? <Button size="sm" variant="danger" onClick={() => setTarget(r)}>Remove</Button> : r.status === "removed" ? <Button size="sm" variant="outline" loading={mod.isPending} onClick={() => run(r, "restore", "")}>Restore</Button> : null },
          ]} />
          <Pager offset={offset} pageSize={PAGE_SIZE} count={list.data.length} onChange={setOffset} />
        </>
      )}
      <Modal open={!!target} onClose={() => setTarget(null)} title="Remove this request?"
        footer={<><Button variant="ghost" onClick={() => setTarget(null)}>Cancel</Button><Button variant="danger" loading={mod.isPending} onClick={() => target && run(target, "remove", reason)}>Remove request</Button></>}>
        <p className="mb-3 text-sm text-ink-2">“{target?.title}” will disappear from Explore. The author is notified with your reason.</p>
        <label htmlFor="rr" className="mb-1 block text-sm text-ink-2">Reason (shown to the author)</label>
        <textarea id="rr" className="field min-h-24" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </div>
  );
}
