/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, LogOut, MapPin, Pencil, Star } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import { DemoNotice } from "@/components/ui/demo-badge";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { useTheme, type ThemePref } from "@/lib/theme";
import { useUpdateProfile } from "@/lib/queries";
import { DEFAULT_LOCATION } from "@/lib/location";
import { useAuth, useIsDemo } from "@/stores/auth-store";
import type { User } from "@/types";

const csv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
const field = "field";

function EditForm({ user, onDone }: { user: User; onDone: () => void }) {
  const update = useUpdateProfile();
  const [f, setF] = useState({
    name: user.name, bio: user.bio, area: user.area, radius: user.serviceRadius,
    skills: user.skills.join(", "), interests: user.interests.join(", "), languages: user.languages.join(", "),
  });
  const [geoMsg, setGeoMsg] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const set = (k: keyof typeof f, v: string | number) => setF((p) => ({ ...p, [k]: v }));

  const locate = () => {
    setGeoMsg("");
    if (!navigator.geolocation) return setGeoMsg("Location isn’t available in this browser.");
    navigator.geolocation.getCurrentPosition(
      (p) => { setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }); setGeoMsg("Coordinates captured — they’re saved when you press Save."); },
      () => setGeoMsg("Permission denied. You can still type your area manually."),
    );
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 2) return;
    update.mutate(
      {
        name: f.name.trim(), bio: f.bio, area: f.area.trim(), service_radius: f.radius,
        skills: csv(f.skills), interests: csv(f.interests), languages: csv(f.languages),
        // Coordinates are only sent when the user explicitly captured them; a saved location is never overwritten by the default.
        ...(coords ? { latitude: coords.lat, longitude: coords.lng } : {}),
      },
      { onSuccess: onDone },
    );
  };

  return (
    <form onSubmit={save} className="space-y-4">
      {update.isError && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm text-danger-text">{update.error instanceof Error ? update.error.message : "Could not save."}</p>}
      <div><label htmlFor="p-name" className="mb-1 block text-xs text-ink-3">Name</label><input id="p-name" required minLength={2} maxLength={120} value={f.name} onChange={(e) => set("name", e.target.value)} className={field} /></div>
      <div><label htmlFor="p-bio" className="mb-1 block text-xs text-ink-3">Bio</label><textarea id="p-bio" rows={3} maxLength={1000} value={f.bio} onChange={(e) => set("bio", e.target.value)} className={field} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="p-area" className="mb-1 block text-xs text-ink-3">Area / locality</label><input id="p-area" maxLength={200} placeholder={DEFAULT_LOCATION.label} value={f.area} onChange={(e) => set("area", e.target.value)} className={field} /></div>
        <div><label htmlFor="p-rad" className="mb-1 block text-xs text-ink-3">Service radius: {f.radius} km</label><input id="p-rad" type="range" min={1} max={50} value={f.radius} onChange={(e) => set("radius", +e.target.value)} className="mt-3 w-full accent-secondary" /></div>
      </div>
      <div>
        <button type="button" onClick={locate} className="focus-ring rounded text-sm text-secondary underline">Use my current location (optional)</button>
        {geoMsg && <p role="status" className="mt-1 text-xs text-warn-text">{geoMsg}</p>}
      </div>
      <div><label htmlFor="p-skills" className="mb-1 block text-xs text-ink-3">Skills (comma separated)</label><input id="p-skills" value={f.skills} onChange={(e) => set("skills", e.target.value)} className={field} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="p-int" className="mb-1 block text-xs text-ink-3">Interests</label><input id="p-int" value={f.interests} onChange={(e) => set("interests", e.target.value)} className={field} /></div>
        <div><label htmlFor="p-lang" className="mb-1 block text-xs text-ink-3">Languages</label><input id="p-lang" value={f.languages} onChange={(e) => set("languages", e.target.value)} className={field} /></div>
      </div>
      <div className="flex flex-wrap gap-3"><Button type="submit" loading={update.isPending}>Save changes</Button><Button type="button" variant="glass" onClick={onDone}>Cancel</Button></div>
    </form>
  );
}

/** Theme preference: Light / Dark / System. Persisted on this device (localStorage "cg-theme"; "System" removes the saved value). */
function AppearanceCard() {
  const { pref, setPref } = useTheme();
  const opts: [ThemePref, string][] = [["light", "Light"], ["dark", "Dark"], ["system", "System"]];
  return (
    <GlassCard hover={false}>
      <h2 className="font-semibold">Appearance</h2>
      <p className="mt-1 text-sm text-ink-3">Saved on this device. “System” follows your operating-system setting.</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Theme">
        {opts.map(([v, l]) => <Chip key={v} active={pref === v} onClick={() => setPref(v)}>{l}</Chip>)}
      </div>
    </GlassCard>
  );
}

