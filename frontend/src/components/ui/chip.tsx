/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { cn } from "@/lib/utils";

export function Chip({
  children, active, onClick, className,
}: { children: React.ReactNode; active?: boolean; onClick?: () => void; className?: string }) {
  const Tag = onClick ? "button" : "span";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      aria-pressed={onClick ? !!active : undefined}
      onClick={onClick}
      className={cn(
        "focus-ring inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium transition",
        onClick && "min-h-10 px-4 text-sm",
        active ? "border-secondary bg-secondary/20 text-ink-1" : "border-fg/15 bg-fg/5 text-ink-2 hover:bg-fg/10",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
