/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { DemoNotice, StateCard } from "@/components/ui/demo-badge";
import { timeAgo, useDeleteNotification, useMarkRead, useNotifications, useReadAll, type AppNotification } from "@/lib/notifications";
import { useIsDemo } from "@/stores/auth-store";
import { cn } from "@/lib/utils";

export default function NotificationsPage() {
  const demo = useIsDemo();
  const router = useRouter();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const q = useNotifications({ limit: 100, unreadOnly });
  const markRead = useMarkRead();
  const readAll = useReadAll();
  const remove = useDeleteNotification();

  const open = (n: AppNotification) => { if (!n.read) markRead.mutate(n.id); if (n.href) router.push(n.href); };
  const unread = q.data?.filter((n) => !n.read).length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications" subtitle="Updates about your requests, marketplace enquiries and civic complaints."
        actions={!demo && (
          <Button variant="outline" size="sm" onClick={() => readAll.mutate()} loading={readAll.isPending} disabled={unread === 0}>
            <CheckCheck className="h-4 w-4" aria-hidden />Mark all read
          </Button>
        )}
      />
      {demo ? (
        <DemoNotice>Notifications are stored on the server, so they need a real account.</DemoNotice>
      ) : (
        <>
          <div role="tablist" aria-label="Filter notifications" className="flex gap-2">
            {[{ v: false, l: "All" }, { v: true, l: "Unread" }].map((t) => (
              <button key={t.l} role="tab" aria-selected={unreadOnly === t.v} onClick={() => setUnreadOnly(t.v)}
                className={cn("focus-ring min-h-11 rounded-full px-5 text-sm font-medium", unreadOnly === t.v ? "bg-primary/20 text-ink-1" : "glass text-ink-2")}>{t.l}</button>
            ))}
          </div>
          {q.isLoading && <div className="space-y-3" role="status" aria-label="Loading notifications">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>}
          {q.isError && <StateCard tone="error" title="Couldn’t load notifications">{q.error instanceof Error ? q.error.message : "Please try again."}<div className="mt-4"><Button size="sm" onClick={() => void q.refetch()}>Try again</Button></div></StateCard>}
          {q.data && q.data.length === 0 && (
            <EmptyState icon={Bell} title={unreadOnly ? "No unread notifications" : "No notifications yet"}
              action={<Link href="/explore" className="focus-ring rounded font-semibold text-secondary underline">Explore requests</Link>}>
              You’ll be notified when someone accepts your request, replies to a marketplace enquiry, or staff update a civic complaint.
            </EmptyState>
          )}
          <ul className="space-y-3">
            {q.data?.map((n) => (
              <li key={n.id} className={cn("glass flex items-start gap-3 rounded-2xl p-4", !n.read && "border-secondary/40")}>
                <button type="button" onClick={() => open(n)} className="focus-ring min-w-0 flex-1 rounded-lg text-left">
                  <span className="flex items-center gap-2">
                    {!n.read && <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-secondary" />}
                    <span className="truncate font-semibold">{n.title}</span>
                    {!n.read && <span className="sr-only">(unread)</span>}
                  </span>
                  {n.body && <span className="mt-1 line-clamp-3 block text-sm text-ink-2">{n.body}</span>}
                  <span className="mt-1 block text-xs text-ink-3">{timeAgo(n.created_at)}</span>
                </button>
                <button type="button" onClick={() => remove.mutate(n.id)} aria-label={`Delete notification: ${n.title}`} className="focus-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-danger/10 hover:text-danger-text">
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
