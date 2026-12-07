/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, del, post, qs } from "@/lib/api";
import { useLive } from "@/lib/live";

export interface AppNotification { id: number; kind: string; title: string; body: string; href: string; read: boolean; created_at: string }

/** Polls every 30 s. TanStack pauses interval refetching while the tab is hidden (refetchIntervalInBackground: false). */
export function useUnreadCount() {
  const { enabled, token } = useLive();
  return useQuery({
    queryKey: ["notif-count", token], queryFn: () => api<{ count: number }>("/notifications/unread-count"), enabled,
    refetchInterval: 30_000, refetchIntervalInBackground: false, staleTime: 15_000,
  });
}
export function useNotifications(opts: { limit?: number; unreadOnly?: boolean; enabled?: boolean } = {}) {
  const { enabled, token } = useLive();
  const query = qs({ limit: opts.limit ?? 30, unread_only: opts.unreadOnly ? "true" : undefined });
  return useQuery({
    queryKey: ["notifications", token, query], queryFn: () => api<AppNotification[]>(`/notifications${query}`),
    enabled: enabled && (opts.enabled ?? true),
  });
}
function useInvalidate() {
  const qc = useQueryClient();
  return () => { void qc.invalidateQueries({ queryKey: ["notifications"] }); void qc.invalidateQueries({ queryKey: ["notif-count"] }); };
}
export function useMarkRead() {
  const inv = useInvalidate();
  return useMutation({ mutationFn: (id: number) => post<AppNotification>(`/notifications/${id}/read`), onSuccess: inv });
}
export function useReadAll() {
  const inv = useInvalidate();
  return useMutation({ mutationFn: () => post<void>("/notifications/read-all"), onSuccess: inv });
}
export function useDeleteNotification() {
  const inv = useInvalidate();
  return useMutation({ mutationFn: (id: number) => del(`/notifications/${id}`), onSuccess: inv });
}

export interface SearchHit { id?: number | string; title: string; subtitle?: string; href: string }
export interface SearchResults { query: string; pages: SearchHit[]; requests: SearchHit[]; listings: SearchHit[]; complaints: SearchHit[]; help: SearchHit[] }
export const searchAll = (q: string, signal?: AbortSignal) => api<SearchResults>(`/search${qs({ q })}`, { signal });

export const timeAgo = (iso: string): string => {
  const s = Math.max(0, (Date.now() - new Date(iso.endsWith("Z") ? iso : iso + "Z").getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};
