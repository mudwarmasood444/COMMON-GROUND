/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, ChevronsLeft, ChevronsRight, Coins, LogOut, Menu, Network, X } from "lucide-react";
import { isActive, navGroupsFor } from "./nav-items";
import { cn } from "@/lib/utils";
import { useAuth } from "@/stores/auth-store";
import { useUi } from "@/stores/ui-store";
import { Avatar } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { GlobalSearch } from "@/components/features/global-search";
import { NotificationBell } from "@/components/features/notification-bell";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/dashboard" aria-label="CommonGround home" className="focus-ring flex items-center gap-2.5 rounded-xl">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-grad-brand text-white shadow-glow">
        <Network className="h-5 w-5" aria-hidden />
      </span>
      {!compact && <span className="font-display text-lg font-extrabold tracking-tight">COMMON<span className="text-gradient">GROUND</span></span>}
    </Link>
  );
}

/** Shared by the desktop sidebar and the mobile drawer. */
function NavList({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  const closed = useUi((s) => s.closedGroups);
  const toggleGroup = useUi((s) => s.toggleGroup);
  const reduce = useReducedMotion();
  const role = useAuth((s) => s.user?.role);
  const groups = navGroupsFor(role);

  return (
    <nav aria-label="Primary" className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-4">
      {groups.map((g) => {
        const single = g.items.length === 1;
        const open = collapsed || single || !closed.includes(g.id) || g.items.some((i) => isActive(path, i.href));
        const panelId = `nav-group-${g.id}`;
        return (
          <div key={g.id}>
            {!collapsed && !single && (
              <button
                type="button"
                onClick={() => toggleGroup(g.id)}
                aria-expanded={open}
                aria-controls={panelId}
                className="focus-ring mb-1 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-3 hover:text-ink-1"
              >
                {g.label}
                <ChevronDown className={cn("h-4 w-4 transition-transform", !open && "-rotate-90")} aria-hidden />
              </button>
            )}
            {collapsed && !single && <div aria-hidden className="mx-3 mb-2 h-px bg-fg/10" />}
            <AnimatePresence initial={false}>
              {open && (
                <motion.ul
                  id={panelId}
                  initial={reduce ? false : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-1 overflow-hidden"
                >
                  {g.items.map(({ href, label, icon: Icon }) => {
                    const active = isActive(path, href);
                    return (
                      <li key={href}>
                        <Link
                          href={href}
                          onClick={onNavigate}
                          aria-current={active ? "page" : undefined}
                          title={collapsed ? label : undefined}
                          className={cn(
                            "focus-ring group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors",
                            collapsed && "justify-center",
                            active ? "bg-primary/15 text-ink-1 shadow-[inset_0_0_0_1px_rgb(var(--c-primary)/0.25)]" : "text-ink-2 hover:bg-fg/5 hover:text-ink-1",
                          )}
                        >
                          {active && <span aria-hidden className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-secondary" />}
                          <Icon className={cn("h-5 w-5 shrink-0 transition-transform group-hover:scale-110", active ? "text-secondary" : "text-ink-3 group-hover:text-ink-1")} aria-hidden />
                          {collapsed ? <span className="sr-only">{label}</span> : <span>{label}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </nav>
  );
}

/** Desktop collapsible sidebar. */
export function Sidebar() {
  const collapsed = useUi((s) => s.sidebarCollapsed);
  const toggle = useUi((s) => s.toggleSidebar);
  return (
    <aside
      aria-label="Sidebar"
      className={cn("fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-fg/10 bg-sidebar transition-[width] duration-200 md:flex", collapsed ? "w-[84px]" : "w-[264px]")} data-nav="sidebar"
    >
      <div className={cn("flex h-16 items-center px-4", collapsed && "justify-center")}><Logo compact={collapsed} /></div>
      <NavList collapsed={collapsed} />
      <div className="border-t border-fg/10 p-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-pressed={collapsed}
          className="focus-ring flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm text-ink-3 hover:bg-fg/5 hover:text-ink-1"
        >
          {collapsed ? <ChevronsRight className="h-5 w-5" aria-hidden /> : <><ChevronsLeft className="h-5 w-5" aria-hidden />Collapse</>}
        </button>
      </div>
    </aside>
  );
}

/** Slide-in navigation for phones/tablets: Escape closes, focus moves in and returns, background scroll locked. */
function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && ref.current) { // keep focus inside the dialog
        const f = ref.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled])");
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prevOverflow; prev?.focus?.(); };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/60" aria-hidden />
          <motion.div
            ref={ref} role="dialog" aria-modal="true" aria-label="Navigation menu"
            initial={reduce ? { opacity: 0 } : { x: "-100%" }} animate={reduce ? { opacity: 1 } : { x: 0 }} exit={reduce ? { opacity: 0 } : { x: "-100%" }}
            transition={{ type: "tween", duration: 0.22 }}
            className="absolute inset-y-0 left-0 flex w-[300px] max-w-[85vw] flex-col bg-sidebar shadow-float"
          >
            <div className="flex h-16 items-center justify-between px-4">
              <Logo />
              <button type="button" onClick={onClose} aria-label="Close menu" className="focus-ring grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-fg/10"><X className="h-5 w-5" aria-hidden /></button>
            </div>
            <NavList onNavigate={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Top bar: mobile menu + logo on phones; credits, theme toggle and account menu everywhere. */
export function Topbar() {
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const router = useRouter();
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [menu]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-fg/10 bg-bg/85 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between gap-3 px-4 md:px-8">
          <div className="flex items-center gap-2 md:hidden">
            <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" aria-haspopup="dialog" className="focus-ring grid h-11 w-11 place-items-center rounded-full text-ink-1 hover:bg-fg/10"><Menu className="h-6 w-6" aria-hidden /></button>
            <Logo compact />
          </div>
          <div className="ml-auto min-w-0 md:ml-0 md:flex-1"><GlobalSearch /></div>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <NotificationBell />
            <Link href="/wallet" aria-label={`${user?.credits ?? 0} credits, open wallet`} className="focus-ring glass-flat flex h-11 items-center gap-2 rounded-full px-3 text-sm sm:px-4">
              <Coins className="h-4 w-4 text-accent" aria-hidden /><span className="font-semibold tabular-nums">{user?.credits ?? 0}</span>
            </Link>
            <ThemeToggle />
            <div className="relative" ref={menuRef}>
              <button type="button" onClick={() => setMenu((m) => !m)} aria-haspopup="menu" aria-expanded={menu} aria-label="Account menu" className="focus-ring rounded-full">
                <Avatar name={user?.name ?? "Guest"} size={44} />
              </button>
              {menu && (
                <div role="menu" className="glass-strong absolute right-0 top-14 z-50 w-56 rounded-2xl p-2 shadow-float">
                  <p className="truncate px-3 py-2 text-sm font-semibold">{user?.name ?? "Guest"}</p>
                  {user && user.role !== "user" && <p className="px-3 pb-1 text-xs capitalize text-secondary">{user.role}</p>}
                  <Link role="menuitem" href="/profile" onClick={() => setMenu(false)} className="focus-ring flex min-h-11 items-center rounded-xl px-3 text-sm hover:bg-fg/10">Profile</Link>
                  <Link role="menuitem" href="/help" onClick={() => setMenu(false)} className="focus-ring flex min-h-11 items-center rounded-xl px-3 text-sm hover:bg-fg/10">Help Center</Link>
                  {(user?.role === "admin" || user?.role === "moderator") && (
                    <Link role="menuitem" href="/admin" onClick={() => setMenu(false)} className="focus-ring flex min-h-11 items-center rounded-xl px-3 text-sm hover:bg-fg/10">Administration</Link>
                  )}
                  <button role="menuitem" type="button" onClick={() => { setMenu(false); logout(); router.push("/login"); }} className="focus-ring flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm text-danger-text hover:bg-danger/10"><LogOut className="h-4 w-4" aria-hidden />Log out</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      <MobileDrawer open={drawer} onClose={() => setDrawer(false)} />
    </>
  );
}
