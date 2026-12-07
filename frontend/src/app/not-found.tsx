/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <div className="glass-flat max-w-md rounded-3xl p-8 text-center">
        <h1 className="text-2xl font-bold">Page not found</h1>
        <p className="mt-2 text-sm text-ink-3">That page doesn’t exist.</p>
        <Link href="/dashboard" className="focus-ring mt-6 inline-flex h-12 items-center rounded-2xl bg-grad-brand px-6 text-white text-sm font-semibold">Go to dashboard</Link>
      </div>
    </div>
  );
}
