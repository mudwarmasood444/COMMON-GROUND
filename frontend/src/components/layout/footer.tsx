/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-fg/10 px-4 py-8 text-sm text-ink-3 md:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} COMMONGROUND · Designed &amp; built by <span className="text-ink-1">Shaik Mudwar Masood</span>. All rights reserved.
        </p>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/help" className="focus-ring rounded transition-colors hover:text-ink-1">Help Center</Link>
          <a href="mailto:mudwarmasood20@gmail.com" className="focus-ring rounded transition-colors hover:text-ink-1">Contact</a>
          <a href="https://www.linkedin.com/in/shaik-mudwar-masood-470779353" target="_blank" rel="noopener noreferrer" className="focus-ring rounded transition-colors hover:text-ink-1">LinkedIn</a>
        </nav>
      </div>
    </footer>
  );
}
