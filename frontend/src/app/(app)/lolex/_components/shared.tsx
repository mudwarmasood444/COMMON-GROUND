/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import Link from "next/link";
import { Heart, ImageOff, MapPin, ShieldAlert } from "lucide-react";
import { DemoBadge, DemoNotice } from "@/components/ui/demo-badge";
import { useToast } from "@/components/ui/toast";
import { assetUrl } from "@/lib/api";
import { CONDITION_LABEL, STATUS_LABEL, priceLabel, titleCase, useToggleWishlist, type Listing, type ListingStatus } from "@/lib/lolex";
import { useIsDemo } from "@/stores/auth-store";
import { cn } from "@/lib/utils";

const statusTone: Record<ListingStatus, string> = {
  active: "border-success/40 bg-success/10 text-success",
  reserved: "border-warn/40 bg-warn/10 text-warn-text",
  sold: "border-fg/25 bg-fg/10 text-ink-2",
  hidden: "border-fg/25 bg-fg/10 text-ink-2",
  removed: "border-danger/40 bg-danger/10 text-danger-text",
};

/** Single place that talks to Track B's toast API, so a tone rename only needs fixing here. */
export function useNotify() {
  const toast = useToast();
  return (title: string, tone: "success" | "error" = "success") => toast.push({ title, tone });
}

/** Status is always shown as text (never colour alone). */
export function StatusPill({ status, className }: { status: ListingStatus; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold", statusTone[status], className)}>{STATUS_LABEL[status]}</span>;
}

/** Shown wherever money or meeting strangers is involved. */
export function SafetyNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div role="note" className="flex gap-3 rounded-2xl border border-warn/30 bg-warn/10 p-4 text-sm text-warn-text">
      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div>
        <p className="font-semibold">CommonGround does not handle payments.</p>
        {!compact && (
          <p className="mt-1">
            Meet in a public place, inspect the item before you pay, never send an advance to someone you have not met, and verify vehicle or property
            documents yourself. Listings are posted by members and are not checked by CommonGround.
          </p>
        )}
      </div>
    </div>
  );
}

/** LOLEX needs the real backend; the demo profile has no server session. */
export function DemoGate({ children }: { children: React.ReactNode }) {
  const demo = useIsDemo();
  if (demo) {
    return (
      <div className="space-y-4">
        <DemoNotice>The marketplace is stored on the server, so it needs a real account. Nothing here works in demo mode.</DemoNotice>
      </div>
    );
  }
  return <>{children}</>;
}

export function Thumb({ listing, className, eager = false }: { listing: Listing; className?: string; eager?: boolean }) {
  const first = listing.images[0];
  if (!first) {
    return (
      <div className={cn("grid place-items-center bg-fg/5 text-ink-3", className)} role="img" aria-label="No photo">
        <ImageOff className="h-8 w-8" aria-hidden />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={assetUrl(first.url)} alt={listing.title} width={640} height={480} loading={eager ? "eager" : "lazy"} decoding="async" className={cn("object-cover", className)} />
  );
}

export function WishlistButton({ listing, className }: { listing: Pick<Listing, "id" | "wishlisted" | "title" | "is_owner">; className?: string }) {
  const toggle = useToggleWishlist();
  const notify = useNotify();
  if (listing.is_owner) return null;
  const on = listing.wishlisted;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove ${listing.title} from wishlist` : `Save ${listing.title} to wishlist`}
      disabled={toggle.isPending}
      onClick={(e) => {
        e.preventDefault(); e.stopPropagation();
        toggle.mutate({ id: listing.id, on: !on }, {
          onError: (err: Error) => notify(err.message || "Could not update wishlist", "error"),
        });
      }}
      className={cn("focus-ring grid h-11 w-11 place-items-center rounded-full glass-strong transition hover:scale-105 disabled:opacity-60", className)}
    >
      <Heart className={cn("h-5 w-5", on ? "fill-danger text-danger" : "text-ink-1")} aria-hidden />
    </button>
  );
}

export function ListingCard({ listing, priority = false }: { listing: Listing; priority?: boolean }) {
  return (
    <article className="glass group relative overflow-hidden rounded-3xl shadow-float transition hover:-translate-y-1">
      <div className="relative">
        <Thumb listing={listing} eager={priority} className="aspect-[4/3] w-full" />
        <WishlistButton listing={listing} className="absolute right-3 top-3" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {listing.is_demo && <DemoBadge>Demo listing</DemoBadge>}
          {listing.status !== "active" && <StatusPill status={listing.status} className="glass-strong" />}
        </div>
      </div>
      <div className="space-y-1.5 p-4">
        <p className="text-lg font-extrabold tabular-nums">{priceLabel(listing)}</p>
        <h3 className="line-clamp-2 font-semibold leading-snug">
          <Link href={`/lolex/listings/${listing.id}`} className="focus-ring rounded after:absolute after:inset-0">{listing.title}</Link>
        </h3>
        <p className="text-xs text-ink-3">
          {titleCase(listing.category)} · {titleCase(listing.sub_type)}{listing.condition !== "n/a" ? ` · ${CONDITION_LABEL[listing.condition]}` : ""}
          {listing.offer_type === "rent" ? " · For rent" : ""}
        </p>
        {listing.location_text && (
          <p className="flex items-center gap-1 text-xs text-ink-3"><MapPin className="h-3.5 w-3.5" aria-hidden /><span className="truncate">{listing.location_text}</span></p>
        )}
      </div>
    </article>
  );
}

export function GridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Loading listings">
      {Array.from({ length: n }, (_, i) => <div key={i} className="skeleton h-72 rounded-3xl" />)}
    </div>
  );
}

export const dateShort = (iso: string) => new Date(iso.endsWith("Z") ? iso : iso + "Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
