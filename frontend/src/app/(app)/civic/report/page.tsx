/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Copy, ImagePlus, LocateFixed, ThumbsUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { DemoNotice, StateCard } from "@/components/ui/demo-badge";
import { ComplaintCard, linkPrimary, linkSecondary } from "@/components/features/civic/ui";
import {
  PHOTO_MAX_BYTES, PHOTO_TYPES, distanceKm, useCivicMeta, useDuplicates, useSubmitComplaint, useToggleSupport,
  type ComplaintBrief, type ComplaintDraft, type SubmitResult,
} from "@/lib/civic";
import { useIsDemo } from "@/stores/auth-store";
import { cn } from "@/lib/utils";

const LocationPicker = dynamic(() => import("@/components/features/civic/location-picker"), { ssr: false, loading: () => <Skeleton className="h-full w-full" /> });
const STEPS = ["Category", "Details", "Location", "Photos", "Review"];

function SupportExisting({ c }: { c: ComplaintBrief }) {
  const router = useRouter();
  const { push } = useToast();
  const m = useToggleSupport(c.id);
  return (
    <div className="space-y-2">
      <ComplaintCard c={c} />
      <Button size="sm" variant="outline" loading={m.isPending} onClick={() => m.mutate(true, {
        onSuccess: () => { push({ title: "Thanks — your support was added", tone: "success" }); router.push(`/civic/complaints/${c.id}`); },
        onError: (e: Error) => push({ title: "Couldn’t add support", body: e.message, tone: "error" }),
      })}><ThumbsUp className="h-4 w-4" aria-hidden />Support this one instead</Button>
    </div>
  );
}

