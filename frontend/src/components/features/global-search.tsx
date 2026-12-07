/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { searchAll, type SearchHit, type SearchResults } from "@/lib/notifications";
import { cn } from "@/lib/utils";

const GROUPS: { key: Exclude<keyof SearchResults, "query">; label: string }[] = [
  { key: "pages", label: "Pages" }, { key: "requests", label: "Help requests" }, { key: "listings", label: "LOLEX listings" },
  { key: "complaints", label: "Civic complaints" }, { key: "help", label: "Help Center" },
];

/** Top-bar search button + Ctrl/Cmd+K command palette. Results only contain what the signed-in user may see (server-side). */
export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<SearchResults | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [errMsg, setErrMsg] = useState("");
  const [active, setActive] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const close = useCallback(() => { setOpen(false); opener.current?.focus?.(); }, []);
  const show = useCallback(() => { opener.current = document.activeElement as HTMLElement | null; setOpen(true); }, []);

  // Ctrl/Cmd + K toggles the palette from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => { if (!o) opener.current = document.activeElement as HTMLElement | null; return !o; }); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Debounced search; a newer keystroke aborts the stale request.
  useEffect(() => {
    if (!open) return;
    const term = q.trim();
    if (term.length < 2) { setRes(null); setState("idle"); return; }
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      setState("loading");
      try { setRes(await searchAll(term, ctrl.signal)); setState("idle"); setActive(0); }
      catch (e) {
        if (ctrl.signal.aborted) return;
        setErrMsg(e instanceof Error ? e.message : "Search failed"); setState("error");
      }
    }, 250);
    return () => { window.clearTimeout(t); ctrl.abort(); };
  }, [q, open]);

  useEffect(() => { if (open) { setQ(""); setRes(null); setState("idle"); setActive(0); window.setTimeout(() => inputRef.current?.focus(), 0); } }, [open]);

  const flat = useMemo(() => (res ? GROUPS.flatMap((g) => (res[g.key] as SearchHit[]).map((h) => ({ ...h, group: g.label }))) : []), [res]);

  const go = (href: string) => { setOpen(false); router.push(href); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "ArrowDown" && flat.length) { e.preventDefault(); setActive((a) => (a + 1) % flat.length); }
    else if (e.key === "ArrowUp" && flat.length) { e.preventDefault(); setActive((a) => (a - 1 + flat.length) % flat.length); }
    else if (e.key === "Enter" && flat[active]) { e.preventDefault(); go(flat[active].href); }
    else if (e.key === "Tab" && dialogRef.current) { // focus trap
      const f = dialogRef.current.querySelectorAll<HTMLElement>("input,button:not([disabled])");
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };

  useEffect(() => { document.getElementById(`gs-opt-${active}`)?.scrollIntoView({ block: "nearest" }); }, [active]);

  let idx = -1;
  return (
    <>
      <button type="button" onClick={show} aria-label="Search (Ctrl+K)" aria-haspopup="dialog" className="focus-ring glass flex h-11 items-center gap-2 rounded-full px-3.5 text-sm text-ink-2 hover:bg-fg/10 sm:px-4">
        <Search className="h-4 w-4" aria-hidden />
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden rounded border border-fg/20 px-1.5 text-[11px] text-ink-3 lg:inline">Ctrl K</kbd>
      </button>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center p-3 pt-[8vh] sm:p-6 sm:pt-[12vh]" onKeyDown={onKeyDown}>
          <div className="absolute inset-0 bg-black/60" onClick={close} aria-hidden />
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Search CommonGround" className="glass-strong relative flex max-h-[78vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl shadow-float">
            <div className="flex items-center gap-3 border-b border-fg/10 px-4">
              <Search className="h-5 w-5 shrink-0 text-ink-3" aria-hidden />
              <input
                ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} type="search" autoComplete="off" spellCheck={false}
                placeholder="Search requests, listings, complaints, help…" aria-label="Search" role="combobox" aria-expanded aria-controls="gs-list"
                aria-activedescendant={flat[active] ? `gs-opt-${active}` : undefined}
                className="h-14 w-full bg-transparent text-base text-ink-1 outline-none placeholder:text-ink-3"
              />
              <button type="button" onClick={close} aria-label="Close search" className="focus-ring grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-fg/10"><X className="h-5 w-5" aria-hidden /></button>
            </div>
            <div id="gs-list" role="listbox" aria-label="Search results" className="overflow-y-auto overscroll-contain p-2">
              {q.trim().length < 2 && <p className="px-3 py-8 text-center text-sm text-ink-3">Type at least 2 characters.</p>}
              {state === "loading" && <p className="px-3 py-6 text-center text-sm text-ink-3" role="status">Searching…</p>}
              {state === "error" && <p className="px-3 py-6 text-center text-sm text-danger-text" role="alert">{errMsg}</p>}
              {state === "idle" && res && flat.length === 0 && q.trim().length >= 2 && <p className="px-3 py-8 text-center text-sm text-ink-3">No results for “{res.query}”.</p>}
              {state !== "error" && res && GROUPS.map((g) => {
                const hits = res[g.key] as SearchHit[];
                if (!hits.length) return null;
                return (
                  <div key={g.key} role="group" aria-label={g.label} className="mb-2">
                    <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-3">{g.label}</p>
                    {hits.map((h) => {
                      idx += 1; const i = idx;
                      return (
                        <div key={`${g.key}-${h.href}-${i}`} id={`gs-opt-${i}`} role="option" aria-selected={i === active} tabIndex={-1}
                          onMouseMove={() => setActive(i)} onClick={() => go(h.href)}
                          className={cn("flex min-h-11 cursor-pointer flex-col justify-center rounded-xl px-3 py-2", i === active ? "bg-primary/15" : "hover:bg-fg/5")}>
                          <span className="truncate text-sm font-medium">{h.title}</span>
                          {h.subtitle && <span className="truncate text-xs text-ink-3">{h.subtitle}</span>}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <p className="hidden border-t border-fg/10 px-4 py-2 text-xs text-ink-3 sm:block">↑↓ to move · Enter to open · Esc to close</p>
          </div>
        </div>
      )}
    </>
  );
}
