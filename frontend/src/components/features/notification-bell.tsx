/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { timeAgo, useMarkRead, useNotifications, useReadAll, useUnreadCount, type AppNotification } from "@/lib/notifications";
import { cn } from "@/lib/utils";

/** Bell with unread badge. Count polls every 30 s (paused while the tab is hidden); the list loads only when opened. */
export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const count = useUnreadCount().data?.count ?? 0;
  const list = useNotifications({ limit: 8, enabled: open });
  const markRead = useMarkRead();
  const readAll = useReadAll();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const openItem = (n: AppNotification) => {
    if (!n.read) markRead.mutate(n.id);
    setOpen(false);
    if (n.href) router.push(n.href);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open}
        aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
        className="focus-ring glass relative grid h-11 w-11 place-items-center rounded-full text-ink-1 hover:bg-fg/10"
      >
        <Bell className="h-5 w-5" aria-hidden />
        {count > 0 && (
          <span aria-hidden className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-bold leading-none text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label="Notifications" className="glass-strong fixed inset-x-3 top-[72px] z-50 rounded-2xl p-2 shadow-float sm:absolute sm:inset-x-auto sm:right-0 sm:top-14 sm:w-96">
          <div className="flex items-center justify-between px-3 py-2">
            <p className="text-sm font-semibold">Notifications</p>
            <button type="button" onClick={() => readAll.mutate()} disabled={count === 0 || readAll.isPending} className="focus-ring inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-secondary disabled:text-ink-3">
              <CheckCheck className="h-4 w-4" aria-hidden />Mark all read
            </button>
          </div>
          <div className="max-h-[60vh] overflow-y-auto overscroll-contain">
            {list.isLoading && <p className="px-3 py-6 text-center text-sm text-ink-3" role="status">Loading…</p>}
            {list.isError && <p className="px-3 py-6 text-center text-sm text-danger-text" role="alert">Couldn’t load notifications.</p>}
            {list.data && list.data.length === 0 && <p className="px-3 py-8 text-center text-sm text-ink-3">You’re all caught up.</p>}
            <ul>
              {list.data?.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => openItem(n)} className={cn("focus-ring flex w-full gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-fg/10", !n.read && "bg-primary/10")}>
                    <span aria-hidden className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-secondary")} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</span>
                      {n.body && <span className="line-clamp-2 block text-xs text-ink-3">{n.body}</span>}
                      <span className="block text-xs text-ink-3">{timeAgo(n.created_at)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <Link href="/notifications" onClick={() => setOpen(false)} className="focus-ring mt-1 flex min-h-11 items-center justify-center rounded-xl text-sm font-semibold text-secondary hover:bg-fg/10">View all notifications</Link>
        </div>
      )}
    </div>
  );
}
