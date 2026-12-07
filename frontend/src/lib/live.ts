/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { isDemoToken, useAuth } from "@/stores/auth-store";

/** Server-backed queries only run for real (non-demo) sessions; the demo profile has no backend account. */
export function useLive() {
  const token = useAuth((s) => s.token);
  return { enabled: !!token && !isDemoToken(token), token };
}
