/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Route-level error boundary: a crash inside one page shows this, while the navbar and assistant keep working. */
export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Page error:", error); }, [error]);
  return (
    <div className="mx-auto max-w-lg py-16" role="alert">
      <div className="glass-flat rounded-3xl p-8 text-center">
        <h1 className="text-2xl font-bold">Something went wrong on this page</h1>
        <p className="mt-2 text-sm text-ink-3">The rest of CommonGround is still working. You can retry this page or go back to the dashboard.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={reset}>Try again</Button>
          <Link href="/dashboard" className="focus-ring glass inline-flex h-12 items-center rounded-2xl px-6 text-sm font-semibold">Dashboard</Link>
        </div>
      </div>
    </div>
  );
}
