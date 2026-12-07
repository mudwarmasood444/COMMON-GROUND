/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import { cn } from "@/lib/utils";

/** Consistent page title block: eyebrow-free, wraps cleanly on 360 px phones, actions drop under the title. */
export function PageHeader({ title, subtitle, actions, eyebrow, className }: {
  title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; eyebrow?: React.ReactNode; className?: string;
}) {
  return (
    <header className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="break-words text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}