function ReportForm() {
  const demo = useIsDemo();
  const params = useSearchParams();
  const meta = useCivicMeta();
  const submit = useSubmitComplaint();
  const { push } = useToast();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<ComplaintDraft>({ category: "", title: "", description: "", address_text: "", landmark: "", ward: "", latitude: null, longitude: null, gps_used: false });
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoErr, setPhotoErr] = useState("");
  const [gps, setGps] = useState<{ state: "idle" | "busy" | "error"; msg: string }>({ state: "idle", msg: "" });
  const [done, setDone] = useState<SubmitResult | null>(null);
  const [ignoreDups, setIgnoreDups] = useState(false);
  const set = <K extends keyof ComplaintDraft>(k: K, v: ComplaintDraft[K]) => setD((x) => ({ ...x, [k]: v }));

  useEffect(() => { const c = params.get("category"); if (c) setD((x) => (x.category ? x : { ...x, category: c })); }, [params]);
  const previews = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const area = meta.data?.service_area;
  const maxPhotos = meta.data?.limits.max_photos ?? 4;
  const outside = !!area && d.latitude != null && d.longitude != null && distanceKm(area.lat, area.lng, d.latitude, d.longitude) > area.radius_km;
  const dups = useDuplicates(d, step === 4 && !ignoreDups);

  const errors: string[][] = [
    d.category ? [] : ["Choose a category."],
    [...(d.title.trim().length >= 5 ? [] : ["Title needs at least 5 characters."]), ...(d.description.trim().length >= 10 ? [] : ["Description needs at least 10 characters."])],
    [...(d.latitude == null && d.address_text.trim().length < 5 ? ["Enter the address/landmark (at least 5 characters) or mark the spot on the map."] : []), ...(outside ? [`That location is outside the ${area?.name ?? "Nellore"} service area.`] : [])],
    [], [],
  ];

  const useGps = () => {
    if (!navigator.geolocation) { setGps({ state: "error", msg: "This browser doesn’t support location. Enter the address or tap the map instead." }); return; }
    setGps({ state: "busy", msg: "" });
    navigator.geolocation.getCurrentPosition(
      (p: GeolocationPosition) => { setD((x) => ({ ...x, latitude: p.coords.latitude, longitude: p.coords.longitude, gps_used: true })); setGps({ state: "idle", msg: "" }); },
      (e: GeolocationPositionError) => setGps({ state: "error", msg: e.code === 1 ? "Location permission was denied. You can still type the address or tap the map." : e.code === 3 ? "Finding your location timed out. Try again or use the map." : "Your location isn’t available right now. Use the address or map instead." }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = [...photos]; let err = "";
    for (const f of Array.from(list)) {
      if (!PHOTO_TYPES.includes(f.type)) err = `“${f.name}” isn’t a JPEG, PNG or WebP image.`;
      else if (f.size > PHOTO_MAX_BYTES) err = `“${f.name}” is larger than 5 MB.`;
      else if (next.length >= maxPhotos) err = `You can add up to ${maxPhotos} photos.`;
      else next.push(f);
    }
    setPhotos(next); setPhotoErr(err);
  };

  const send = () => submit.mutate({ draft: { ...d, title: d.title.trim(), description: d.description.trim() }, photos }, {
    onSuccess: (r: SubmitResult) => setDone(r),
    onError: (e: Error) => push({ title: "Couldn’t submit your complaint", body: e.message, tone: "error" }),
  });

  if (demo) return <DemoNotice>Reporting needs a real account because complaints are stored on the server.</DemoNotice>;

  if (done) {
    const c = done.complaint;
    return (
      <div className="glass mx-auto max-w-xl space-y-5 rounded-3xl p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto h-16 w-16 text-accent" aria-hidden />
        <h2 className="text-2xl font-bold">Complaint received</h2>
        <p className="text-ink-2">Your reference number is</p>
        <p className="font-display text-3xl font-extrabold tracking-wide">{c.reference}</p>
        <Button variant="outline" size="sm" onClick={() => { void navigator.clipboard?.writeText(c.reference); push({ title: "Reference copied", tone: "success" }); }}><Copy className="h-4 w-4" aria-hidden />Copy</Button>
        {done.failedPhotos.length > 0 && <p role="alert" className="rounded-xl bg-warn/10 px-3 py-2 text-sm text-warn-text">Saved, but these photos didn’t upload: {done.failedPhotos.join(", ")}. Photos can only be added while the complaint is still “Submitted”.</p>}
        <p className="text-sm text-ink-3">CommonGround staff review complaints and record status changes here. This is not yet sent to any municipal system unless a staff note says so.</p>
        <div className="flex flex-wrap justify-center gap-3"><Link href={`/civic/complaints/${c.id}`} className={linkPrimary}>Track this complaint</Link><Link href="/civic" className={linkSecondary}>Back to Civic</Link></div>
      </div>
    );
  }

  const next = () => { if (errors[step].length === 0) setStep((s) => Math.min(4, s + 1)); };
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <ol className="flex gap-1.5" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className="flex-1">
            <div className={cn("h-1.5 rounded-full", i <= step ? "bg-secondary" : "bg-fg/15")} />
            <span className={cn("mt-1 block truncate text-xs", i === step ? "font-semibold text-ink-1" : "text-ink-3")}>{i + 1}. {s}</span>
          </li>
        ))}
      </ol>

      <div className="glass space-y-5 rounded-3xl p-5 sm:p-8">
        {step === 0 && (
          <fieldset><legend className="mb-3 text-lg font-bold">What kind of problem is it?</legend>
            {meta.isLoading && <Skeleton className="h-40" />}
            <div className="grid grid-cols-2 gap-3">
              {meta.data?.categories.map((c) => (
                <label key={c.id} className={cn("focus-within:ring-2 focus-within:ring-secondary flex min-h-14 cursor-pointer items-center rounded-2xl border px-4 text-sm font-medium", d.category === c.id ? "border-secondary bg-primary/15" : "border-fg/15 hover:bg-fg/5")}>
                  <input type="radio" name="cat" className="sr-only" checked={d.category === c.id} onChange={() => set("category", c.id)} />{c.label}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">Describe it</h2>
            <div><label htmlFor="t" className="mb-1 block text-sm text-ink-2">Short title</label><input id="t" className="field" maxLength={160} value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Deep pothole near the bus stand" /></div>
            <div><label htmlFor="ds" className="mb-1 block text-sm text-ink-2">What’s wrong?</label><textarea id="ds" className="field min-h-32" maxLength={3000} value={d.description} onChange={(e) => set("description", e.target.value)} /></div>
            <p className="flex gap-2 rounded-xl bg-warn/10 px-3 py-2 text-xs text-warn-text"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />Other residents can read the title and description. Don’t include phone numbers, home addresses or other personal details.</p>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">Where is it?</h2>
            <div><label htmlFor="ad" className="mb-1 block text-sm text-ink-2">Address or location</label><input id="ad" className="field" maxLength={300} value={d.address_text} onChange={(e) => set("address_text", e.target.value)} placeholder="Street, area" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="wd" className="mb-1 block text-sm text-ink-2">Ward (optional)</label><input id="wd" className="field" maxLength={80} value={d.ward} onChange={(e) => set("ward", e.target.value)} /></div>
              <div><label htmlFor="lm" className="mb-1 block text-sm text-ink-2">Landmark (optional)</label><input id="lm" className="field" maxLength={200} value={d.landmark} onChange={(e) => set("landmark", e.target.value)} /></div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" size="sm" loading={gps.state === "busy"} onClick={useGps}><LocateFixed className="h-4 w-4" aria-hidden />Use my GPS location (optional)</Button>
              {d.latitude != null && <Button type="button" variant="ghost" size="sm" onClick={() => setD((x) => ({ ...x, latitude: null, longitude: null, gps_used: false }))}><X className="h-4 w-4" aria-hidden />Clear pin</Button>}
            </div>
            {gps.msg && <p role="alert" className="text-sm text-warn-text">{gps.msg}</p>}
            {area && (
              <div>
                <p className="mb-2 text-xs text-ink-3">Or tap the map to drop a pin. Only your pin position is stored; your exact position is never shown publicly (rounded to ~110 m).</p>
                <div className="h-64 overflow-hidden rounded-2xl"><LocationPicker value={d.latitude != null && d.longitude != null ? { lat: d.latitude, lng: d.longitude } : null} area={area} onPick={(lat: number, lng: number) => setD((x) => ({ ...x, latitude: lat, longitude: lng, gps_used: false }))} /></div>
              </div>
            )}
            {d.latitude != null && <p className="text-sm text-ink-2">Pin set{d.gps_used ? " from GPS" : " on the map"}.</p>}
          </div>
        )}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">Add photos <span className="text-sm font-normal text-ink-3">(optional, up to {maxPhotos})</span></h2>
            <label className="focus-within:ring-2 focus-within:ring-secondary flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-fg/25 p-4 text-sm text-ink-2 hover:bg-fg/5">
              <ImagePlus className="h-6 w-6" aria-hidden />Choose JPEG, PNG or WebP (max 5 MB each)
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </label>
            {photoErr && <p role="alert" className="text-sm text-danger-text">{photoErr}</p>}
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {photos.map((f, i) => (
                <li key={f.name + i} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previews[i]} alt={`Photo ${i + 1}: ${f.name}`} width={160} height={160} className="aspect-square w-full rounded-xl object-cover" />
                  <button type="button" aria-label={`Remove photo ${f.name}`} onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))} className="focus-ring absolute right-1 top-1 grid h-9 w-9 place-items-center rounded-full bg-black/70 text-white"><X className="h-4 w-4" aria-hidden /></button>
                </li>
              ))}
            </ul>
            <p className="text-xs text-ink-3">Avoid photos showing faces or number plates where possible.</p>
          </div>
        )}
        {step === 4 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold">Review &amp; submit</h2>
            <dl className="space-y-2 text-sm">
              <div><dt className="text-ink-3">Category</dt><dd>{meta.data?.categories.find((c) => c.id === d.category)?.label}</dd></div>
              <div><dt className="text-ink-3">Title</dt><dd className="font-semibold">{d.title}</dd></div>
              <div><dt className="text-ink-3">Description</dt><dd className="whitespace-pre-wrap">{d.description}</dd></div>
              <div><dt className="text-ink-3">Location</dt><dd>{[d.address_text, d.landmark, d.ward].filter(Boolean).join(" · ") || "Map pin only"}{d.latitude != null && " (pin set)"}</dd></div>
              <div><dt className="text-ink-3">Photos</dt><dd>{photos.length}</dd></div>
            </dl>
            {dups.isFetching && <p className="text-sm text-ink-3" role="status">Checking for similar complaints…</p>}
            {!ignoreDups && dups.data && dups.data.length > 0 && (
              <section aria-label="Possible duplicates" className="space-y-3 rounded-2xl border border-warn/40 bg-warn/5 p-4">
                <p className="text-sm font-semibold text-warn-text">Similar complaints already exist nearby. Supporting one avoids duplicates and shows how many people are affected.</p>
                {dups.data.map((c) => <SupportExisting key={c.id} c={c} />)}
                <Button variant="ghost" size="sm" onClick={() => setIgnoreDups(true)}>Mine is different — continue</Button>
              </section>
            )}
            {dups.isError && <StateCard tone="error" title="Couldn’t check for duplicates">You can still submit.</StateCard>}
          </div>
        )}

        {errors[step].length > 0 && step > 0 && <ul role="alert" className="space-y-1 text-sm text-danger-text">{errors[step].map((e) => <li key={e}>{e}</li>)}</ul>}
        <div className="flex justify-between gap-3 pt-2">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}><ArrowLeft className="h-4 w-4" aria-hidden />Back</Button>
          {step < 4 ? <Button onClick={next} disabled={errors[step].length > 0}>Next<ArrowRight className="h-4 w-4" aria-hidden /></Button>
            : <Button onClick={send} loading={submit.isPending} disabled={errors.some((e) => e.length > 0)}>Submit complaint</Button>}
        </div>
      </div>
    </div>
  );
}

export default function ReportPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Report an issue" subtitle="Five short steps. You’ll get a reference number to track it." />
      <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-2xl" />}><ReportForm /></Suspense>
    </div>
  );
}
