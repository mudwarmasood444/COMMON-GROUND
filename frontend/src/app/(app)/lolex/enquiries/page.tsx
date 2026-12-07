/** © 2026 Shaik Mudwar Masood — COMMONGROUND — buyer's enquiries and seller replies */
"use client";
import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StateCard } from "@/components/ui/demo-badge";
import { ENQUIRY_LABEL, useMyEnquiries } from "@/lib/lolex";
import { DemoGate, dateShort } from "../_components/shared";

export default function MyEnquiriesPage() {
  const q = useMyEnquiries();
  return (
    <DemoGate>
      <div className="space-y-6">
        <PageHeader title="My enquiries" subtitle="Messages you sent to sellers and their replies." />
        {q.isLoading && <div className="skeleton h-40 rounded-3xl" aria-busy="true" />}
        {q.isError && <StateCard tone="error" title="We couldn’t load your enquiries">{q.error?.message}<div className="mt-4"><Button size="sm" onClick={() => void q.refetch()}>Try again</Button></div></StateCard>}
        {q.isSuccess && (q.data ?? []).length === 0 && (
          <EmptyState icon={MessageSquareText} title="No enquiries yet" action={<Link href="/lolex" className="focus-ring inline-flex h-11 items-center rounded-2xl bg-grad-brand px-5 text-sm font-semibold text-white">Browse listings</Link>}>
            Open a listing and choose “Ask the seller”.
          </EmptyState>
        )}
        <ul className="space-y-4">
          {(q.data ?? []).map((e) => (
            <li key={e.id} className="glass space-y-3 rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/lolex/listings/${e.listing_id}`} className="focus-ring rounded font-semibold hover:underline">{e.listing_title}</Link>
                <span className="rounded-full border border-fg/20 px-2.5 py-0.5 text-xs font-semibold">{ENQUIRY_LABEL[e.status]}</span>
              </div>
              <p className="text-xs text-ink-3">You wrote on {dateShort(e.created_at)}</p>
              <p className="whitespace-pre-line break-words text-sm text-ink-2">{e.message}</p>
              {e.seller_reply ? (
                <div className="rounded-2xl border border-secondary/30 bg-secondary/10 p-3 text-sm">
                  <p className="mb-1 text-xs font-semibold text-secondary">Seller replied{e.replied_at ? ` on ${dateShort(e.replied_at)}` : ""}</p>
                  <p className="whitespace-pre-line break-words">{e.seller_reply}</p>
                </div>
              ) : <p className="text-sm text-ink-3">No reply yet.</p>}
            </li>
          ))}
        </ul>
      </div>
    </DemoGate>
  );
}
