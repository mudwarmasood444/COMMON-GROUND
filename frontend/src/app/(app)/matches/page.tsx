/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { HelperCard } from "@/components/features/helper-card";
import { DemoBadge, DemoNotice, StateCard } from "@/components/ui/demo-badge";
import { helperMatches as demoMatches } from "@/lib/mock-data";
import { useAcceptHelper, useMatches, useMyRequests } from "@/lib/queries";
import { useIsDemo } from "@/stores/auth-store";
import type { ApiMatch, HelperMatch } from "@/types";

const toCard = (m: ApiMatch): HelperMatch => ({
  id: String(m.id), name: m.name, avatar: "", rating: m.rating, trustScore: m.trust_score, matchPercent: m.match_percent,
  distanceKm: m.distance_km, skills: m.skills, availability: m.availability, reasons: m.reasons,
});

function MatchesInner() {
  const demo = useIsDemo();
  const router = useRouter();
  const params = useSearchParams();
  const mine = useMyRequests();

  // Which request? ?request=<id>, else the user's most recent open request they authored.
  const wanted = Number(params.get("request")) || null;
  const open = (mine.data ?? []).filter((r) => r.status === "open");
  const request = (wanted ? (mine.data ?? []).find((r) => r.id === wanted) : open[0]) ?? null;
  const matches = useMatches(request && request.status === "open" ? request.id : null);
  const accept = useAcceptHelper(request?.id ?? 0);

  if (demo) {
    return (
      <div>
        <DemoNotice>These are sample helpers. Real matches are computed from your own requests once you sign in with a real account.</DemoNotice>
        <PageHeader className="mt-6" eyebrow="Match results" title={<>Helpers who fit a request <DemoBadge /></>} />
        <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">{demoMatches.map((h, i) => <HelperCard key={h.id} h={h} index={i} />)}</div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader eyebrow="Match results" title="Helpers who fit your request"
        subtitle={request ? <>“{request.title}” · ranked by skills, distance, availability and reputation.</> : undefined} />

      <div className="mt-8">
        {mine.isLoading && <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-96" />)}</div>}
        {mine.isError && <StateCard tone="error" title="Couldn’t load your requests">{mine.error instanceof Error ? mine.error.message : ""}</StateCard>}

        {!mine.isLoading && !mine.isError && !request && (
          <StateCard title="No open request to match">
            Post a request first and we’ll rank nearby helpers for it. <Link href="/create" className="underline">Create a request</Link>
          </StateCard>
        )}

        {request && request.status !== "open" && (
          <StateCard title="This request already has a helper">
            <Link href={`/tasks/${request.id}`} className="underline">Open the task room</Link>
          </StateCard>
        )}

        {request?.status === "open" && (
          <>
            {matches.isLoading && <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-96" />)}</div>}
            {matches.isError && <StateCard tone="error" title="Couldn’t load matches">{matches.error instanceof Error ? matches.error.message : ""}</StateCard>}
            {accept.isError && <p role="alert" className="mb-4 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm text-danger-text">{accept.error instanceof Error ? accept.error.message : "Could not choose this helper."}</p>}
            {matches.data && matches.data.length === 0 && (
              <StateCard title="No helpers in range yet">
                No registered members currently match this request’s skill, location and radius. Try widening the radius or check back later.
              </StateCard>
            )}
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {(matches.data ?? []).map((m, i) => (
                <HelperCard
                  key={m.id} h={toCard(m)} index={i} busy={accept.isPending && accept.variables === m.id} disabled={accept.isPending}
                  onSelect={() => accept.mutate(m.id, { onSuccess: () => router.push(`/tasks/${request.id}`) })}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function Matches() {
  return <Suspense fallback={<div className="skeleton h-96" aria-busy="true" />}><MatchesInner /></Suspense>;
}
