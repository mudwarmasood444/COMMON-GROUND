/** © 2026 Shaik Mudwar Masood — COMMONGROUND — LOLEX listing details */
"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Eye, MapPin, Pencil, Send, Trash2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoBadge, StateCard } from "@/components/ui/demo-badge";
import { Modal } from "@/components/ui/modal";
import { assetUrl } from "@/lib/api";
import {
  CONDITION_LABEL, STATUS_LABEL, priceLabel, titleCase, useDeleteListing, useListing, useSendEnquiry, useSetListingStatus,
  type SellerStatus,
} from "@/lib/lolex";
import { cn } from "@/lib/utils";
import { DemoGate, SafetyNotice, StatusPill, WishlistButton, dateShort, useNotify } from "../../_components/shared";

const SELLER_STATUSES: SellerStatus[] = ["active", "reserved", "sold", "hidden"];

function Detail({ id }: { id: number }) {
  const router = useRouter();
  const notify = useNotify();
  const q = useListing(id);
  const send = useSendEnquiry(id);
  const setStatus = useSetListingStatus();
  const del = useDeleteListing();
  const [img, setImg] = useState(0);
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);
  const [confirm, setConfirm] = useState(false);

  if (q.isLoading) return <div className="grid gap-6 lg:grid-cols-5" aria-busy="true"><div className="skeleton h-96 rounded-3xl lg:col-span-3" /><div className="skeleton h-96 rounded-3xl lg:col-span-2" /></div>;
  if (q.isError || !q.data) {
    const notFound = (q.error as { status?: number } | null)?.status === 404;
    return (
      <StateCard tone="error" title={notFound ? "This listing isn’t available" : "We couldn’t load this listing"}>
        {notFound ? "It may have been sold, hidden by the seller or removed." : q.error?.message}
        <div className="mt-4"><Link href="/lolex" className="focus-ring font-semibold text-secondary underline">Back to marketplace</Link></div>
      </StateCard>
    );
  }
  const l = q.data;
  const photos = l.images;
  const current = photos[Math.min(img, Math.max(photos.length - 1, 0))];
  const canEnquire = !l.is_owner && (l.status === "active" || l.status === "reserved");
  const facts: [string, string][] = [
    ["Category", `${titleCase(l.category)} · ${titleCase(l.sub_type)}`],
    ["Offer", l.offer_type === "rent" ? "For rent" : "For sale"],
    ...(l.condition !== "n/a" ? ([["Condition", CONDITION_LABEL[l.condition]]] as [string, string][]) : []),
    ...(l.brand ? ([["Brand", l.brand]] as [string, string][]) : []),
    ...(l.year ? ([["Year", String(l.year)]] as [string, string][]) : []),
    ...(l.bedrooms !== null ? ([["Bedrooms", String(l.bedrooms)]] as [string, string][]) : []),
    ...Object.entries(l.attributes ?? {}).map(([k, v]) => [titleCase(k), typeof v === "boolean" ? (v ? "Yes" : "No") : String(v)] as [string, string]),
    ["Posted", dateShort(l.created_at)],
  ];

  const onEnquire = (e: React.FormEvent) => {
    e.preventDefault();
    if (msg.trim().length < 5) return;
    send.mutate(msg.trim(), {
      onSuccess: () => { setSent(true); setMsg(""); notify("Enquiry sent. The seller has been notified."); },
    });
  };

  return (
    <div className="space-y-6">
      <Link href="/lolex" className="focus-ring inline-flex items-center gap-2 rounded text-sm text-ink-2 hover:text-ink-1"><ArrowLeft className="h-4 w-4" aria-hidden />All listings</Link>

      {l.status === "removed" && (
        <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger-text">
          A moderator removed this listing{l.moderation_reason ? `: ${l.moderation_reason}` : "."} It is not visible to others and can’t be edited.
        </div>
      )}
      {l.is_owner && l.status === "hidden" && <div role="status" className="rounded-2xl border border-fg/20 bg-fg/5 p-4 text-sm text-ink-2">This listing is hidden. Only you can see it. Set it to Active to publish it again.</div>}

      <div className="grid gap-6 lg:grid-cols-5">
        <section aria-label="Photos" className="space-y-3 lg:col-span-3">
          <div className="glass relative overflow-hidden rounded-3xl">
            {current ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assetUrl(current.url)} alt={`${l.title} — photo ${Math.min(img, photos.length - 1) + 1} of ${photos.length}`} width={960} height={720} decoding="async" className="aspect-[4/3] w-full object-contain bg-bg2" />
            ) : (
              <div className="grid aspect-[4/3] place-items-center text-ink-3" role="img" aria-label="No photos">No photos added</div>
            )}
            <WishlistButton listing={l} className="absolute right-3 top-3" />
          </div>
          {photos.length > 1 && (
            <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Photo thumbnails">
              {photos.map((p, i) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setImg(i)} aria-label={`Show photo ${i + 1}`} aria-current={i === img} className={cn("focus-ring h-16 w-20 overflow-hidden rounded-xl border-2", i === img ? "border-secondary" : "border-transparent opacity-80 hover:opacity-100")}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={assetUrl(p.url)} alt="" width={80} height={64} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="glass rounded-3xl p-5">
            <h2 className="font-display text-lg font-bold">Description</h2>
            <p className="mt-2 whitespace-pre-line break-words text-ink-2">{l.description || "The seller didn’t add a description."}</p>
          </div>
        </section>

        <aside className="space-y-5 lg:col-span-2">
          <div className="glass space-y-3 rounded-3xl p-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={l.status} />
              {l.is_demo && <DemoBadge>Demo listing</DemoBadge>}
            </div>
            <h1 className="font-display text-2xl font-extrabold leading-tight">{l.title}</h1>
            <p className="text-3xl font-extrabold tabular-nums text-gradient">{priceLabel(l)}</p>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-3">
              {l.location_text && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden />{l.location_text}</span>}
              <span className="inline-flex items-center gap-1"><User className="h-4 w-4" aria-hidden />{l.seller_name}</span>
              <span className="inline-flex items-center gap-1"><Eye className="h-4 w-4" aria-hidden />{l.views} view{l.views === 1 ? "" : "s"}</span>
            </p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-fg/10 pt-3 text-sm">
              {facts.map(([k, v]) => <div key={k}><dt className="text-ink-3">{k}</dt><dd className="font-medium">{v}</dd></div>)}
            </dl>
          </div>

          {l.is_owner ? (
            <div className="glass space-y-4 rounded-3xl p-5">
              <h2 className="font-display text-lg font-bold">Manage your listing</h2>
              <p className="text-sm text-ink-3">{l.enquiry_count ?? 0} enquir{l.enquiry_count === 1 ? "y" : "ies"} · <Link href="/lolex/seller" className="focus-ring rounded font-semibold text-secondary underline">open seller dashboard</Link></p>
              {l.status !== "removed" && (
                <>
                  <fieldset>
                    <legend className="mb-2 text-sm text-ink-3">Status</legend>
                    <div className="flex flex-wrap gap-2">
                      {SELLER_STATUSES.map((s) => (
                        <button key={s} type="button" aria-pressed={l.status === s} disabled={setStatus.isPending}
                          onClick={() => setStatus.mutate({ id: l.id, status: s }, { onSuccess: () => notify(`Marked as ${STATUS_LABEL[s].toLowerCase()}`), onError: (e: Error) => notify(e.message, "error") })}
                          className={cn("focus-ring min-h-11 rounded-full border px-4 text-sm font-medium transition", l.status === s ? "border-secondary bg-secondary/15 text-ink-1" : "border-fg/20 text-ink-2 hover:bg-fg/10")}>
                          {STATUS_LABEL[s]}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/lolex/sell?edit=${l.id}`} className="focus-ring glass inline-flex h-11 items-center gap-2 rounded-2xl px-5 text-sm font-semibold"><Pencil className="h-4 w-4" aria-hidden />Edit</Link>
                    <Button variant="danger" size="sm" onClick={() => setConfirm(true)}><Trash2 className="h-4 w-4" aria-hidden />Delete</Button>
                  </div>
                </>
              )}
              {l.status === "removed" && <Button variant="danger" size="sm" onClick={() => setConfirm(true)}><Trash2 className="h-4 w-4" aria-hidden />Delete</Button>}
            </div>
          ) : canEnquire ? (
            <form onSubmit={onEnquire} className="glass space-y-3 rounded-3xl p-5" aria-label="Contact the seller">
              <h2 className="font-display text-lg font-bold">Ask the seller</h2>
              <label className="block text-sm"><span className="sr-only">Your message</span>
                <textarea value={msg} onChange={(e) => { setMsg(e.target.value); setSent(false); }} rows={4} minLength={5} maxLength={1000} required className="field resize-y" placeholder="Is this still available? When can I see it?" />
              </label>
              <p className="text-xs text-ink-3">{msg.length}/1000 · The seller replies here in CommonGround; your email and phone are not shared.</p>
              {send.isError && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger-text">{send.error?.message}</p>}
              {sent && <p role="status" className="rounded-xl bg-success/10 px-3 py-2 text-sm text-success">Enquiry sent. Track the reply under <Link href="/lolex/enquiries" className="font-semibold underline">My enquiries</Link>.</p>}
              <Button type="submit" loading={send.isPending} disabled={msg.trim().length < 5} className="w-full"><Send className="h-4 w-4" aria-hidden />Send enquiry</Button>
            </form>
          ) : (
            <StateCard title={l.status === "sold" ? "This item has been sold" : "Not available for enquiries"} />
          )}
          <SafetyNotice />
        </aside>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Delete this listing?"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="danger" loading={del.isPending}
              onClick={() => del.mutate(l.id, { onSuccess: () => { notify("Listing deleted"); router.replace("/lolex/seller"); }, onError: (e: Error) => { setConfirm(false); notify(e.message, "error"); } })}>
              Delete permanently
            </Button>
          </div>
        }>
        <p className="text-sm text-ink-2">“{l.title}” and its photos, enquiries and wishlist saves will be removed. This can’t be undone. To keep it but stop showing it, mark it Hidden instead.</p>
      </Modal>
    </div>
  );
}

export default function ListingPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  return (
    <DemoGate>
      {Number.isInteger(id) && id > 0 ? <Detail id={id} /> : <StateCard tone="error" title="Invalid listing link" />}
    </DemoGate>
  );
}
