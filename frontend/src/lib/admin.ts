/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, del, patch, post, put, qs } from "@/lib/api";
import { useLive } from "@/lib/live";
import type { ComplaintStatus } from "@/lib/civic";
import type { Role } from "@/types";

export interface AdminOverview {
  role: Role; users: { total: number; active: number; staff: number };
  requests: Record<string, number>; listings: Record<string, number>; complaints: Record<string, number>;
  contacts: number; generated_at: string;
}
export interface AdminUser { id: number; name: string; email: string; role: Role; is_active: boolean; verification_status: string; credits: number; completed_tasks: number; joined_at: string }
export interface AdminRequest { id: number; title: string; category: string; status: string; privacy: string; author_id: number; author_name: string; created_at: string }
export interface AdminListing { id: number; title: string; category: string; price: number; status: string; seller_id: number; seller_name: string; is_demo: boolean; moderation_reason: string; created_at: string }
export interface AdminComplaint { id: number; reference: string; title: string; category: string; category_label: string; status: ComplaintStatus; status_label: string; ward: string; reporter_name: string; created_at: string }
export interface AdminContact { id: number; department: string; role_title: string; phone: string; email: string; address: string; source_url: string; verified_at: string | null; is_active: boolean }
export type ContactInput = Omit<AdminContact, "id" | "verified_at">;
export interface AuditEntry { id: number; actor: string; action: string; target_type: string; target_id: string; detail: Record<string, unknown>; created_at: string }

export const PAGE_SIZE = 25;

function useList<T>(key: string, path: string, params: Record<string, string | number | boolean | undefined>, enabledExtra = true) {
  const { enabled, token } = useLive();
  const query = qs(params);
  return useQuery({ queryKey: ["admin", key, token, query], queryFn: () => api<T>(`${path}${query}`), enabled: enabled && enabledExtra });
}

export const useAdminOverview = () => useList<AdminOverview>("overview", "/admin/overview", {});
export const useAdminUsers = (p: { q?: string; role?: string; active?: string; offset: number }) =>
  useList<AdminUser[]>("users", "/admin/users", { q: p.q, role: p.role, active: p.active, limit: PAGE_SIZE, offset: p.offset });
export const useAdminRequests = (p: { q?: string; status?: string; offset: number }) =>
  useList<AdminRequest[]>("requests", "/admin/requests", { q: p.q, status: p.status, limit: PAGE_SIZE, offset: p.offset });
export const useAdminListings = (p: { q?: string; status?: string; offset: number }) =>
  useList<AdminListing[]>("listings", "/admin/listings", { q: p.q, status: p.status, limit: PAGE_SIZE, offset: p.offset });
export const useAdminComplaints = (p: { q?: string; status?: string; category?: string; offset: number }) =>
  useList<AdminComplaint[]>("complaints", "/admin/complaints", { q: p.q, status: p.status, category: p.category, limit: PAGE_SIZE, offset: p.offset });
export const useAdminContacts = () => useList<AdminContact[]>("contacts", "/admin/contacts", {});
export const useAuditLogs = (p: { action?: string; offset: number }) =>
  useList<AuditEntry[]>("audit", "/admin/audit-logs", { action: p.action, limit: PAGE_SIZE, offset: p.offset });

function useRefresh(...keys: string[]) {
  const qc = useQueryClient();
  return () => { for (const k of keys) void qc.invalidateQueries({ queryKey: ["admin", k] }); void qc.invalidateQueries({ queryKey: ["admin", "overview"] }); void qc.invalidateQueries({ queryKey: ["admin", "audit"] }); };
}
export function usePatchUser() {
  const done = useRefresh("users");
  return useMutation({ mutationFn: (v: { id: number; changes: { role?: Role; is_active?: boolean; verification_status?: string } }) => patch<AdminUser>(`/admin/users/${v.id}`, v.changes), onSuccess: done });
}
export function useModerateRequest() {
  const done = useRefresh("requests");
  return useMutation({ mutationFn: (v: { id: number; action: "remove" | "restore"; reason: string }) => patch<{ id: number; status: string }>(`/admin/requests/${v.id}/moderate`, { action: v.action, reason: v.reason }), onSuccess: done });
}
export function useModerateListing() {
  const done = useRefresh("listings");
  return useMutation({ mutationFn: (v: { id: number; action: "remove" | "restore"; reason: string }) => patch<{ id: number; status: string }>(`/admin/listings/${v.id}/moderate`, { action: v.action, reason: v.reason }), onSuccess: done });
}
export function useSetComplaintStatus() {
  const done = useRefresh("complaints");
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; status: ComplaintStatus; note: string }) => patch<{ id: number; status: string }>(`/admin/complaints/${v.id}/status`, { status: v.status, note: v.note }),
    onSuccess: () => { done(); void qc.invalidateQueries({ queryKey: ["civic-complaint"] }); void qc.invalidateQueries({ queryKey: ["civic-complaints"] }); },
  });
}
export function useSaveContact() {
  const done = useRefresh("contacts");
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id?: number; body: ContactInput }) => (v.id ? put<AdminContact>(`/admin/contacts/${v.id}`, v.body) : post<AdminContact>("/admin/contacts", v.body)),
    onSuccess: () => { done(); void qc.invalidateQueries({ queryKey: ["civic-contacts"] }); },
  });
}
export function useDeleteContact() {
  const done = useRefresh("contacts");
  return useMutation({ mutationFn: (id: number) => del(`/admin/contacts/${id}`), onSuccess: done });
}
