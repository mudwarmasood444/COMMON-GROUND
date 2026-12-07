/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import Link from "next/link";
import { MapPin, ThumbsUp } from "lucide-react";
import { StatusBadge } from "@/components/features/civic/status-badge";
import { assetUrl } from "@/lib/api";
import type { ComplaintBrief } from "@/lib/civic";
import { cn } from "@/lib/utils";

/** Class string for link-styled primary/secondary buttons (Button itself renders a <button>). */
export const linkPrimary = "focus-ring inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-grad-brand px-6 text-sm font-semibold text-white shadow-glow hover:brightness-110";
export const linkSecondary = "focus-ring glass inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-6 text-sm font-semibold text-ink-1 hover:bg-fg/10";

export const fmtDate = (iso: string, withTime = false) => {
  const d = new Date(iso.endsWith("Z") ? iso : iso + "Z");
  return d.toLocaleString("en-IN", withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" });
};

export function ComplaintCard({ c, selected, onHover }: { c: ComplaintBrief; selected?: boolean; onHover?: (id: number | null) => void }) {
  return (
    <Link
      href={`/civic/complaints/${c.id}`} onMouseEnter={() => onHover?.(c.id)} onMouseLeave={() => onHover?.(null)}
      className={cn("focus-ring glass flex gap-4 rounded-2xl p-4 transition hover:bg-fg/10", selected && "border-secondary")}
    >
      {c.thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={assetUrl(c.thumbnail)} alt="" width={72} height={72} loading="lazy" decoding="async" className="h-[72px] w-[72px] shrink-0 rounded-xl object-cover" />
      ) : (
        <span aria-hidden className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-xl bg-fg/5 text-ink-3"><MapPin className="h-6 w-6" /></span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={c.status} label={c.status_label} />
          <span className="text-xs text-ink-3">{c.category_label}</span>
        </div>
        <p className="mt-1 truncate font-semibold">{c.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-ink-3">
          <span>{c.reference}</span>{c.ward && <span>{c.ward}</span>}<span>{fmtDate(c.created_at)}</span>
          <span className="inline-flex items-center gap-1"><ThumbsUp className="h-3 w-3" aria-hidden />{c.support_count} support{c.support_count === 1 ? "" : "ers"}</span>
        </p>
      </div>
    </Link>
  );
}
