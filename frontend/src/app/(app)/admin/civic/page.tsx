/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { StateCard } from "@/components/ui/demo-badge";
import { FilterBar, Pager, ResponsiveTable } from "@/components/features/admin/responsive-table";
import { StatusBadge } from "@/components/features/civic/status-badge";
import { fmtDate } from "@/components/features/civic/ui";
import { useCivicMeta, type ComplaintStatus } from "@/lib/civic";
import { PAGE_SIZE, useAdminComplaints, useSetComplaintStatus, type AdminComplaint } from "@/lib/admin";

const NOTE_REQUIRED: ComplaintStatus[] = ["forwarded", "resolved", "rejected"];
const HINT: Partial<Record<ComplaintStatus, string>> = {
  forwarded: "Say who it was forwarded to, how (email, letter, portal) and when. Only choose this if it really happened.",
  resolved: "Describe how it was resolved.", rejected: "Explain why this can’t be actioned.",
};

export default function AdminCivic() {
  const { push } = useToast();
  const meta = useCivicMeta();
  const [q, setQ] = useState(""); const [status, setStatus] = useState(""); const [category, setCategory] = useState(""); const [offset, setOffset] = useState(0);
  const [target, setTarget] = useState<AdminComplaint | null>(null);
  const [next, setNext] = useState<ComplaintStatus>("under_review"); const [note, setNote] = useState("");
  const list = useAdminComplaints({ q: q.trim() || undefined, status: status || undefined, category: category || undefined, offset });
  const set = useSetComplaintStatus();
  const needNote = NOTE_REQUIRED.includes(next);
  const noteOk = !needNote || note.trim().length >= 10;
  const submit = () => target && set.mutate({ id: target.id, status: next, note: note.trim() }, {
    onSuccess: () => { push({ title: `${target.reference} updated`, tone: "success" }); setTarget(null); setNote(""); },
    onError: (e: Error) => push({ title: "Couldn’t update status", body: e.message, tone: "error" }),
  });
  const open = (c: AdminComplaint) => { setTarget(c); setNext(c.status === "submitted" ? "under_review" : c.status); setNote(""); };

  return (
    <div className="space-y-5">
      <PageHeader title="Civic complaints" subtitle="Status changes are public to the reporter, notify them, and are written to the audit log." />
      <FilterBar>
        <div><label htmlFor="aq" className="sr-only">Search</label><input id="aq" type="search" className="field" placeholder="Title or reference" value={q} onChange={(e) => { setQ(e.target.value); setOffset(0); }} /></div>
        <div><label htmlFor="as" className="sr-only">Status</label><select id="as" className="field" value={status} onChange={(e) => { setStatus(e.target.value); setOffset(0); }}><option value="">All statuses</option>{meta.data?.statuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
        <div><label htmlFor="ac" className="sr-only">Category</label><select id="ac" className="field" value={category} onChange={(e) => { setCategory(e.target.value); setOffset(0); }}><option value="">All categories</option>{meta.data?.categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
      </FilterBar>
      {list.isLoading && <Skeleton className="h-64" />}
      {list.isError && <StateCard tone="error" title="Couldn’t load complaints">{list.error instanceof Error ? list.error.message : ""}</StateCard>}
      {list.data && list.data.length === 0 && <EmptyState title="No complaints found" />}
      {list.data && list.data.length > 0 && (
        <>
          <ResponsiveTable caption="Civic complaints" rows={list.data} rowKey={(c) => c.id} columns={[
            { header: "Complaint", cell: (c) => <span><Link href={`/civic/complaints/${c.id}`} className="focus-ring rounded underline">{c.reference}</Link><span className="block text-sm font-normal">{c.title}</span><span className="block text-xs font-normal text-ink-3">{c.category_label}{c.ward && ` · ${c.ward}`}</span></span> },
            { header: "Reporter", cell: (c) => c.reporter_name },
            { header: "Status", cell: (c) => <StatusBadge status={c.status} label={c.status_label} /> },
            { header: "Filed", cell: (c) => fmtDate(c.created_at) },
            { header: "", cell: (c) => <Button size="sm" variant="outline" onClick={() => open(c)} aria-label={`Change status of ${c.reference}`}>Update</Button> },
          ]} />
          <Pager offset={offset} pageSize={PAGE_SIZE} count={list.data.length} onChange={setOffset} />
        </>
      )}
      <Modal open={!!target} onClose={() => setTarget(null)} title={`Update ${target?.reference ?? ""}`}
        footer={<><Button variant="ghost" onClick={() => setTarget(null)}>Cancel</Button><Button loading={set.isPending} disabled={!noteOk || next === target?.status} onClick={submit}>Save status</Button></>}>
        <div className="space-y-4">
          <p className="text-sm text-ink-2">{target?.title}</p>
          <div><label htmlFor="ns" className="mb-1 block text-sm text-ink-2">New status</label>
            <select id="ns" className="field" value={next} onChange={(e) => setNext(e.target.value as ComplaintStatus)}>{meta.data?.statuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
          <div><label htmlFor="nn" className="mb-1 block text-sm text-ink-2">Note to the reporter{needNote ? " (required, min 10 characters)" : " (optional)"}</label>
            <textarea id="nn" className="field min-h-24" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            {HINT[next] && <p className="mt-1 text-xs text-warn-text">{HINT[next]}</p>}
            {!noteOk && note.length > 0 && <p role="alert" className="mt-1 text-xs text-danger-text">Add a little more detail.</p>}</div>
        </div>
      </Modal>
    </div>
  );
}
