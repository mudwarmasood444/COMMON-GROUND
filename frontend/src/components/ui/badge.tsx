/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import { cn } from "@/lib/utils";

const tones = {
  neutral: "border-fg/15 bg-fg/5 text-ink-2",
  success: "border-accent/40 bg-accent/10 text-accent",
  warn: "border-warn/40 bg-warn/10 text-warn-text",
  danger: "border-danger/40 bg-danger/10 text-danger-text",
  info: "border-secondary/40 bg-secondary/10 text-secondary",
};

/** Status pill. Always carries text (never colour alone). */
export function Badge({ tone = "neutral", children, className }: { tone?: keyof typeof tones; children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>{children}</span>;
}
