/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, navItems } from "./nav-items";
import { cn } from "@/lib/utils";

const SHORT: Record<string, string> = { "/lolex": "LOLEX", "/civic": "Civic" };

/** Native-app style bottom navigation for phones. Five destinations; everything else is in the menu drawer. */
export function BottomNav() {
  const path = usePathname();
  const items = navItems.filter((i) => i.mobile);
  return (
    <nav aria-label="Primary mobile" className="glass-strong fixed inset-x-3 bottom-3 z-50 rounded-3xl md:hidden" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(path, href) || (href === "/lolex" && path.startsWith("/lolex")) || (href === "/civic" && path.startsWith("/civic"));
          return (
            <li key={href} className="min-w-0">
              <Link href={href} aria-current={active ? "page" : undefined} className="focus-ring relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-2">
                <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-colors", active && "bg-primary/20")}>
                  <Icon className={cn("h-5 w-5", active ? "text-secondary" : "text-ink-3")} aria-hidden />
                </span>
                <span className={cn("max-w-full truncate text-[11px] leading-tight", active ? "font-semibold text-ink-1" : "text-ink-3")}>{SHORT[href] ?? label.split(" ")[0]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
