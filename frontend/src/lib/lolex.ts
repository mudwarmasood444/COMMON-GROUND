/** © 2026 Shaik Mudwar Masood — COMMONGROUND
 * LOLEX marketplace: types (mirroring backend/app/routers/marketplace.py), helpers and TanStack Query hooks.
 * Queries only run for real (non-demo) sessions, like lib/queries.ts.
 */
"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, del, patch, post, postForm, put, qs } from "@/lib/api";
import { isDemoToken, useAuth } from "@/stores/auth-store";

export type LolexCategory = "electronics" | "vehicles" | "properties";
export type ListingStatus = "active" | "reserved" | "sold" | "hidden" | "removed";
export type SellerStatus = "active" | "reserved" | "sold" | "hidden";
export type OfferType = "sale" | "rent";
export type Condition = "new" | "like_new" | "used" | "n/a";
export type EnquiryStatus = "new" | "read" | "replied" | "closed";
export type SortKey = "newest" | "price_asc" | "price_desc" | "popular";

export interface ListingImage { id: number; url: string }

export interface Listing {
  id: number; seller_id: number; seller_name: string; category: LolexCategory; sub_type: string; title: string; description: string;
  price: number; offer_type: OfferType; condition: Condition; brand: string; year: number | null; bedrooms: number | null;
  location_text: string; latitude: number | null; longitude: number | null; attributes: Record<string, string | number | boolean>;
  status: ListingStatus; is_demo: boolean; views: number; created_at: string; updated_at: string; images: ListingImage[];
  wishlisted: boolean; is_owner: boolean; enquiry_count: number | null; moderation_reason: string | null;
}
export interface ListingPage { items: Listing[]; total: number }

export interface ListingInput {
  category: LolexCategory; sub_type: string; title: string; description: string; price: number; offer_type: OfferType;
  condition: Condition; brand: string; year: number | null; bedrooms: number | null; location_text: string;
  latitude: number | null; longitude: number | null; attributes: Record<string, string | number | boolean>;
}

export interface Enquiry {
  id: number; listing_id: number; listing_title: string; buyer_name: string | null; message: string; status: EnquiryStatus;
  seller_reply: string; replied_at: string | null; created_at: string;
}
export interface CategoryInfo { id: LolexCategory; sub_types: string[]; count: number }
export interface SellerSummary {
  by_status: Partial<Record<ListingStatus, number>>; total: number; views: number; new_enquiries: number; saves: number;
}

export interface ListingFilters {
  q?: string; category?: LolexCategory | ""; sub_type?: string; offer_type?: OfferType | ""; condition?: Condition | "";
  brand?: string; location?: string; min_price?: number | ""; max_price?: number | ""; min_year?: number | ""; min_bedrooms?: number | "";
  sort?: SortKey;
}

// ───── constants & formatting ─────
export const CATEGORY_META: Record<LolexCategory, { label: string; blurb: string; subTypes: string[] }> = {
  electronics: { label: "Electronics", blurb: "Phones, laptops, TVs, appliances", subTypes: ["laptop", "phone", "tv", "appliance", "camera", "audio", "accessory", "other"] },
  vehicles: { label: "Vehicles", blurb: "Cars, bikes, scooters, autos", subTypes: ["car", "bike", "scooter", "auto", "bicycle", "commercial", "other"] },
  properties: { label: "Properties", blurb: "Houses, flats, land, shops — sale or rent", subTypes: ["house", "apartment", "land", "shop", "pg", "other"] },
};
export const CONDITION_LABEL: Record<Condition, string> = { new: "New", like_new: "Like new", used: "Used", "n/a": "Not applicable" };
export const STATUS_LABEL: Record<ListingStatus, string> = { active: "Active", reserved: "Reserved", sold: "Sold", hidden: "Hidden", removed: "Removed by moderator" };
export const ENQUIRY_LABEL: Record<EnquiryStatus, string> = { new: "New", read: "Read", replied: "Replied", closed: "Closed" };
export const MAX_PHOTOS = 8;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
/** ₹ with Indian digit grouping (e.g. ₹12,34,567). Invalid values render as an em dash, never "NaN". */
export const formatINR = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) ? `₹${inr.format(n)}` : "—");
export const priceLabel = (l: Pick<Listing, "price" | "offer_type">) => `${formatINR(l.price)}${l.offer_type === "rent" ? " / month" : ""}`;
export const titleCase = (s: string) => (s ? s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "");

/** Validate a photo before upload (the server re-validates by content). Returns an error message or null. */
export function validatePhoto(f: File): string | null {
  if (!PHOTO_TYPES.includes(f.type)) return `${f.name}: only JPEG, PNG or WebP images are accepted`;
  if (f.size > MAX_PHOTO_BYTES) return `${f.name}: larger than 5 MB`;
  if (f.size === 0) return `${f.name}: file is empty`;
  return null;
}

// ───── queries ─────
function useLive() {
  const token = useAuth((s) => s.token);
  return { enabled: !!token && !isDemoToken(token), token };
}

