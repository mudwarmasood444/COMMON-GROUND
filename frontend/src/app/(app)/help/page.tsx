/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StateCard } from "@/components/ui/demo-badge";
import { useHelp } from "@/lib/help";
import { cn } from "@/lib/utils";

export default function HelpPage() {
  const { data, isLoading, isError, error, refetch } = useHelp();
  const [cat, setCat] = useState("all");
  const [term, setTerm] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  // Deep links: /help#civic-track opens that answer and scrolls to it.
  useEffect(() => {
    const apply = () => {
      const id = window.location.hash.slice(1);
      if (!id) return;
      setOpenId(id); setCat("all"); setTerm("");
      window.setTimeout(() => document.getElementById(`faq-${id}`)?.scrollIntoView({ block: "center" }), 50);
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [data]);

  const shown = useMemo(() => {
    const t = term.trim().toLowerCase();
    return (data?.articles ?? []).filter((a) => (cat === "all" || a.category === cat) && (!t || a.question.toLowerCase().includes(t) || a.answer.toLowerCase().includes(t)));
  }, [data, cat, term]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Help Center" subtitle="Answers about CommonGround, LOLEX and Nellore Civic." />

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
        <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search help…" aria-label="Search help articles" className="field pl-11" />
      </div>

      {data && (
        <div role="tablist" aria-label="Help categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {[{ id: "all", label: "All" }, ...data.categories].map((c) => (
            <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}
              className={cn("focus-ring min-h-11 shrink-0 rounded-full px-4 text-sm font-medium", cat === c.id ? "bg-primary/20 text-ink-1" : "glass text-ink-2")}>{c.label}</button>
          ))}
        </div>
      )}

      {isLoading && <div className="space-y-3" role="status" aria-label="Loading help">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>}
      {isError && <StateCard tone="error" title="Couldn’t load the Help Center">{error instanceof Error ? error.message : "Please try again."}<div className="mt-4"><Button size="sm" onClick={() => void refetch()}>Try again</Button></div></StateCard>}
      {data && shown.length === 0 && <EmptyState icon={Search} title="No matching articles">Try different words, or ask LOLA using the assistant button.</EmptyState>}

      <div className="space-y-3">
        {shown.map((a) => {
          const open = openId === a.id;
          return (
            <section key={a.id} id={`faq-${a.id}`} className="glass rounded-2xl">
              <h2>
                <button type="button" aria-expanded={open} aria-controls={`faq-body-${a.id}`} onClick={() => setOpenId(open ? null : a.id)}
                  className="focus-ring flex min-h-14 w-full items-center justify-between gap-4 rounded-2xl px-5 py-3 text-left text-base font-semibold">
                  {a.question}
                  <ChevronDown className={cn("h-5 w-5 shrink-0 text-ink-3 transition-transform", open && "rotate-180")} aria-hidden />
                </button>
              </h2>
              {open && (
                <div id={`faq-body-${a.id}`} className="space-y-3 px-5 pb-5 text-sm text-ink-2">
                  <p>{a.answer}</p>
                  <Link href={a.href} className="focus-ring inline-block rounded font-semibold text-secondary underline">Go there</Link>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <aside className="glass flex gap-3 rounded-2xl p-5 text-sm text-ink-2" aria-label="Tip">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
        <p><b className="text-ink-1">Tip:</b> the LOLA assistant (bottom-right) answers questions in English or Telugu and can open pages for you. It can’t post listings, file complaints or change anything on your behalf.</p>
      </aside>
      <aside className="rounded-2xl border border-fg/10 p-5 text-sm text-ink-3" aria-label="Limitations">
        <p><b className="text-ink-2">Good to know:</b> CommonGround is a community platform, not a government service and not a payment provider. There is no municipal system integration and no support chat or phone line in this version. For emergencies, contact the local emergency services directly.</p>
      </aside>
    </div>
  );
}
