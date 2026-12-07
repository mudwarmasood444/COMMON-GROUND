/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
/** Voice/chat navigation is restricted to this whitelist (mirrors backend knowledge.ROUTES / ALLOWED_HREFS). */
export const ALLOWED_ROUTES = [
  "/dashboard", "/explore", "/create", "/wallet", "/impact", "/profile", "/ripple", "/matches",
  "/lolex", "/lolex/sell", "/lolex/seller",
  "/civic", "/civic/report", "/civic/my-complaints", "/civic/map", "/civic/contacts",
  "/help", "/notifications",
] as const;

/** Also allows concrete detail pages the assistant links to from cards (e.g. a user's own complaint). */
const DETAIL_PREFIXES = ["/civic/complaints/"];

export const isAllowedRoute = (href: string): boolean =>
  (ALLOWED_ROUTES as readonly string[]).includes(href) || DETAIL_PREFIXES.some((p) => href.startsWith(p) && /^\d+$/.test(href.slice(p.length)));
