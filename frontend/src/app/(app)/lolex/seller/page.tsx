/** © 2026 Shaik Mudwar Masood — COMMONGROUND — LOLEX seller dashboard */
"use client";
import { useState } from "react";
import Link from "next/link";
import { Eye, Heart, MessageSquareText, Package, Pencil, Store, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StateCard } from "@/components/ui/demo-badge";
import {
  ENQUIRY_LABEL, STATUS_LABEL, priceLabel, useReplyEnquiry, useSellerEnquiries, useSellerListings, useSellerSummary, useSetEnquiryStatus,
  useSetListingStatus, type Enquiry, type SellerStatus,
} from "@/lib/lolex";
import { cn } from "@/lib/utils";
import { DemoGate, StatusPill, Thumb, dateShort, useNotify } from "../_components/shared";

const STATUSES: SellerStatus[] = ["active", "reserved", "sold", "hidden"];

function Stat({ icon: Icon, label, value }: { icon: typeof Eye; label: string; value: number | string }) {
  return (
    <div className="glass rounded-3xl p-4">
      <Icon className="h-5 w-5 text-secondary" aria-hidden />
      <p className="mt-2 text-2xl font-extrabold tabular-nums">{value}</p>
      <p className="text-sm text-ink-3">{label}</p>
    </div>
  );
}

function EnquiryRow({ e }: { e: Enquiry }) {
  const reply = useReplyEnquiry();
  const mark = useSetEnquiryStatus();
  const notify = useNotify();
  const [text, setText] = useState("");
  return (
    <li className="glass space-y-3 rounded-3xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`/lolex/listings/${e.listing_id}`} className="focus-ring rounded font-semibold hover:underline">{e.listing_title}</Link>
        <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-semibold", e.status === "new" ? "border-secondary text-secondary" : "border-fg/20")}>{ENQUIRY_LABEL[e.status]}</span>
      </div>
      <p className="text-xs text-ink-3">{e.buyer_name ?? "A member"} · {dateShort(e.created_at)}</p>
      <p className="whitespace-pre-line break-words text-sm text-ink-2">{e.message}</p>
      {e.seller_reply && <div className="rounded-2xl border border-secondary/30 bg-secondary/10 p-3 text-sm"><p className="mb-1 text-xs font-semibold text-secondary">Your reply</p><p className="whitespace-pre-line break-words">{e.seller_reply}</p></div>}
      {e.status !== "closed" && (
        <form className="space-y-2" onSubmit={(ev) => {
          ev.preventDefault();
          if (!text.trim()) return;
          reply.mutate({ id: e.id, reply: text.trim() }, { onSuccess: () => { setText(""); notify("Reply sent"); }, onError: (er: Error) => notify(er.message, "error") });
        }}>
          <label className="block text-sm"><span className="sr-only">Reply to {e.buyer_name ?? "buyer"}</span>
            <textarea value={text} onChange={(ev) => setText(ev.target.value)} rows={2} maxLength={1000} className="field resize-y" placeholder={e.seller_reply ? "Send another reply…" : "Write a reply…"} />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" loading={reply.isPending} disabled={!text.trim()}>Send reply</Button>
            {e.status === "new" && <Button type="button" size="sm" variant="ghost" onClick={() => mark.mutate({ id: e.id, status: "read" })}>Mark as read</Button>}
            <Button type="button" size="sm" variant="ghost" onClick={() => mark.mutate({ id: e.id, status: "closed" })}>Close</Button>
          </div>
        </form>
      )}
    </li>
  );
}

