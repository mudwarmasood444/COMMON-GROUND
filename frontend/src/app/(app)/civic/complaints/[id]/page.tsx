/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Info, MapPin, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { DemoNotice, StateCard } from "@/components/ui/demo-badge";
import { StatusBadge } from "@/components/features/civic/status-badge";
import { fmtDate } from "@/components/features/civic/ui";
import { assetUrl } from "@/lib/api";
import { useComplaint, useToggleSupport } from "@/lib/civic";
import { useIsDemo } from "@/stores/auth-store";

function SupportButton({ id, supported }: { id: number; supported: boolean }) {
  const { push } = useToast();
  const m = useToggleSupport(id);
  return (
    <Button variant={supported ? "outline" : "primary"} loading={m.isPending} aria-pressed={supported}
      onClick={() => m.mutate(!supported, { onError: (e: Error) => push({ title: "Couldn’t update support", body: e.message, tone: "error" }) })}>
      <ThumbsUp className="h-4 w-4" aria-hidden />{supported ? "Supported — tap to withdraw" : "I have this problem too — support"}
    </Button>
  );
}

export default function ComplaintPage() {
  const demo = useIsDemo();
  const { id } = useParams<{ id: string }>();
  const num = /^\d+$/.test(id ?? "") ? Number(id) : null;
  const q = useComplaint(num);
  const c = q.data;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/civic/my-complaints" className="focus-ring inline-flex items-center gap-1 rounded text-sm text-ink-3 hover:text-ink-1"><ArrowLeft className="h-4 w-4" aria-hidden />Complaints</Link>
      {demo && <DemoNotice>Complaints are stored on the server, so they need a real account.</DemoNotice>}
      {num === null && <StateCard tone="error" title="Complaint not found">That link isn’t valid.</StateCard>}
      {q.isLoading && <Skeleton className="h-72" />}
      {q.isError && <StateCard tone="error" title="Couldn’t open this complaint">{q.error instanceof Error ? q.error.message : ""}<div className="mt-4"><Button size="sm" onClick={() => void q.refetch()}>Try again</Button></div></StateCard>}
      {c && (
        <>
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={c.status} label={c.status_label} /><span className="text-sm text-ink-3">{c.category_label}</span></div>
            <h1 className="break-words text-3xl font-extrabold tracking-tight">{c.title}</h1>
            <p className="text-sm text-ink-3">Reference <b className="text-ink-1">{c.reference}</b> · reported {fmtDate(c.created_at)}{c.ward && <> · {c.ward}</>}</p>
          </header>

          <section className="glass space-y-3 rounded-3xl p-6" aria-label="Details">
            <p className="whitespace-pre-wrap text-ink-2">{c.description}</p>
            {(c.address_text || c.landmark) && (
              <p className="flex items-start gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden />{[c.address_text, c.landmark].filter(Boolean).join(" · ")}<span className="text-ink-3">(only you and staff see this)</span></p>
            )}
            {c.images.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {c.images.map((im, i) => (
                  <li key={im.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={assetUrl(im.url)} alt={`Photo ${i + 1} of the reported issue`} width={320} height={240} loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-xl object-cover" />
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-center gap-3 border-t border-fg/10 pt-4">
              <span className="text-sm text-ink-2"><b className="text-ink-1">{c.support_count}</b> resident{c.support_count === 1 ? "" : "s"} support this</span>
              {!c.is_mine && c.status !== "resolved" && c.status !== "rejected" && <SupportButton id={c.id} supported={c.supported_by_me} />}
              {c.latitude != null && <Link href="/civic/map" className="focus-ring rounded text-sm font-semibold text-secondary underline">View on issue map</Link>}
            </div>
          </section>

          <section aria-labelledby="hist" className="glass rounded-3xl p-6">
            <h2 id="hist" className="mb-4 text-lg font-bold">Status history</h2>
            <ol className="space-y-5 border-l border-fg/15 pl-5">
              {c.history.map((h, i) => (
                <li key={i} className="relative">
                  <span aria-hidden className="absolute -left-[26px] top-1.5 h-3 w-3 rounded-full bg-secondary" />
                  <p className="font-semibold">{h.status_label}</p>
                  <p className="text-xs text-ink-3">{fmtDate(h.created_at, true)} · {h.by_staff ? "recorded by CommonGround staff" : "submitted by the reporter"}</p>
                  {h.note && <p className="mt-1 text-sm text-ink-2">{h.note}</p>}
                </li>
              ))}
            </ol>
          </section>

          <p role="note" className="flex gap-2 rounded-2xl border border-fg/15 bg-fg/5 px-4 py-3 text-sm text-ink-2"><Info className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden />Only CommonGround staff can change a complaint’s status. CommonGround isn’t connected to municipal systems; “Forwarded” appears only when staff record that they forwarded it, with a note.</p>
        </>
      )}
    </div>
  );
}
