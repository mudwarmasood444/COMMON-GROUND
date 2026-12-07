/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "success" | "error" | "warn" | "info";
export interface ToastInput { title: string; body?: string; tone?: Tone; durationMs?: number }
interface Toast extends ToastInput { id: number }
interface Ctx { push: (t: ToastInput) => void }

const ToastCtx = createContext<Ctx>({ push: () => {} });
/** const { push } = useToast(); push({ title: "Saved", tone: "success" }) */
export const useToast = () => useContext(ToastCtx);

const icons = { success: CheckCircle2, error: XCircle, warn: AlertTriangle, info: Info };
const tones = { success: "text-accent", error: "text-danger-text", warn: "text-warn-text", info: "text-secondary" };

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const next = useRef(1);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    setItems((x) => x.filter((t) => t.id !== id));
    const h = timers.current.get(id);
    if (h) { window.clearTimeout(h); timers.current.delete(id); }
  }, []);

  const push = useCallback((t: ToastInput) => {
    const id = next.current++;
    setItems((x) => [...x.slice(-3), { ...t, id }]);
    timers.current.set(id, window.setTimeout(() => dismiss(id), t.durationMs ?? (t.tone === "error" ? 7000 : 4500)));
  }, [dismiss]);

  useEffect(() => { const m = timers.current; return () => { m.forEach((h) => window.clearTimeout(h)); m.clear(); }; }, []);
  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastCtx.Provider value={value}>
      {children}
      {/* polite live region: screen readers announce new toasts without stealing focus */}
      <div aria-live="polite" aria-atomic="false" className="pointer-events-none fixed inset-x-3 bottom-24 z-[80] flex flex-col items-center gap-2 md:inset-x-auto md:bottom-6 md:right-6 md:items-end">
        {items.map((t) => {
          const tone = t.tone ?? "info"; const Icon = icons[tone];
          return (
            <div key={t.id} role={tone === "error" ? "alert" : "status"} className="glass-strong pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl p-4 shadow-float">
              <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", tones[tone])} aria-hidden />
              <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{t.title}</p>{t.body && <p className="mt-0.5 text-sm text-ink-2">{t.body}</p>}</div>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss notification" className="focus-ring -m-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-3 hover:text-ink-1"><X className="h-4 w-4" aria-hidden /></button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}
