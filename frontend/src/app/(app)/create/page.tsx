/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, Sparkles } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { FloatingInput } from "@/components/ui/floating-input";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { Textarea } from "@/components/ui/textarea";
import { DemoNotice } from "@/components/ui/demo-badge";
import { placeFor } from "@/lib/location";
import { useCreateRequest } from "@/lib/queries";
import { useAuth, useIsDemo } from "@/stores/auth-store";

const CATEGORIES = ["Tech Help", "Tutoring", "Gardening", "Repairs", "Digital Assistance", "Errands", "Elder Care", "Other"];

/** Lightweight client-side "AI" suggestions. The backend exposes /ai/suggest for the real thing. */
function suggest(text: string) {
  const t = text.toLowerCase();
  const rules: [RegExp, string, string[]][] = [
    [/python|code|laptop|wifi|computer|website|excel/, "Tech Help", ["Python", "Troubleshooting"]],
    [/math|exam|homework|teach|tutor|english/, "Tutoring", ["Teaching", "Mathematics"]],
    [/garden|plant|soil|compost/, "Gardening", ["Gardening"]],
    [/fix|repair|leak|plumb|electric/, "Repairs", ["Repairs"]],
    [/phone|video call|senior|grand/, "Digital Assistance", ["Teaching", "Patience"]],
  ];
  const hit = rules.find(([re]) => re.test(t));
  return hit ? { category: hit[1], skills: hit[2] } : null;
}

