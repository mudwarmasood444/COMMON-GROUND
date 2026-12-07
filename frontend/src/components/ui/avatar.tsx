/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import { cn, initials } from "@/lib/utils";

const palette = ["bg-grad-brand", "bg-grad-indigo-purple", "bg-grad-emerald-blue"];

export function Avatar({ name, size = 44, className }: { name: string; size?: number; className?: string }) {
  const tone = palette[name.length % palette.length];
  return (
    <div
      role="img"
      aria-label={name}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className={cn("grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-fg/20", tone, className)}
    >
      {initials(name)}
    </div>
  );
}