export default function SellerDashboard() {
  const summary = useSellerSummary();
  const listings = useSellerListings();
  const enquiries = useSellerEnquiries();
  const setStatus = useSetListingStatus();
  const notify = useNotify();
  const s = summary.data;

  return (
    <DemoGate>
      <div className="space-y-8">
        <PageHeader title="Seller dashboard" subtitle="Your listings, their status and the enquiries you’ve received."
          actions={<Link href="/lolex/sell" className="focus-ring inline-flex h-11 items-center gap-2 rounded-2xl bg-grad-brand px-5 text-sm font-semibold text-white shadow-glow"><Tag className="h-4 w-4" aria-hidden />New listing</Link>} />

        {summary.isError ? <StateCard tone="error" title="We couldn’t load your summary">{summary.error?.message}</StateCard> : (
          <section aria-label="Summary" className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat icon={Package} label="Active listings" value={s ? (s.by_status.active ?? 0) + (s.by_status.reserved ?? 0) : "…"} />
            <Stat icon={Eye} label="Total views" value={s?.views ?? "…"} />
            <Stat icon={MessageSquareText} label="New enquiries" value={s?.new_enquiries ?? "…"} />
            <Stat icon={Heart} label="Times saved" value={s?.saves ?? "…"} />
          </section>
        )}

        <section aria-labelledby="my-listings" className="space-y-4">
          <h2 id="my-listings" className="font-display text-xl font-bold">Your listings</h2>
          {listings.isLoading && <div className="skeleton h-32 rounded-3xl" aria-busy="true" />}
          {listings.isError && <StateCard tone="error" title="We couldn’t load your listings">{listings.error?.message}</StateCard>}
          {listings.isSuccess && (listings.data ?? []).length === 0 && (
            <EmptyState icon={Store} title="You haven’t posted anything yet" action={<Link href="/lolex/sell" className="focus-ring inline-flex h-11 items-center rounded-2xl bg-grad-brand px-5 text-sm font-semibold text-white">Post your first listing</Link>}>Listings you create appear here.</EmptyState>
          )}
          <ul className="space-y-3">
            {(listings.data ?? []).map((l) => (
              <li key={l.id} className="glass flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center">
                <Thumb listing={l} className="h-24 w-full rounded-2xl sm:w-32" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2"><StatusPill status={l.status} />{l.is_demo && <span className="text-xs text-warn-text">Demo</span>}</div>
                  <Link href={`/lolex/listings/${l.id}`} className="focus-ring block truncate rounded font-semibold hover:underline">{l.title}</Link>
                  <p className="text-sm text-ink-3">{priceLabel(l)} · {l.views} views · {l.enquiry_count ?? 0} enquiries</p>
                  {l.status === "removed" && l.moderation_reason && <p className="text-sm text-danger-text">Removed: {l.moderation_reason}</p>}
                </div>
                {l.status !== "removed" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="text-sm"><span className="sr-only">Status of {l.title}</span>
                      <select value={l.status} disabled={setStatus.isPending} className="field !h-11 !py-0"
                        onChange={(e) => setStatus.mutate({ id: l.id, status: e.target.value as SellerStatus }, { onSuccess: () => notify(`Marked as ${STATUS_LABEL[e.target.value as SellerStatus].toLowerCase()}`), onError: (er: Error) => notify(er.message, "error") })}>
                        {STATUSES.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
                      </select>
                    </label>
                    <Link href={`/lolex/sell?edit=${l.id}`} className="focus-ring glass inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-sm font-medium"><Pencil className="h-4 w-4" aria-hidden />Edit</Link>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="enq" className="space-y-4">
          <h2 id="enq" className="font-display text-xl font-bold">Enquiries</h2>
          {enquiries.isLoading && <div className="skeleton h-32 rounded-3xl" aria-busy="true" />}
          {enquiries.isError && <StateCard tone="error" title="We couldn’t load enquiries">{enquiries.error?.message}</StateCard>}
          {enquiries.isSuccess && (enquiries.data ?? []).length === 0 && <EmptyState icon={MessageSquareText} title="No enquiries yet">When a buyer writes to you, it shows up here and you’re notified.</EmptyState>}
          <ul className="space-y-4">{(enquiries.data ?? []).map((e) => <EnquiryRow key={e.id} e={e} />)}</ul>
        </section>
      </div>
    </DemoGate>
  );
}
