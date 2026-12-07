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
import { PAGE_SIZE, useAdminListings, useModerateListing, type AdminListing } from "@/lib/admin";

export default function AdminMarketplace() {
  const { push } = useToast();
  const [q, setQ] = useState(""); const [status, setStatus] = useState(""); const [offset, setOffset] = useState(0);
  const [target, setTarget] = useState<AdminListing | null>(null); const [reason, setReason] = useState("");
  const list = useAdminListings({ q: q.trim() || undefined, status: status || undefined, offset });
  const mod = useModerateListing();
  const run = (l: AdminListing, action: "remove" | "restore", why: string) => mod.mutate({ id: l.id, action, reason: why }, {
    onSuccess: () => { push({ title: action === "remove" ? "Listing removed" : "Listing restored (hidden until the seller republishes)", tone: "success" }); setTarget(null); setReason(""); },
    onError: (e: Error) => push({ title: "Action failed", body: e.message, tone: "error" }),
  });
  return (
    <div className="space-y-5">
      <PageHeader title="Marketplace moderation" subtitle="Removing a listing requires a reason, which the seller sees. Restored listings return as hidden." />
      <FilterBar>
        <div><label htmlFor="mq" className="sr-only">Search</label><input id="mq" type="search" className="field" placeholder="Search title" value={q} onChange={(e) => { setQ(e.target.value); setOffset(0); }} /></div>
        <div><label htmlFor="ms" className="sr-only">Status</label><select id="ms" className="field" value={status} onChange={(e) => { setStatus(e.target.value); setOffset(0); }}><option value="">All statuses</option>{["active", "reserved", "sold", "hidden", "removed"].map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
      </FilterBar>
      {list.isLoading && <Skeleton className="h-64" />}
      {list.isError && <StateCard tone="error" title="Couldn’t load listings">{list.error instanceof Error ? list.error.message : ""}</StateCard>}
      {list.data && list.data.length === 0 && <EmptyState title="No listings found" />}
      {list.data && list.data.length > 0 && (
        <>
          <ResponsiveTable caption="Marketplace listings" rows={list.data} rowKey={(l) => l.id} columns={[
            { header: "Listing", cell: (l) => <span>{l.title}{l.is_demo && <Badge tone="warn" className="ml-2">Demo</Badge>}<span className="block text-xs font-normal text-ink-3">{l.category} · ₹{l.price.toLocaleString("en-IN")}</span></span> },
            { header: "Seller", cell: (l) => l.seller_name },
            { header: "Status", cell: (l) => <span><Badge tone={l.status === "removed" ? "danger" : l.status === "active" ? "success" : "neutral"}>{l.status}</Badge>{l.moderation_reason && <span className="mt-1 block text-xs text-ink-3">{l.moderation_reason}</span>}</span> },
            { header: "", cell: (l) => l.status === "removed" ? <Button size="sm" variant="outline" loading={mod.isPending} onClick={() => run(l, "restore", "")}>Restore</Button> : <Button size="sm" variant="danger" onClick={() => setTarget(l)}>Remove</Button> },
          ]} />
          <Pager offset={offset} pageSize={PAGE_SIZE} count={list.data.length} onChange={setOffset} />
        </>
      )}
      <Modal open={!!target} onClose={() => setTarget(null)} title="Remove this listing?"
        footer={<><Button variant="ghost" onClick={() => setTarget(null)}>Cancel</Button><Button variant="danger" loading={mod.isPending} disabled={reason.trim().length < 3} onClick={() => target && run(target, "remove", reason.trim())}>Remove listing</Button></>}>
        <p className="mb-3 text-sm text-ink-2">“{target?.title}” will no longer be visible and the seller can’t re-activate it.</p>
        <label htmlFor="lr" className="mb-1 block text-sm text-ink-2">Reason (required)</label>
        <textarea id="lr" className="field min-h-24" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </div>
  );
}
