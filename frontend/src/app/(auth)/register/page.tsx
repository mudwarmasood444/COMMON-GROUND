/**
 * COMMONGROUND — Multi-step onboarding wizard
 * Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
 */
"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Crosshair } from "lucide-react";
import { MeshBackground } from "@/components/ui/mesh-background";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { FloatingInput } from "@/components/ui/floating-input";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Logo } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { register } from "@/lib/api";
import { Textarea } from "@/components/ui/textarea";
import { setRemember, useAuth } from "@/stores/auth-store";

const STEPS = ["Account", "Profile", "Location", "Availability", "Review"];
const SKILLS = ["Python", "Web Development", "Tutoring", "Gardening", "Cooking", "Repairs", "Design", "Languages", "Elder Care", "Legal Aid"];
const INTERESTS = ["Open Source", "Cycling", "Music", "Urban Farming", "Reading", "Fitness"];
const LANGS = ["English", "Telugu", "Hindi", "Tamil", "Urdu", "Kannada"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SLOTS = ["Morning", "Afternoon", "Evening", "Night"];

interface Form {
  name: string; email: string; password: string; confirm: string;
  bio: string; skills: string[]; interests: string[]; languages: string[];
  area: string; lat?: number; lng?: number; radius: number;
  days: string[]; slots: string[]; remote: boolean;
}

const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export default function RegisterPage() {
  const router = useRouter();
  const setSession = useAuth((s) => s.setSession);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState<Form>({
    name: "", email: "", password: "", confirm: "", bio: "", skills: [], interests: [], languages: ["English"],
    area: "", radius: 5, days: ["Sat"], slots: ["Evening"], remote: true,
  });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  const valid =
    step === 0 ? f.name.length > 1 && /\S+@\S+\.\S+/.test(f.email) && f.password.length >= 8 && f.password === f.confirm
    : step === 1 ? f.skills.length > 0
    : step === 2 ? f.area.length > 1 || f.lat !== undefined
    : step === 3 ? f.days.length > 0
    : true;

  const go = (d: number) => setStep((s) => s + d);

  const locate = () => {
    navigator.geolocation?.getCurrentPosition(
      (p) => { set("lat", p.coords.latitude); set("lng", p.coords.longitude); if (!f.area) set("area", "Current location"); },
      () => setError("Location permission denied — please enter your area manually."),
    );
  };

  const submit = async () => {
    setBusy(true); setError("");
    try {
      const { access_token } = await register({
        name: f.name, email: f.email, password: f.password, bio: f.bio, skills: f.skills, interests: f.interests,
        languages: f.languages, area: f.area, latitude: f.lat, longitude: f.lng, service_radius: f.radius,
        availability: { days: f.days, slots: f.slots, remote: f.remote },
      });
      setRemember(true); // new accounts stay signed in on this device (log out from the menu to end the session)
      setSession(access_token); // the real profile is loaded from GET /auth/me by the app shell
      setDone(true);
      setTimeout(() => router.push("/dashboard"), 1800);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Registration failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-8 sm:py-10">
      <MeshBackground intense />
      <div className="fixed right-4 top-4 z-20"><ThemeToggle /></div>
      <Logo />
      <div className="mt-8 w-full max-w-xl">
        {/* progress */}
        <ol className="mb-6 flex items-center gap-2" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 flex-col gap-2" aria-current={i === step ? "step" : undefined}>
              <span className={`h-1.5 rounded-full transition-colors duration-300 ${i <= step ? "bg-secondary" : "bg-fg/15"}`} />
              <span className={`text-[11px] sm:text-xs ${i === step ? "font-semibold text-ink-1" : "hidden text-ink-3 sm:block"}`}>{i + 1}. {s}</span>
            </li>
          ))}
        </ol>

        <div className="glass-strong relative overflow-hidden rounded-[28px] p-5 shadow-glow sm:rounded-[32px] sm:p-8">
          <div>
            {done ? (
              <div key="done" className="page-enter flex flex-col items-center py-14 text-center" role="status">
                <CheckCircle2 className="h-24 w-24 text-accent" aria-hidden />
                <h2 className="mt-5 text-3xl font-bold">You’re in, {f.name.split(" ")[0]}!</h2>
                <p className="mt-2 text-ink-3">We added 20 welcome credits to your wallet.</p>
              </div>
            ) : (
              <div key={step} className="page-enter space-y-5">
                {step === 0 && (<>
                  <Heading title="Create your account" sub="It takes less than two minutes." />
                  <FloatingInput label="Full name" autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} />
                  <FloatingInput label="Email" type="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} />
                  <FloatingInput label="Password (8+ characters)" type="password" autoComplete="new-password" value={f.password} onChange={(e) => set("password", e.target.value)} />
                  <FloatingInput label="Confirm password" type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => set("confirm", e.target.value)} error={f.confirm && f.confirm !== f.password ? "Passwords don’t match" : undefined} />
                </>)}

                {step === 1 && (<>
                  <Heading title="Your community profile" sub="Tell neighbours how you can help." />
                  <div>
                    <label htmlFor="bio" className="mb-2 block text-sm text-ink-2">Short bio (optional)</label>
                    <Textarea id="bio" rows={3} maxLength={240} value={f.bio} onChange={(e) => set("bio", e.target.value)} placeholder="Short bio…" />
                  </div>
                  <ChipGroup label="Skills" options={SKILLS} value={f.skills} onChange={(v) => set("skills", v)} />
                  <ChipGroup label="Interests" options={INTERESTS} value={f.interests} onChange={(v) => set("interests", v)} />
                  <ChipGroup label="Languages" options={LANGS} value={f.languages} onChange={(v) => set("languages", v)} />
                </>)}

                {step === 2 && (<>
                  <Heading title="Where are you?" sub="We only show your approximate area to others." />
                  <Button type="button" variant="glass" onClick={locate} className="w-full"><Crosshair className="h-4 w-4" aria-hidden />Use my GPS location</Button>
                  {f.lat !== undefined && <p className="text-sm text-accent">✓ Location captured ({f.lat.toFixed(3)}, {f.lng?.toFixed(3)})</p>}
                  <FloatingInput label="Or type your area / city" value={f.area} onChange={(e) => set("area", e.target.value)} />
                  <div>
                    <label htmlFor="radius" className="mb-2 flex justify-between text-sm text-ink-2">Service radius <b className="text-ink-1">{f.radius} km</b></label>
                    <input id="radius" type="range" min={1} max={30} value={f.radius} onChange={(e) => set("radius", +e.target.value)} className="w-full accent-secondary" />
                  </div>
                </>)}

                {step === 3 && (<>
                  <Heading title="When can you help?" sub="Match with requests that fit your schedule." />
                  <ChipGroup label="Days available" options={DAYS} value={f.days} onChange={(v) => set("days", v)} />
                  <ChipGroup label="Time slots" options={SLOTS} value={f.slots} onChange={(v) => set("slots", v)} />
                  <label className="glass-flat flex cursor-pointer items-center justify-between gap-4 rounded-2xl p-4">
                    <span><span className="block text-sm font-medium">Remote service</span><span className="text-xs text-ink-3">Offer help online as well</span></span>
                    <input type="checkbox" role="switch" checked={f.remote} onChange={(e) => set("remote", e.target.checked)} className="h-5 w-5 accent-secondary" />
                  </label>
                </>)}

                {step === 4 && (<>
                  <Heading title="Review & complete" sub="Everything look right?" />
                  <dl className="glass-flat grid gap-3 rounded-2xl p-5 text-sm">
                    <Row k="Name" v={f.name} /><Row k="Email" v={f.email} />
                    <Row k="Skills" v={f.skills.join(", ")} /><Row k="Languages" v={f.languages.join(", ")} />
                    <Row k="Area" v={`${f.area || "GPS"} · ${f.radius} km`} />
                    <Row k="Available" v={`${f.days.join(", ")} · ${f.slots.join(", ")}${f.remote ? " · Remote" : ""}`} />
                  </dl>
                  {error && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger-text">{error}</p>}
                </>)}

                <div className="flex items-center justify-between pt-2">
                  {step > 0 ? <Button type="button" variant="ghost" onClick={() => go(-1)}><ArrowLeft className="h-4 w-4" aria-hidden />Back</Button> : <Link href="/login" className="focus-ring rounded text-sm text-ink-3 hover:text-ink-1">Already a member?</Link>}
                  {step < 4
                    ? <Button type="button" disabled={!valid} onClick={() => go(1)}>Continue<ArrowRight className="h-4 w-4" aria-hidden /></Button>
                    : <Button type="button" loading={busy} onClick={submit}>Create account</Button>}
                </div>
                {error && step < 4 && <p role="alert" className="text-sm text-danger-text">{error}</p>}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="mt-8 w-full max-w-xl"><Footer /></div>
    </div>
  );
}

const Heading = ({ title, sub }: { title: string; sub: string }) => (
  <div><h2 className="text-2xl font-bold tracking-tight">{title}</h2><p className="mt-1 text-sm text-ink-3">{sub}</p></div>
);
const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between gap-4"><dt className="text-ink-3">{k}</dt><dd className="min-w-0 break-words text-right">{v || "—"}</dd></div>
);
function ChipGroup({ label, options, value, onChange }: { label: string; options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-ink-2">{label}</legend>
      <div className="flex flex-wrap gap-2">{options.map((o) => <Chip key={o} active={value.includes(o)} onClick={() => onChange(toggle(value, o))}>{o}</Chip>)}</div>
    </fieldset>
  );
}
