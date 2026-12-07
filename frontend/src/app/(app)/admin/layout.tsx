/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { useAuth } from "@/stores/auth-store";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin", label: "Overview", admin: false }, { href: "/admin/users", label: "Users", admin: true },
  { href: "/admin/community", label: "Community", admin: false }, { href: "/admin/marketplace", label: "Marketplace", admin: false },
  { href: "/admin/civic", label: "Civic", admin: false }, { href: "/admin/contacts", label: "Contacts", admin: true }, { href: "/admin/audit", label: "Audit log", admin: true },
];

/** UI guard only. Every /admin API re-checks the role on the server, so editing this client code grants nothing. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const role = useAuth((s) => s.user?.role);
  const path = usePathname();
  const staff = role === "admin" || role === "moderator";
  if (!staff) {
    return (
      <EmptyState icon={ShieldAlert} title="Access denied" action={<Link href="/dashboard" className="focus-ring rounded font-semibold text-secondary underline">Back to dashboard</Link>}>
        The administration area is only for CommonGround staff. If you think you should have access, ask an administrator to change your role.
      </EmptyState>
    );
  }
  return (
    <div className="space-y-6">
      <nav aria-label="Administration" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {TABS.filter((t) => !t.admin || role === "admin").map((t) => {
          const on = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
          return <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={cn("focus-ring inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium", on ? "bg-primary/20 text-ink-1" : "glass text-ink-2")}>{t.label}</Link>;
        })}
      </nav>
      {children}
    </div>
  );
}
