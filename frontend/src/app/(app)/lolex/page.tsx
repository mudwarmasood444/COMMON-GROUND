/** © 2026 Shaik Mudwar Masood — COMMONGROUND — LOLEX marketplace home */
"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Building2, Car, Cpu, Heart, MessageSquareText, Search, SlidersHorizontal, Store, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StateCard } from "@/components/ui/demo-badge";
import {
  CATEGORY_META, CONDITION_LABEL, fetchListingsPage, filtersToQuery, titleCase, useCategories, useListings,
  type Condition, type ListingFilters, type LolexCategory, type OfferType, type SortKey,
} from "@/lib/lolex";
import { useAuth } from "@/stores/auth-store";
import { cn } from "@/lib/utils";
import { DemoGate, GridSkeleton, ListingCard, SafetyNotice } from "./_components/shared";

const PAGE = 24;
const CAT_ICON: Record<LolexCategory, typeof Cpu> = { electronics: Cpu, vehicles: Car, properties: Building2 };
const SORTS: { id: SortKey; label: string }[] = [
  { id: "newest", label: "Newest first" }, { id: "price_asc", label: "Price: low to high" },
  { id: "price_desc", label: "Price: high to low" }, { id: "popular", label: "Most viewed" },
];

const num = (v: string | null): number | "" => { const n = Number(v); return v && Number.isFinite(n) && n >= 0 ? Math.floor(n) : ""; };
const oneOf = <T extends string>(v: string | null, allowed: readonly T[]): T | "" => (allowed as readonly string[]).includes(v ?? "") ? (v as T) : "";

function readFilters(p: URLSearchParams): ListingFilters {
  const sort = oneOf(p.get("sort"), ["newest", "price_asc", "price_desc", "popular"] as const);
  return {
    q: p.get("q") ?? "", category: oneOf(p.get("category"), ["electronics", "vehicles", "properties"] as const),
    sub_type: p.get("sub_type") ?? "", offer_type: oneOf(p.get("offer_type"), ["sale", "rent"] as const),
    condition: oneOf(p.get("condition"), ["new", "like_new", "used", "n/a"] as const), brand: p.get("brand") ?? "", location: p.get("location") ?? "",
    min_price: num(p.get("min_price")), max_price: num(p.get("max_price")), min_year: num(p.get("min_year")), min_bedrooms: num(p.get("min_bedrooms")),
    sort: sort || "newest",
  };
}