export default function CreateRequest() {
  const user = useAuth((s) => s.user);
  const demo = useIsDemo();
  const place = placeFor(user);
  const create = useCreateRequest();
  const [f, setF] = useState({ title: "", description: "", category: "", skill: "", hours: "1", radius: 5, when: "", privacy: "public" });
  const [coords, setCoords] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [geoMsg, setGeoMsg] = useState("");
  const [ai, setAi] = useState<ReturnType<typeof suggest>>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<{ id: number; title: string } | null>(null);
  const set = (k: keyof typeof f, v: string | number) => setF((p) => ({ ...p, [k]: v }));
  const where = coords ?? { lat: place.lat, lng: place.lng, label: place.label };

  useEffect(() => {
    const id = setTimeout(() => setAi(suggest(`${f.title} ${f.description}`)), 350);
    return () => clearTimeout(id);
  }, [f.title, f.description]);

  // Optional: only asked for when the user presses the button; permission is never forced.
  const useMyLocation = () => {
    setGeoMsg("");
    if (!navigator.geolocation) { setGeoMsg("Location isn’t available in this browser. Using " + where.label + "."); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => setCoords({ lat: p.coords.latitude, lng: p.coords.longitude, label: "Your current location" }),
      () => setGeoMsg("Location permission wasn’t granted. Using " + where.label + "."),
    );
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 3) e.title = "Please enter a title of at least 3 characters.";
    if (!f.category) e.category = "Choose a category.";
    const h = Number(f.hours);
    if (!(h > 0 && h <= 100)) e.hours = "Enter an estimated time between 0.5 and 100 hours.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (demo || !validate()) return;
    create.mutate(
      {
        title: f.title.trim(), description: f.description.trim(), category: f.category, required_skill: f.skill.trim(),
        estimated_hours: Number(f.hours), latitude: where.lat, longitude: where.lng, radius_km: f.radius,
        preferred_time: f.when.trim(), privacy: f.privacy,
      },
      { onSuccess: (r) => setCreated({ id: r.id, title: r.title }) }, // success is shown only after the server confirms
    );
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Create request" title="Ask your community" subtitle="Describe what you need — we’ll rank the best nearby helpers." />

      {demo && <div className="mt-6"><DemoNotice>Posting a request needs a real account. In demo mode nothing is sent or saved.</DemoNotice></div>}

      {/* Plain conditional rendering (no AnimatePresence around route content): it cannot leave the page blank. */}
      <div>
        {created ? (
          <GlassCard key="s" className="mt-8 flex flex-col items-center py-20 text-center" role="status">
            <CheckCircle2 className="h-20 w-20 text-accent" aria-hidden />
            <h2 className="mt-4 text-2xl font-bold">Request posted</h2>
            <p className="mt-1 text-ink-3">“{created.title}” is now visible to nearby helpers.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href={`/matches?request=${created.id}`} className="focus-ring inline-flex h-12 items-center rounded-2xl bg-grad-brand px-6 text-white text-sm font-semibold">Find helpers</Link>
              <Link href="/dashboard" className="focus-ring glass-flat inline-flex h-12 items-center rounded-2xl px-6 text-sm font-semibold">Back to dashboard</Link>
            </div>
          </GlassCard>
        ) : (
          <GlassCard key="f" hover={false} className="mt-8 sm:p-8">
            <form onSubmit={submit} className="space-y-5" noValidate>
              {create.isError && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm text-danger-text">{create.error instanceof Error ? create.error.message : "Could not post your request."}</p>}
              <FloatingInput label="Title" required value={f.title} onChange={(e) => set("title", e.target.value)} aria-invalid={!!errors.title} />
              {errors.title && <p role="alert" className="-mt-3 text-xs text-danger-text">{errors.title}</p>}
              <div>
                <label htmlFor="desc" className="sr-only">Description</label>
                <Textarea id="desc" placeholder="Describe what you need help with…" value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={2000} />
              </div>

              {ai && (
                  <div>
                    <div className="rounded-2xl border border-secondary/30 bg-secondary/10 p-4">
                      <p className="flex items-center gap-2 text-sm font-medium"><Sparkles className="h-4 w-4 text-secondary" aria-hidden />Smart suggestions</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Chip active={f.category === ai.category} onClick={() => set("category", ai.category)}>Category: {ai.category}</Chip>
                        {ai.skills.map((s) => <Chip key={s} active={f.skill === s} onClick={() => set("skill", s)}>Skill: {s}</Chip>)}
                      </div>
                    </div>
                  </div>
                )}

              <fieldset>
                <legend className="mb-2 text-sm text-ink-2">Category</legend>
                <div className="flex flex-wrap gap-2">{CATEGORIES.map((c) => <Chip key={c} active={f.category === c} onClick={() => set("category", c)}>{c}</Chip>)}</div>
                {errors.category && <p role="alert" className="mt-2 text-xs text-danger-text">{errors.category}</p>}
              </fieldset>

              <div className="grid gap-5 sm:grid-cols-2">
                <FloatingInput label="Required skill" value={f.skill} onChange={(e) => set("skill", e.target.value)} />
                <div><FloatingInput label="Estimated time (hours)" type="number" min={0.5} step={0.5} value={f.hours} onChange={(e) => set("hours", e.target.value)} aria-invalid={!!errors.hours} />{errors.hours && <p role="alert" className="mt-1 text-xs text-danger-text">{errors.hours}</p>}</div>
                <div>
                  <p className="text-xs text-ink-3">Request location</p>
                  <p className="mt-1 text-sm font-medium">{where.label}{!coords && place.isDefault ? " (default)" : ""}</p>
                  <button type="button" onClick={useMyLocation} className="focus-ring mt-1 rounded text-xs text-secondary underline">Use my current location</button>
                  {geoMsg && <p role="status" className="mt-1 text-xs text-warn-text">{geoMsg}</p>}
                </div>
                <FloatingInput label="Preferred time" value={f.when} onChange={(e) => set("when", e.target.value)} />
              </div>

              <div>
                <label htmlFor="r" className="mb-2 flex justify-between text-sm text-ink-2">Search radius <b className="text-ink-1">{f.radius} km</b></label>
                <input id="r" type="range" min={1} max={30} value={f.radius} onChange={(e) => set("radius", +e.target.value)} className="w-full accent-secondary" />
              </div>

              <fieldset>
                <legend className="mb-2 flex items-center gap-2 text-sm text-ink-2"><Lock className="h-4 w-4" aria-hidden />Privacy</legend>
                <div className="flex flex-wrap gap-2">
                  {[["public", "Public"], ["verified", "Verified helpers only"], ["private", "Only me (private)"]].map(([v, l]) => (
                    <Chip key={v} active={f.privacy === v} onClick={() => set("privacy", v)}>{l}</Chip>
                  ))}
                </div>
              </fieldset>

              <Button type="submit" loading={create.isPending} disabled={demo} className="w-full">Post request &amp; find helpers</Button>
            </form>
          </GlassCard>
        )}
      </div>
    </div>
  );
}
