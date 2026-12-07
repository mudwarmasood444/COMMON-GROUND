/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import { cn } from "@/lib/utils";

/** Loading placeholder. The shimmer is CSS-only and is disabled for reduced motion (globals.css). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton h-4 w-full", className)} />;
}
