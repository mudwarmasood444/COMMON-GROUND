/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Honest empty state: says what is missing and offers the next step. `icon` is a lucide icon component. */
export function EmptyState({ icon: Icon, title, children, action, className }: {
  icon?: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string;
}) {
  return (
    <div role="status" className={cn("glass-flat flex flex-col items-center rounded-3xl px-6 py-12 text-center", className)}>
      {Icon && <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-secondary"><Icon className="h-7 w-7" aria-hidden /></span>}
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <div className="mt-2 max-w-md text-sm text-ink-3">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