export default function Profile() {
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const demo = useIsDemo();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  if (!user) return <div className="skeleton h-64" aria-busy="true" />;

  return (
    <div className="space-y-6">
      {demo && <DemoNotice>This is the demo profile. Editing is available on real accounts.</DemoNotice>}
      <PageHeader eyebrow="Profile" title="Your profile" />
      <GlassCard hover={false} glow="blue" className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-violet/20 blur-3xl" />
        {editing ? <EditForm user={user} onDone={() => setEditing(false)} /> : (
          <div className="flex flex-col items-center gap-6 text-center md:flex-row md:text-left">
            <Avatar name={user.name} size={96} />
            <div className="min-w-0 flex-1">
              <h2 className="flex flex-wrap items-center justify-center gap-2 text-3xl font-bold md:justify-start">
                {user.name}{user.verificationStatus === "id_verified" && <BadgeCheck className="h-6 w-6 text-secondary" aria-label="ID verified" />}
                {user.role !== "user" && <Badge tone="info" className="capitalize">{user.role}</Badge>}
              </h2>
              <p className="mt-1 flex items-center justify-center gap-1 text-sm text-ink-3 md:justify-start"><MapPin className="h-4 w-4" aria-hidden />{user.area} · {user.serviceRadius} km radius</p>
              <p className="mt-3 max-w-xl text-ink-2">{user.bio || "No bio yet."}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {!demo && <Button variant="glass" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" aria-hidden />Edit profile</Button>}
              <Button variant="glass" onClick={() => { logout(); router.push("/login"); }}><LogOut className="h-4 w-4" aria-hidden />Log out</Button>
            </div>
          </div>
        )}
      </GlassCard>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[["Tasks", user.completedTasks], ["Hours", user.hoursContributed], ["Trust", user.trustScore], ["Rating", user.rating]].map(([l, v]) => (
          <GlassCard key={l} hover={false} className="text-center"><p className="text-3xl font-bold tabular-nums">{v}</p><p className="text-xs text-ink-3">{l}</p></GlassCard>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <GlassCard hover={false}>
          <h2 className="font-semibold">Skills</h2>
          <div className="mt-3 flex flex-wrap gap-2">{user.skills.length ? user.skills.map((s) => <Chip key={s}>{s}</Chip>) : <p className="text-sm text-ink-3">No skills added yet.</p>}</div>
          <h2 className="mt-6 font-semibold">Interests &amp; languages</h2>
          <div className="mt-3 flex flex-wrap gap-2">{[...user.interests, ...user.languages].length ? [...user.interests, ...user.languages].map((s) => <Chip key={s}>{s}</Chip>) : <p className="text-sm text-ink-3">Nothing added yet.</p>}</div>
        </GlassCard>
        <GlassCard hover={false}>
          <h2 className="font-semibold">Badges &amp; achievements</h2>
          {user.badges.length + user.achievements.length === 0 && <p className="mt-3 text-sm text-ink-3">Badges appear here as you earn them.</p>}
          <ul className="mt-3 flex flex-wrap gap-3">{user.badges.map((b) => <li key={b.id} className="glass-flat rounded-2xl px-4 py-2 text-sm">{b.icon} {b.label}</li>)}</ul>
          <ul className="mt-4 space-y-1 text-sm text-ink-2">{user.achievements.map((a) => <li key={a}>🏆 {a}</li>)}</ul>
        </GlassCard>
      </div>

      <AppearanceCard />

      <GlassCard hover={false}>
        <h2 className="font-semibold">Reviews</h2>
        {user.reviews.length === 0 ? <p className="mt-3 text-sm text-ink-3">No reviews yet.</p> : (
          <ul className="mt-4 divide-y divide-fg/10">
            {user.reviews.map((r) => (
              <li key={r.id} className="py-3">
                <div className="flex items-center justify-between text-sm"><b>{r.author}</b><span className="flex items-center gap-1 text-warn-text"><Star className="h-3.5 w-3.5 fill-current" aria-hidden />{r.rating}</span></div>
                <p className="mt-1 text-sm text-ink-2">{r.text}</p>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    </div>
  );
}
