/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import Link from "next/link";
import { FlaskConical } from "lucide-react";

/** Small label for sample/illustrative content so it is never mistaken for real activity. */
export function DemoBadge({ children = "Demo data" }: { children?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-warn/40 bg-warn/10 px-2.5 py-0.5 text-xs font-medium text-warn-text">
      <FlaskConical className="h-3 w-3" aria-hidden />{children}
    </span>
  );
}

/** Banner shown on pages that need a real account when the visitor is in demo mode. */
export function DemoNotice({ children }: { children?: React.ReactNode }) {
  return (
    <div role="note" className="flex flex-wrap items-center gap-3 rounded-2xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm text-warn-text">
      <DemoBadge />
      <span>{children ?? "You’re using the demo profile. Sample content is shown and nothing is saved."}</span>
      <Link href="/register" className="focus-ring ml-auto rounded font-semibold underline">Create a real account</Link>
    </div>
  );
}

/** Honest empty / error states shared by data pages. */
export function StateCard({ title, children, tone = "info" }: { title: string; children?: React.ReactNode; tone?: "info" | "error" }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`glass-flat rounded-3xl p-8 text-center ${tone === "error" ? "border-danger/40" : ""}`}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <div className="mt-2 text-sm text-ink-3">{children}</div>}
    </div>
  );
}
