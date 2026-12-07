/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { MeshBackground } from "@/components/ui/mesh-background";
import { Sidebar, Topbar } from "@/components/layout/navbar";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Footer } from "@/components/layout/footer";
import { AssistantRoot } from "@/components/assistant/assistant-root";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { mapMe, type MeOut } from "@/lib/profile";
import { isDemoToken, useAuth, useHydrated } from "@/stores/auth-store";
import { useUi } from "@/stores/ui-store";
import { cn } from "@/lib/utils";

function Splash({ children }: { children?: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center" role="status" aria-live="polite">
      <div>
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-fg/20 border-t-secondary" aria-hidden />
        <p className="mt-4 text-sm text-ink-3">{children ?? "Loading CommonGround…"}</p>
      </div>
    </div>
  );
}

/**
 * Auth gate + shell. Route content is only rendered once the persisted session has been read (hydrated) and a token exists,
 * so a page never mounts in a half-ready state. There is deliberately NO exit animation / AnimatePresence around route content:
 * wrapping Next.js App Router children in AnimatePresence(mode="wait") can leave the page blank (frozen router context).
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const token = useAuth((s) => s.token);
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  const real = !!token && !isDemoToken(token);
  const collapsed = useUi((s) => s.sidebarCollapsed);

  useEffect(() => {
    if (hydrated && !token) router.replace("/login");
  }, [hydrated, token, router]);

  // Real accounts: load the logged-in user's own profile (demo login keeps the labelled demo profile).
  const me = useQuery({
    queryKey: ["me", token],
    queryFn: async () => { const m = await api<MeOut>("/auth/me"); useAuth.getState().setUser(mapMe(m)); return m; },
    enabled: hydrated && real,
    staleTime: 60_000,
    retry: 1,
  });

  if (!hydrated || !token) return <Splash />;

  // A real session whose profile could not be loaded: show a recoverable message, never a blank screen.
  if (real && !user) {
    if (me.isError) {
      return (
        <div className="grid min-h-dvh place-items-center px-6">
          <div className="glass-flat max-w-md rounded-3xl p-8 text-center" role="alert">
            <h1 className="text-xl font-bold">We couldn’t load your account</h1>
            <p className="mt-2 text-sm text-ink-3">{me.error instanceof Error ? me.error.message : "Please try again."}</p>
            <div className="mt-6 flex justify-center gap-3">
              <Button onClick={() => void me.refetch()} loading={me.isFetching}>Try again</Button>
              <Button variant="glass" onClick={() => useAuth.getState().logout()}>Sign out</Button>
            </div>
          </div>
        </div>
      );
    }
    return <Splash>Loading your account…</Splash>;
  }

  return (
    <>
      <MeshBackground />
      <Sidebar />
      <div className={cn("min-w-0 transition-[padding] duration-200", collapsed ? "md:pl-[84px]" : "md:pl-[264px]")}>
        <Topbar />
        <main id="main" tabIndex={-1} className="mx-auto min-h-[calc(100dvh-8rem)] min-w-0 max-w-7xl px-4 pb-32 pt-6 outline-none md:px-8 md:pb-10">
          {children}
        </main>
        <div className="hidden md:block"><Footer /></div>
      </div>
      <BottomNav />
      <AssistantRoot />
    </>
  );
}
