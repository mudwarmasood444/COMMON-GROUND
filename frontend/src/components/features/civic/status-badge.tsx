/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import { Badge } from "@/components/ui/badge";
import { STATUS_TONE, type ComplaintStatus } from "@/lib/civic";

/** Status is always rendered as text; the tone is only a secondary cue. */
export function StatusBadge({ status, label }: { status: ComplaintStatus; label: string }) {
  return <Badge tone={STATUS_TONE[status] ?? "neutral"}>{label}</Badge>;
}
