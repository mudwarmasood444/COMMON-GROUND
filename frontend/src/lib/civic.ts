/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, del, post, postForm, qs } from "@/lib/api";
import { useLive } from "@/lib/live";

export type ComplaintStatus = "submitted" | "under_review" | "in_progress" | "forwarded" | "resolved" | "rejected";

export interface CivicMeta {
  categories: { id: string; label: string }[];
  statuses: { id: ComplaintStatus; label: string }[];
  service_area: { lat: number; lng: number; radius_km: number; name: string };
  limits: { max_photos: number };
  notice: string;
}
export interface CivicSummary { total: number; by_status: Partial<Record<ComplaintStatus, number>>; by_category: Record<string, number>; mine: number }
export interface ComplaintBrief {
  id: number; reference: string; category: string; category_label: string; title: string; ward: string;
  status: ComplaintStatus; status_label: string; created_at: string; latitude: number | null; longitude: number | null;
  support_count: number; is_mine: boolean; thumbnail: string | null;
}
export interface ComplaintHistory { status: ComplaintStatus; status_label: string; note: string; by_staff: boolean; created_at: string }
export interface ComplaintFull {
  id: number; reference: string; category: string; category_label: string; title: string; description: string; ward: string;
  status: ComplaintStatus; status_label: string; created_at: string; updated_at: string; latitude: number | null; longitude: number | null;
  support_count: number; supported_by_me: boolean; is_mine: boolean; images: { id: number; url: string }[]; history: ComplaintHistory[];
  address_text: string; landmark: string; gps_used: boolean | null;
}
export interface CivicContact { id: number; department: string; role_title: string; phone: string; email: string; address: string; source_url: string; verified_at: string | null }
export interface ComplaintDraft {
  category: string; title: string; description: string; address_text: string; landmark: string; ward: string;
  latitude: number | null; longitude: number | null; gps_used: boolean;
}

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/** Marker/legend colours per status. Status is ALWAYS also shown as text; colour never carries meaning alone. */
export const STATUS_COLOR: Record<ComplaintStatus, string> = {
  submitted: "#6B7280", under_review: "#3B82F6", in_progress: "#F59E0B", forwarded: "#8B5CF6", resolved: "#16A34A", rejected: "#DC2626",
};
export const STATUS_TONE: Record<ComplaintStatus, "neutral" | "info" | "warn" | "success" | "danger"> = {
  submitted: "neutral", under_review: "info", in_progress: "warn", forwarded: "info", resolved: "success", rejected: "danger",
};

export function useCivicMeta() {
  const { enabled } = useLive();
  return useQuery({ queryKey: ["civic-meta"], queryFn: () => api<CivicMeta>("/civic/meta"), enabled, staleTime: 3_600_000 });
}
export function useCivicSummary() {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["civic-summary", token], queryFn: () => api<CivicSummary>("/civic/summary"), enabled });
}
export interface ComplaintFilters { category?: string; status?: string; q?: string; ward?: string; sort?: "newest" | "support"; limit?: number }
export function useComplaints(f: ComplaintFilters) {
  const { enabled, token } = useLive();
  const query = qs({ ...f });
  return useQuery({ queryKey: ["civic-complaints", token, query], queryFn: () => api<ComplaintBrief[]>(`/civic/complaints${query}`), enabled });
}
export function useMyComplaints() {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["civic-mine", token], queryFn: () => api<ComplaintBrief[]>("/civic/complaints/mine"), enabled });
}
export function useComplaint(id: number | null) {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["civic-complaint", token, id], queryFn: () => api<ComplaintFull>(`/civic/complaints/${id}`), enabled: enabled && id != null });
}
/** Look a complaint up by its NC-… reference number. Resolves with the complaint (404 → ApiError). */
export const fetchComplaintByRef = (ref: string) => api<ComplaintFull>(`/civic/complaints/by-ref/${encodeURIComponent(ref.trim())}`);

export function useDuplicates(d: Pick<ComplaintDraft, "category" | "title" | "ward" | "latitude" | "longitude">, enabled: boolean) {
  const live = useLive();
  const query = qs({ category: d.category, title: d.title, ward: d.ward, lat: d.latitude, lng: d.longitude });
  return useQuery({
    queryKey: ["civic-dups", live.token, query], queryFn: () => api<ComplaintBrief[]>(`/civic/duplicates${query}`),
    enabled: enabled && live.enabled && !!d.category,
  });
}
export function useContacts() {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["civic-contacts", token], queryFn: () => api<CivicContact[]>("/civic/contacts"), enabled });
}

export interface SubmitResult { complaint: ComplaintFull; failedPhotos: string[] }
/** Creates the complaint, then uploads each photo. A failed photo never loses the complaint; it is reported back. */
export function useSubmitComplaint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { draft: ComplaintDraft; photos: File[] }): Promise<SubmitResult> => {
      const complaint = await post<ComplaintFull>("/civic/complaints", v.draft);
      const failedPhotos: string[] = [];
      for (const f of v.photos) {
        try { await postForm(`/civic/complaints/${complaint.id}/images`, { file: f }); } catch { failedPhotos.push(f.name); }
      }
      return { complaint, failedPhotos };
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["civic-mine"] }); void qc.invalidateQueries({ queryKey: ["civic-summary"] }); void qc.invalidateQueries({ queryKey: ["civic-complaints"] }); },
  });
}
export function useToggleSupport(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (support: boolean) => (support ? post<void>(`/civic/complaints/${id}/support`) : del(`/civic/complaints/${id}/support`)),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["civic-complaint"] }); void qc.invalidateQueries({ queryKey: ["civic-complaints"] }); void qc.invalidateQueries({ queryKey: ["civic-dups"] }); },
  });
}

/** Straight-line distance for the client-side service-area hint (server re-validates). */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const r = Math.PI / 180, dLat = (bLat - aLat) * r, dLng = (bLng - aLng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
