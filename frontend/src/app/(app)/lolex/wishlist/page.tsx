/** © 2026 Shaik Mudwar Masood — COMMONGROUND — LOLEX wishlist */
"use client";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StateCard } from "@/components/ui/demo-badge";
import { useWishlist } from "@/lib/lolex";
import { DemoGate, GridSkeleton, ListingCard } from "../_components/shared";

export default function WishlistPage() {
  const q = useWishlist();
  return (
    <DemoGate>
      <div className="space-y-6">
        <PageHeader title="Wishlist" subtitle="Listings you saved. Sold items stay here so you can see what happened to them." />
        {q.isLoading && <GridSkeleton n={4} />}
        {q.isError && <StateCard tone="error" title="We couldn’t load your wishlist">{q.error?.message}<div className="mt-4"><Button size="sm" onClick={() => void q.refetch()}>Try again</Button></div></StateCard>}
        {q.isSuccess && (q.data ?? []).length === 0 && (
          <EmptyState icon={Heart} title="Nothing saved yet" action={<Link href="/lolex" className="focus-ring inline-flex h-11 items-center rounded-2xl bg-grad-brand px-5 text-sm font-semibold text-white">Browse listings</Link>}>
            Tap the heart on a listing to keep it here.
          </EmptyState>
        )}
        {q.isSuccess && (q.data ?? []).length > 0 && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{(q.data ?? []).map((l) => <ListingCard key={l.id} listing={l} />)}</div>
        )}
      </div>
    </DemoGate>
  );
}
