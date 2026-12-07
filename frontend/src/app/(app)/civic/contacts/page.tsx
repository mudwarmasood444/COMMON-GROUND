/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { ExternalLink, Mail, MapPin, Phone, PhoneCall } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { DemoNotice, StateCard } from "@/components/ui/demo-badge";
import { fmtDate } from "@/components/features/civic/ui";
import { useContacts } from "@/lib/civic";
import { useIsDemo } from "@/stores/auth-store";

export default function ContactsPage() {
  const demo = useIsDemo();
  const q = useContacts();
  return (
    <div className="space-y-6">
      <PageHeader title="Municipal contacts" subtitle="Only entries that CommonGround staff have checked against an official source. The source and date are shown with each one." />
      {demo && <DemoNotice>The contact directory is loaded from the server, so it needs a real account.</DemoNotice>}
      {!demo && q.isLoading && <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-40" />)}</div>}
      {q.isError && <StateCard tone="error" title="Couldn’t load contacts">{q.error instanceof Error ? q.error.message : ""}</StateCard>}
      {q.data && q.data.length === 0 && (
        <EmptyState icon={PhoneCall} title="No contacts have been verified yet">
          Nothing is shown here until a CommonGround administrator adds a contact together with its official source. Please check the official Nellore municipal website for current numbers.
        </EmptyState>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {q.data?.map((c) => (
          <article key={c.id} className="glass space-y-2 rounded-3xl p-5">
            <h2 className="text-lg font-bold">{c.department}</h2>
            {c.role_title && <p className="text-sm text-ink-2">{c.role_title}</p>}
            <ul className="space-y-1.5 text-sm">
              {c.phone && <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-secondary" aria-hidden /><a className="focus-ring rounded underline" href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}>{c.phone}</a></li>}
              {c.email && <li className="flex items-center gap-2 break-all"><Mail className="h-4 w-4 shrink-0 text-secondary" aria-hidden /><a className="focus-ring rounded underline" href={`mailto:${c.email}`}>{c.email}</a></li>}
              {c.address && <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden />{c.address}</li>}
            </ul>
            <p className="border-t border-fg/10 pt-2 text-xs text-ink-3">
              Source: <a href={c.source_url} target="_blank" rel="noopener noreferrer" className="focus-ring inline-flex items-center gap-1 rounded underline">{(() => { try { return new URL(c.source_url).hostname; } catch { return "official source"; } })()}<ExternalLink className="h-3 w-3" aria-hidden /></a>
              {c.verified_at && <> · verified {fmtDate(c.verified_at)}</>}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
