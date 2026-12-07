/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { ArrowDownLeft, ArrowUpRight, Coins } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { GlassCard } from "@/components/ui/glass-card";
import { AreaChart } from "@/components/ui/area-chart";
import { DemoBadge, DemoNotice, StateCard } from "@/components/ui/demo-badge";
import { transactions as demoTx } from "@/lib/mock-data";
import { useTransactions, useWallet } from "@/lib/queries";
import { useAuth, useIsDemo } from "@/stores/auth-store";

interface Row { id: string | number; label: string; amount: number; date: string }

const fmtDate = (iso: string) => new Date(iso.endsWith("Z") || /[+-]\d\d:?\d\d$/.test(iso) ? iso : iso + "Z").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function Wallet() {
  const demo = useIsDemo();
  const userCredits = useAuth((s) => s.user?.credits ?? 0);
  const wallet = useWallet();
  const txq = useTransactions();

  const rows: Row[] = demo
    ? demoTx.map((t) => ({ id: t.id, label: t.label, amount: t.amount, date: t.date }))
    : (txq.data ?? []).map((t) => ({ id: t.id, label: t.label, amount: t.amount, date: fmtDate(t.created_at) }));

  const balance = demo ? userCredits : wallet.data?.balance;
  const earned = demo ? rows.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0) : wallet.data?.earned ?? 0;
  const spent = demo ? -rows.filter((t) => t.amount < 0).reduce((a, t) => a + t.amount, 0) : wallet.data?.spent ?? 0;

  // Real balance history: running total over actual transactions (oldest → newest).
  const history = !demo && txq.data ? [...txq.data].reverse().reduce<number[]>((acc, t) => [...acc, (acc.at(-1) ?? 0) + t.amount], []) : [];
  const loading = !demo && (wallet.isLoading || txq.isLoading);
  const error = !demo && (wallet.error || txq.error);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Wallet" title="Your community credits" subtitle="Credits move only when a requester confirms a task is complete." />
      {demo && <DemoNotice>Balance and transactions below are sample data.</DemoNotice>}
      {error && <StateCard tone="error" title="Couldn’t load your wallet">{error instanceof Error ? error.message : ""}</StateCard>}

      <GlassCard glow="blue" className="relative overflow-hidden">
        <div aria-hidden className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-secondary/30 blur-3xl" />
        <p className="text-sm text-ink-2">Available balance</p>
        <p className="mt-2 text-5xl font-extrabold tabular-nums sm:text-6xl">{loading || balance === undefined ? "…" : balance}<span className="ml-2 text-xl font-medium text-ink-3">credits</span></p>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:max-w-sm">
          <div><p className="text-xs text-ink-3">Total earned</p><p className="text-xl font-semibold text-accent">+{earned}</p></div>
          <div><p className="text-xs text-ink-3">Total spent</p><p className="text-xl font-semibold">−{spent}</p></div>
        </div>
        {history.length >= 2 && <div className="relative mt-6"><AreaChart data={history.map((v) => Math.max(v, 0))} label="Balance history from your transactions" /></div>}
      </GlassCard>

      <GlassCard hover={false}>
        <h2 className="flex items-center gap-2 font-semibold">Transaction history {demo && <DemoBadge />}</h2>
        {loading ? <div className="skeleton mt-4 h-32" aria-busy="true" /> : rows.length === 0 ? (
          <EmptyState icon={Coins} title="No transactions yet" className="mt-4 border-0 !bg-transparent py-8">Credits are earned when a requester confirms you helped them.</EmptyState>
        ) : (
          <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[420px] text-sm">
            <caption className="sr-only">Recent credit transactions</caption>
            <thead className="text-left text-xs text-ink-3"><tr><th scope="col" className="pb-2">Activity</th><th scope="col" className="pb-2">Date</th><th scope="col" className="pb-2 text-right">Credits</th></tr></thead>
            <tbody className="divide-y divide-fg/10">
              {rows.map((t) => (
                <tr key={t.id}>
                  <td className="flex min-w-0 items-center gap-3 py-3">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${t.amount > 0 ? "bg-accent/15 text-accent" : "bg-fg/10 text-ink-2"}`}>
                      {t.amount > 0 ? <ArrowDownLeft className="h-4 w-4" aria-hidden /> : <ArrowUpRight className="h-4 w-4" aria-hidden />}
                    </span>{t.label}
                  </td>
                  <td className="whitespace-nowrap px-2 text-ink-3">{t.date}</td>
                  <td className={`text-right font-semibold tabular-nums ${t.amount > 0 ? "text-accent" : ""}`}><span className="sr-only">{t.amount > 0 ? "Earned " : "Spent "}</span>{t.amount > 0 ? "+" : "−"}{Math.abs(t.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </GlassCard>
    </div>
  );
}
