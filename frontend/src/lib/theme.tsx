/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type ThemePref = "light" | "dark" | "system";
export type Theme = "light" | "dark";
const KEY = "cg-theme";

/** Runs in <head> before first paint so the right theme is applied with no flash. Kept dependency-free. */
export const themeInitScript = `(function(){try{var p=localStorage.getItem("${KEY}");var d=window.matchMedia("(prefers-color-scheme: dark)").matches;var t=(p==="light"||p==="dark")?p:(d?"dark":"light");document.documentElement.setAttribute("data-theme",t);document.documentElement.classList.toggle("dark",t==="dark");}catch(e){document.documentElement.setAttribute("data-theme","dark");}})();`;

interface Ctx { theme: Theme; pref: ThemePref; setPref: (p: ThemePref) => void; toggle: () => void }
const ThemeCtx = createContext<Ctx>({ theme: "dark", pref: "system", setPref: () => {}, toggle: () => {} });
export const useTheme = () => useContext(ThemeCtx);

const systemTheme = (): Theme =>
  typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

function apply(t: Theme, animate: boolean) {
  const el = document.documentElement;
  if (animate) {
    el.classList.add("theme-switching");
    window.setTimeout(() => el.classList.remove("theme-switching"), 350);
  }
  el.setAttribute("data-theme", t);
  el.classList.toggle("dark", t === "dark");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#080B12" : "#F5F7FC");
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>("system");
  const [theme, setTheme] = useState<Theme>("dark");

  // Read the saved preference after mount (the init script already painted the right theme).
  useEffect(() => {
    let saved: ThemePref = "system";
    try { const v = localStorage.getItem(KEY); if (v === "light" || v === "dark") saved = v; } catch { /* storage blocked: stay on system */ }
    setPrefState(saved);
    setTheme(saved === "system" ? systemTheme() : saved);
  }, []);

  // Follow OS changes while the preference is "system".
  useEffect(() => {
    if (pref !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => { const t = mq.matches ? "dark" : "light"; setTheme(t); apply(t, true); };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [pref]);

  const setPref = useCallback((p: ThemePref) => {
    const t = p === "system" ? systemTheme() : p;
    setPrefState(p); setTheme(t); apply(t, true);
    try { if (p === "system") localStorage.removeItem(KEY); else localStorage.setItem(KEY, p); } catch { /* ignore */ }
  }, []);

  const toggle = useCallback(() => setPref(theme === "dark" ? "light" : "dark"), [theme, setPref]);
  const value = useMemo(() => ({ theme, pref, setPref, toggle }), [theme, pref, setPref, toggle]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
