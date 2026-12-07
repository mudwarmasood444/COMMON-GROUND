/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { GlassCard } from "@/components/ui/glass-card";
import { DemoBadge } from "@/components/ui/demo-badge";
import { PageHeader } from "@/components/ui/page-header";
import { RippleGraph } from "@/components/features/ripple-graph";

const chain = ["Shaik helped Meera", "Meera helped Ravi", "Ravi helped Sana", "Sana helped Kiran"];

export default function RipplePage() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Community ripple effect" title={<>One act of help, <span className="text-gradient">seven lives touched.</span></>} subtitle="An illustrative sample of how one helping act can spread. It is not live platform data." actions={<DemoBadge>Illustrative sample</DemoBadge>} />
      <GlassCard hover={false} className="h-[min(70dvh,460px)] min-h-[320px] p-2 md:h-[560px]"><RippleGraph /></GlassCard>
      <GlassCard hover={false}>
        <h2 className="font-semibold">How it spread</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {chain.map((c, i) => (
            <li key={c} className="glass-flat rounded-2xl p-4 text-sm"><span className="text-xs text-secondary">Step {i + 1}</span><p className="mt-1">{c}</p></li>
          ))}
        </ol>
      </GlassCard>
    </div>
  );
}