export function filtersToQuery(f: ListingFilters, limit: number, offset: number): string {
  return qs({
    q: f.q?.trim(), category: f.category, sub_type: f.sub_type, offer_type: f.offer_type, condition: f.condition, brand: f.brand?.trim(),
    location: f.location?.trim(), min_price: f.min_price, max_price: f.max_price, min_year: f.min_year, min_bedrooms: f.min_bedrooms,
    sort: f.sort ?? "newest", limit, offset,
  });
}
export const fetchListingsPage = (f: ListingFilters, limit: number, offset: number) =>
  api<ListingPage>(`/lolex/listings${filtersToQuery(f, limit, offset)}`);

export function useCategories() {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["lolex", "categories", token], queryFn: () => api<CategoryInfo[]>("/lolex/categories"), enabled });
}
/** First page only; the browse page appends further pages itself (offset based "Load more"). */
export function useListings(f: ListingFilters, limit = 24) {
  const { enabled, token } = useLive();
  const key = filtersToQuery(f, limit, 0);
  return useQuery({ queryKey: ["lolex", "listings", token, key], queryFn: () => fetchListingsPage(f, limit, 0), enabled });
}
export function useListing(id: number | null) {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["lolex", "listing", token, id], queryFn: () => api<Listing>(`/lolex/listings/${id}`), enabled: enabled && id != null });
}
export function useWishlist() {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["lolex", "wishlist", token], queryFn: () => api<Listing[]>("/lolex/wishlist"), enabled });
}
export function useSellerSummary() {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["lolex", "seller-summary", token], queryFn: () => api<SellerSummary>("/lolex/seller/summary"), enabled });
}
export function useSellerListings(status?: ListingStatus | "") {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["lolex", "seller-listings", token, status ?? ""], queryFn: () => api<Listing[]>(`/lolex/seller/listings${qs({ status })}`), enabled });
}
export function useSellerEnquiries() {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["lolex", "seller-enquiries", token], queryFn: () => api<Enquiry[]>("/lolex/seller/enquiries"), enabled });
}
export function useMyEnquiries() {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["lolex", "my-enquiries", token], queryFn: () => api<Enquiry[]>("/lolex/my-enquiries"), enabled });
}

// ───── mutations ─────
function useInvalidateLolex() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["lolex"] });
}

export function useCreateListing() {
  const inv = useInvalidateLolex();
  return useMutation({ mutationFn: (b: ListingInput) => post<Listing>("/lolex/listings", b), onSuccess: () => { void inv(); } });
}
export function useUpdateListing(id: number) {
  const inv = useInvalidateLolex();
  return useMutation({ mutationFn: (b: ListingInput) => put<Listing>(`/lolex/listings/${id}`, b), onSuccess: () => { void inv(); } });
}
export function useSetListingStatus() {
  const inv = useInvalidateLolex();
  return useMutation({
    mutationFn: (v: { id: number; status: SellerStatus }) => patch<Listing>(`/lolex/listings/${v.id}/status`, { status: v.status }),
    onSuccess: () => { void inv(); },
  });
}
export function useDeleteListing() {
  const inv = useInvalidateLolex();
  return useMutation({ mutationFn: (id: number) => del(`/lolex/listings/${id}`), onSuccess: () => { void inv(); } });
}
/** Uploads ONE photo (multipart). Call once per file so one bad file does not block the rest. */
export function useUploadPhoto() {
  const inv = useInvalidateLolex();
  return useMutation({
    mutationFn: (v: { listingId: number; file: File }) => postForm<ListingImage>(`/lolex/listings/${v.listingId}/images`, { file: v.file }),
    onSuccess: () => { void inv(); },
  });
}
export function useRemovePhoto() {
  const inv = useInvalidateLolex();
  return useMutation({
    mutationFn: (v: { listingId: number; imageId: number }) => del(`/lolex/listings/${v.listingId}/images/${v.imageId}`),
    onSuccess: () => { void inv(); },
  });
}
export function useToggleWishlist() {
  const inv = useInvalidateLolex();
  return useMutation({
    mutationFn: (v: { id: number; on: boolean }) => (v.on ? post<void>(`/lolex/listings/${v.id}/wishlist`) : del(`/lolex/listings/${v.id}/wishlist`)),
    onSuccess: () => { void inv(); },
  });
}
export function useSendEnquiry(listingId: number) {
  const inv = useInvalidateLolex();
  return useMutation({ mutationFn: (message: string) => post<Enquiry>(`/lolex/listings/${listingId}/enquiries`, { message }), onSuccess: () => { void inv(); } });
}
export function useReplyEnquiry() {
  const inv = useInvalidateLolex();
  return useMutation({
    mutationFn: (v: { id: number; reply: string }) => post<Enquiry>(`/lolex/enquiries/${v.id}/reply`, { reply: v.reply }),
    onSuccess: () => { void inv(); },
  });
}
export function useSetEnquiryStatus() {
  const inv = useInvalidateLolex();
  return useMutation({
    mutationFn: (v: { id: number; status: "read" | "closed" }) => patch<Enquiry>(`/lolex/enquiries/${v.id}`, { status: v.status }),
    onSuccess: () => { void inv(); },
  });
}
