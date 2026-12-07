/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import { useEffect, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type { User } from "@/types";
import { demoUser } from "@/lib/mock-data";

export const DEMO_TOKEN = "demo-token";

/**
 * "Remember me" controls WHERE the session is stored:
 *   remember on  → localStorage   (survives closing the browser)
 *   remember off → sessionStorage (cleared when the tab/browser session ends)
 * The choice itself is a harmless flag kept in localStorage. All storage access is guarded (private mode / blocked storage).
 */
const REMEMBER_KEY = "commonground-remember";
export function setRemember(remember: boolean) {
  try { localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0"); } catch { /* storage blocked: session stays in memory only */ }
}
const sessionAwareStorage: StateStorage = {
  getItem: (name) => { try { return localStorage.getItem(name) ?? sessionStorage.getItem(name); } catch { return null; } },
  setItem: (name, value) => {
    try {
      const keepLong = localStorage.getItem(REMEMBER_KEY) !== "0";
      (keepLong ? localStorage : sessionStorage).setItem(name, value);
      (keepLong ? sessionStorage : localStorage).removeItem(name);
    } catch { /* ignore */ }
  },
  removeItem: (name) => { try { localStorage.removeItem(name); sessionStorage.removeItem(name); } catch { /* ignore */ } },
};

interface AuthState {
  token: string | null;
  user: User | null;
  /** Real sessions load the user from GET /auth/me; no user is invented here. */
  setSession: (token: string, user?: User | null) => void;
  setUser: (user: User) => void;
  demoLogin: () => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: (token, user) => set({ token, user: user ?? null }),
      setUser: (user) => set({ user }),
      demoLogin: () => set({ token: DEMO_TOKEN, user: demoUser }),
      logout: () => set({ token: null, user: null }),
    }),
    {
      name: "commonground-auth",
      version: 1,
      storage: createJSONStorage(() => sessionAwareStorage),
      partialize: (s) => ({ token: s.token, user: s.user }),
    },
  ),
);

export const isDemoToken = (t: string | null) => t === DEMO_TOKEN;
export const useIsDemo = () => useAuth((s) => s.token === DEMO_TOKEN);

/**
 * False during SSR and the first client render, true after mount. The persisted session (localStorage) is read
 * synchronously on the client, so once this is true `token` is reliable. Gating on it avoids server/client markup
 * mismatches and premature redirects to /login.
 */
export function useHydrated() {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(true), []);
  return ok;
}
