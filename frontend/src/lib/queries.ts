/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, post, put } from "@/lib/api";
import { mapMe, type MeOut } from "@/lib/profile";
import { isDemoToken, useAuth } from "@/stores/auth-store";
import type { ApiMatch, ApiMessage, ApiRequest, ApiTransaction, ApiWallet } from "@/types";

/** Queries only run for real (non-demo) sessions. Pages using them are only mounted after the auth gate has hydrated. */
function useLive() {
  const token = useAuth((s) => s.token);
  return { enabled: !!token && !isDemoToken(token), token };
}

export interface RequestFilters { lat: number; lng: number; radius: number; category?: string; q?: string }

export function useNearby(f: RequestFilters) {
  const { enabled, token } = useLive();
  const qs = new URLSearchParams({ lat: String(f.lat), lng: String(f.lng), radius_km: String(f.radius) });
  if (f.category) qs.set("category", f.category);
  if (f.q) qs.set("q", f.q);
  return useQuery({ queryKey: ["nearby", token, qs.toString()], queryFn: () => api<ApiRequest[]>(`/requests/nearby?${qs}`), enabled });
}

export function useMyRequests() {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["my-requests", token], queryFn: () => api<ApiRequest[]>("/requests/mine"), enabled });
}

export function useRequest(id: number | null) {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["request", token, id], queryFn: () => api<ApiRequest>(`/requests/${id}`), enabled: enabled && id != null });
}

export function useMatches(id: number | null) {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["matches", token, id], queryFn: () => api<ApiMatch[]>(`/requests/${id}/matches`), enabled: enabled && id != null });
}

export function useWallet() {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["wallet", token], queryFn: () => api<ApiWallet>("/wallet"), enabled });
}

export function useTransactions() {
  const { enabled, token } = useLive();
  return useQuery({ queryKey: ["transactions", token], queryFn: () => api<ApiTransaction[]>("/wallet/transactions"), enabled });
}

export function useMessages(id: number | null) {
  const { enabled, token } = useLive();
  return useQuery({
    queryKey: ["messages", token, id], queryFn: () => api<ApiMessage[]>(`/requests/${id}/messages`),
    enabled: enabled && id != null, refetchInterval: 8000, refetchIntervalInBackground: false,
  });
}

/** Re-read the signed-in user's account (credits, stats) into the auth store. */
export async function refreshMe() {
  const me = await api<MeOut>("/auth/me");
  useAuth.getState().setUser(mapMe(me));
}

export interface NewRequest {
  title: string; description: string; category: string; required_skill: string; estimated_hours: number;
  latitude: number; longitude: number; radius_km: number; preferred_time: string; privacy: string;
}

export function useCreateRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: NewRequest) => post<ApiRequest>("/requests", body),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["my-requests"] }); void qc.invalidateQueries({ queryKey: ["nearby"] }); },
  });
}

export function useAcceptHelper(requestId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (helperId: number) => post<ApiRequest>(`/requests/${requestId}/accept/${helperId}`),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["my-requests"] }); void qc.invalidateQueries({ queryKey: ["request"] }); },
  });
}

export function useCompleteRequest(requestId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => post<ApiRequest>(`/requests/${requestId}/complete`),
    onSuccess: async () => {
      await refreshMe().catch(() => {});
      void qc.invalidateQueries();
    },
  });
}

export function useSendMessage(requestId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => post<ApiMessage>(`/requests/${requestId}/messages`, { body }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["messages"] }); },
  });
}

export interface ProfileChanges {
  name?: string; bio?: string; skills?: string[]; interests?: string[]; languages?: string[];
  area?: string; latitude?: number | null; longitude?: number | null; service_radius?: number;
  availability?: { days: string[]; slots: string[]; remote: boolean };
}

export function useUpdateProfile() {
  return useMutation({
    mutationFn: (body: ProfileChanges) => put<MeOut>("/auth/me", body),
    onSuccess: (me) => useAuth.getState().setUser(mapMe(me)),
  });
}
