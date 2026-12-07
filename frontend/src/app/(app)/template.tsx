/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
/**
 * Re-mounts on every navigation and plays a CSS-only enter animation. Pure CSS means the content can never get
 * stuck invisible if JavaScript animation state goes wrong, and reduced-motion users get no animation (see globals.css).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
