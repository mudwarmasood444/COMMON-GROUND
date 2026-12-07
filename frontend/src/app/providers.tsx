/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAuth } from "@/stores/auth-store";
import { ToastProvider } from "@/components/ui/toast";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } }));

  // Never let one account's cached data appear for another: drop the cache whenever the session token changes.
  useEffect(() => {
    let prev = useAuth.getState().token;
    return useAuth.subscribe((s) => {
      if (s.token !== prev) { prev = s.token; client.clear(); }
    });
  }, [client]);

  return <QueryClientProvider client={client}><ToastProvider>{children}</ToastProvider></QueryClientProvider>;
}
