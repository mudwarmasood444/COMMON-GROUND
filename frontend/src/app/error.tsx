/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect } from "react";

/** Root-level boundary for errors outside the app shell (login, register, layout). */
export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("App error:", error); }, [error]);
  return (
    <div className="grid min-h-dvh place-items-center px-6" role="alert">
      <div className="glass-flat max-w-md rounded-3xl p-8 text-center">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-sm text-ink-3">Please try again. If it keeps happening, refresh the page.</p>
        <button onClick={reset} className="focus-ring mt-6 h-12 rounded-2xl bg-grad-brand px-6 text-white text-sm font-semibold">Try again</button>
      </div>
    </div>
  );
}
