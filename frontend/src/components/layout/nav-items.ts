/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import {
  BookOpen, Building2, Compass, FileText, Heart, Home, Inbox, LayoutDashboard, ListChecks, MapPinned, MessageSquareText, PhoneCall,
  PlusCircle, Share2, ShieldCheck, ShoppingBag, Sparkles, Store, Tag, User, Users, Wallet, Bell, ScrollText, Gavel, UsersRound, type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types";

export interface NavItem { href: string; label: string; icon: LucideIcon; mobile: boolean }
export interface NavGroup {
  id: string; label: string; items: NavItem[];
  /** Hidden from ordinary users. This only tidies the UI: every /admin API enforces the role on the server. */
  staffOnly?: boolean;
}

const item = (href: string, label: string, icon: LucideIcon, mobile = false): NavItem => ({ href, label, icon, mobile });

export const navGroups: NavGroup[] = [
  { id: "overview", label: "Overview", items: [item("/dashboard", "Dashboard", Home, true)] },
  {
    id: "community", label: "Community",
    items: [
      item("/explore", "Explore", Compass, true),
      item("/create", "Create Request", PlusCircle),
      item("/matches", "Matches", Users),
      item("/ripple", "Ripple", Share2),
    ],
  },
  {
    id: "lolex", label: "LOLEX Marketplace",
    items: [
      item("/lolex", "Browse", ShoppingBag, true),
      item("/lolex/sell", "Sell an item", Tag),
      item("/lolex/seller", "Seller dashboard", Store),
      item("/lolex/wishlist", "Wishlist", Heart),
      item("/lolex/enquiries", "My enquiries", MessageSquareText),
    ],
  },
  {
    id: "civic", label: "Nellore Civic",
    items: [
      item("/civic", "Civic home", Building2, true),
      item("/civic/report", "Report an issue", FileText),
      item("/civic/my-complaints", "My complaints", ListChecks),
      item("/civic/map", "Issue map", MapPinned),
      item("/civic/contacts", "Municipal contacts", PhoneCall),
    ],
  },
  { id: "rewards", label: "Rewards & Impact", items: [item("/wallet", "Wallet", Wallet), item("/impact", "Impact", Sparkles)] },
  {
    id: "account", label: "Account",
    items: [item("/notifications", "Notifications", Bell), item("/profile", "Profile", User, true), item("/help", "Help Center", BookOpen)],
  },
  {
    id: "admin", label: "Administration", staffOnly: true,
    items: [
      item("/admin", "Overview", LayoutDashboard),
      item("/admin/users", "Users", UsersRound),
      item("/admin/community", "Community moderation", ShieldCheck),
      item("/admin/marketplace", "Marketplace moderation", Gavel),
      item("/admin/civic", "Civic complaints", Inbox),
      item("/admin/contacts", "Contact directory", PhoneCall),
      item("/admin/audit", "Audit log", ScrollText),
    ],
  },
];

/** Groups the given role may see. Server-side authorization is separate and authoritative. */
export const navGroupsFor = (role: Role | undefined): NavGroup[] =>
  navGroups.filter((g) => !g.staffOnly || role === "admin" || role === "moderator");

/** Flat list (bottom navigation uses the items flagged `mobile`). */
export const navItems: NavItem[] = navGroups.flatMap((g) => g.items);

/** Active on the page itself or a nested route. Exact match for section roots so "/lolex" is not lit on "/lolex/sell". */
const SECTION_ROOTS = ["/lolex", "/civic", "/admin"];
export const isActive = (path: string, href: string) =>
  path === href || (!SECTION_ROOTS.includes(href) && path.startsWith(href + "/"));
