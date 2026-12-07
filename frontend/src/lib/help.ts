/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface HelpArticle { id: string; category: string; href: string; question: string; answer: string }
export interface HelpData { categories: { id: string; label: string }[]; articles: HelpArticle[] }

/** GET /help is public on the server, so it works for any session (including demo). */
export function useHelp() {
  return useQuery({ queryKey: ["help"], queryFn: () => api<HelpData>("/help"), staleTime: 3_600_000 });
}