/** Extra pages are separate queries (not copied into state), so wishlist/status changes refresh every loaded page. */
function ExtraPage({ filters, offset }: { filters: ListingFilters; offset: number }) {
  const token = useAuth((s) => s.token);
  const q = useQuery({
    queryKey: ["lolex", "listings", token, filtersToQuery(filters, PAGE, offset)],
    queryFn: () => fetchListingsPage(filters, PAGE, offset),
  });
  if (q.isLoading) return <>{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-72 rounded-3xl" />)}</>;
  if (q.isError) return <div className="col-span-full"><StateCard tone="error" title="Couldn’t load more listings">{q.error?.message}</StateCard></div>;
  return <>{(q.data?.items ?? []).map((l) => <ListingCard key={l.id} listing={l} />)}</>;
}

function Browse() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const filters = useMemo(() => readFilters(new URLSearchParams(params.toString())), [params]);
  const [text, setText] = useState(filters.q ?? "");
  const [showFilters, setShowFilters] = useState(false);
  const [pages, setPages] = useState(1);

  const cats = useCategories();
  const first = useListings(filters, PAGE);

  const filterKey = filtersToQuery(filters, PAGE, 0);
  useEffect(() => { setPages(1); }, [filterKey]);
  useEffect(() => { setText(filters.q ?? ""); }, [filters.q]);

  const push = (patch: Partial<Record<keyof ListingFilters, string | number>>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === "" || v === undefined || (k === "sort" && v === "newest")) next.delete(k); else next.set(k, String(v));
    }
    if ("category" in patch) { next.delete("sub_type"); next.delete("min_year"); next.delete("min_bedrooms"); }
    const s = next.toString();
    router.replace(s ? `${path}?${s}` : path, { scroll: false });
  };

  // Debounce typing into the URL so every keystroke is not a request.
  useEffect(() => {
    if ((filters.q ?? "") === text.trim()) return;
    const t = window.setTimeout(() => push({ q: text.trim() }), 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const total = first.data?.total ?? 0;
  const loaded = first.data?.items.length ?? 0;
  const hasMore = loaded > 0 && pages * PAGE < total;
  const subTypes = filters.category ? CATEGORY_META[filters.category].subTypes : [];
  const counts = new Map((cats.data ?? []).map((c) => [c.id, c.count]));
  const activeCount = [filters.category, filters.sub_type, filters.offer_type, filters.condition, filters.brand, filters.location, filters.min_price, filters.max_price, filters.min_year, filters.min_bedrooms]
    .filter((v) => v !== "" && v !== undefined).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="LOLEX Marketplace"
        subtitle="Buy and sell electronics, vehicles and properties with people in Nellore."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/lolex/sell" className="focus-ring inline-flex h-11 items-center gap-2 rounded-2xl bg-grad-brand px-5 text-sm font-semibold text-white shadow-glow"><Tag className="h-4 w-4" aria-hidden />Sell an item</Link>
            <Link href="/lolex/wishlist" className="focus-ring glass inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-sm font-medium"><Heart className="h-4 w-4" aria-hidden />Wishlist</Link>
            <Link href="/lolex/seller" className="focus-ring glass inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-sm font-medium"><Store className="h-4 w-4" aria-hidden />Seller dashboard</Link>
            <Link href="/lolex/enquiries" className="focus-ring glass inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-sm font-medium"><MessageSquareText className="h-4 w-4" aria-hidden />My enquiries</Link>
          </div>
        }
      />

      <section aria-label="Categories" className="grid gap-4 md:grid-cols-3">
        {(Object.keys(CATEGORY_META) as LolexCategory[]).map((c) => {
          const Icon = CAT_ICON[c];
          const on = filters.category === c;
          return (
            <button key={c} type="button" aria-pressed={on} onClick={() => push({ category: on ? "" : c })}
              className={cn("focus-ring glass flex items-center gap-4 rounded-3xl p-5 text-left transition hover:-translate-y-0.5", on && "border-secondary shadow-glow-cyan")}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/15 text-secondary"><Icon className="h-6 w-6" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block font-display text-lg font-bold">{CATEGORY_META[c].label}</span>
                <span className="block truncate text-sm text-ink-3">{CATEGORY_META[c].blurb}</span>
                <span className="mt-1 block text-xs text-ink-2">{cats.data ? `${counts.get(c) ?? 0} active listing${counts.get(c) === 1 ? "" : "s"}` : " "}</span>
              </span>
            </button>
          );
        })}
      </section>

      <section aria-label="Search and filters" className="glass space-y-4 rounded-3xl p-4 md:p-5">
        <div className="flex flex-col gap-3 md:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search listings</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3" aria-hidden />
            <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search laptops, bikes, 2 BHK…" maxLength={100} className="field pl-12" />
          </label>
          <label className="md:w-56">
            <span className="sr-only">Sort by</span>
            <select value={filters.sort} onChange={(e) => push({ sort: e.target.value })} className="field">
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
          <Button type="button" variant="secondary" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} aria-controls="lolex-filters">
            <SlidersHorizontal className="h-4 w-4" aria-hidden />Filters{activeCount ? ` (${activeCount})` : ""}
          </Button>
        </div>

        {showFilters && (
          <div id="lolex-filters" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm"><span className="mb-1 block text-ink-3">Type</span>
              <select value={filters.sub_type} disabled={!filters.category} onChange={(e) => push({ sub_type: e.target.value })} className="field">
                <option value="">{filters.category ? "Any type" : "Choose a category first"}</option>
                {subTypes.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
              </select>
            </label>
            <label className="text-sm"><span className="mb-1 block text-ink-3">Sale or rent</span>
              <select value={filters.offer_type} onChange={(e) => push({ offer_type: e.target.value as OfferType | "" })} className="field">
                <option value="">Sale and rent</option><option value="sale">For sale</option><option value="rent">For rent</option>
              </select>
            </label>
            <label className="text-sm"><span className="mb-1 block text-ink-3">Condition</span>
              <select value={filters.condition} onChange={(e) => push({ condition: e.target.value as Condition | "" })} className="field">
                <option value="">Any condition</option>
                {(Object.keys(CONDITION_LABEL) as Condition[]).map((c) => <option key={c} value={c}>{CONDITION_LABEL[c]}</option>)}
              </select>
            </label>
            <label className="text-sm"><span className="mb-1 block text-ink-3">Brand</span>
              <input defaultValue={filters.brand} key={`b-${filters.brand}`} onBlur={(e) => e.target.value.trim() !== (filters.brand ?? "") && push({ brand: e.target.value.trim() })} maxLength={80} className="field" placeholder="e.g. Honda" />
            </label>
            <label className="text-sm"><span className="mb-1 block text-ink-3">Area</span>
              <input defaultValue={filters.location} key={`l-${filters.location}`} onBlur={(e) => e.target.value.trim() !== (filters.location ?? "") && push({ location: e.target.value.trim() })} maxLength={100} className="field" placeholder="e.g. Stonehousepet" />
            </label>
            <label className="text-sm"><span className="mb-1 block text-ink-3">Min price (₹)</span>
              <input type="number" inputMode="numeric" min={0} defaultValue={filters.min_price} key={`mn-${filters.min_price}`} onBlur={(e) => String(filters.min_price ?? "") !== e.target.value && push({ min_price: e.target.value })} className="field" />
            </label>
            <label className="text-sm"><span className="mb-1 block text-ink-3">Max price (₹)</span>
              <input type="number" inputMode="numeric" min={0} defaultValue={filters.max_price} key={`mx-${filters.max_price}`} onBlur={(e) => String(filters.max_price ?? "") !== e.target.value && push({ max_price: e.target.value })} className="field" />
            </label>
            {filters.category === "vehicles" && (
              <label className="text-sm"><span className="mb-1 block text-ink-3">Year from</span>
                <input type="number" inputMode="numeric" min={1950} max={2100} defaultValue={filters.min_year} key={`y-${filters.min_year}`} onBlur={(e) => String(filters.min_year ?? "") !== e.target.value && push({ min_year: e.target.value })} className="field" />
              </label>
            )}
            {filters.category === "properties" && (
              <label className="text-sm"><span className="mb-1 block text-ink-3">Bedrooms (min)</span>
                <input type="number" inputMode="numeric" min={0} max={50} defaultValue={filters.min_bedrooms} key={`bd-${filters.min_bedrooms}`} onBlur={(e) => String(filters.min_bedrooms ?? "") !== e.target.value && push({ min_bedrooms: e.target.value })} className="field" />
              </label>
            )}
            <div className="flex items-end">
              <Button type="button" variant="ghost" disabled={!activeCount && !text} onClick={() => { setText(""); router.replace(path, { scroll: false }); }}>
                <X className="h-4 w-4" aria-hidden />Clear all
              </Button>
            </div>
          </div>
        )}
      </section>

      <SafetyNotice compact />

      <section aria-label="Listings" aria-live="polite">
        {first.isLoading && <GridSkeleton />}
        {first.isError && (
          <StateCard tone="error" title="We couldn’t load listings">
            {first.error?.message}
            <div className="mt-4"><Button size="sm" onClick={() => void first.refetch()}>Try again</Button></div>
          </StateCard>
        )}
        {first.isSuccess && total === 0 && (
          <EmptyState icon={Search} title={activeCount || text ? "No listings match these filters" : "No listings yet"}
            action={<Link href="/lolex/sell" className="focus-ring inline-flex h-11 items-center rounded-2xl bg-grad-brand px-5 text-sm font-semibold text-white">Be the first to sell</Link>}>
            {activeCount || text ? "Try removing a filter or searching a different word." : "Nobody has posted in LOLEX yet. Listings you see here are always real posts by members."}
          </EmptyState>
        )}
        {first.isSuccess && total > 0 && (
          <>
            <p className="mb-3 text-sm text-ink-3">{total} listing{total === 1 ? "" : "s"}</p>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {(first.data?.items ?? []).map((l, i) => <ListingCard key={l.id} listing={l} priority={i < 4} />)}
              {Array.from({ length: pages - 1 }, (_, i) => <ExtraPage key={i} filters={filters} offset={(i + 1) * PAGE} />)}
            </div>
            {hasMore && <div className="mt-8 text-center"><Button variant="secondary" onClick={() => setPages((p) => p + 1)}>Load more</Button></div>}
          </>
        )}
      </section>
    </div>
  );
}

export default function LolexHome() {
  return (
    <DemoGate>
      <Suspense fallback={<GridSkeleton />}>
        <Browse />
      </Suspense>
    </DemoGate>
  );
}
