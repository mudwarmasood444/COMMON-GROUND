/**
 * COMMONGROUND — Login
 * Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
 */
"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, HeartHandshake, MapPin, Network, ShoppingBag, Building2, Wallet } from "lucide-react";
import { MeshBackground } from "@/components/ui/mesh-background";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { FloatingInput } from "@/components/ui/floating-input";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { login } from "@/lib/api";
import { setRemember, useAuth, useHydrated } from "@/stores/auth-store";

const features = [
  { icon: HeartHandshake, t: "Ask for and offer help", d: "Match with neighbours by skill and distance." },
  { icon: Wallet, t: "Earn community credits", d: "Credits move only when a task is confirmed." },
  { icon: ShoppingBag, t: "LOLEX marketplace", d: "Buy and sell electronics, vehicles, properties." },
  { icon: Building2, t: "Nellore Civic", d: "Report civic issues and track their status." },
];

// Decorative network (viewBox units). Everything is coloured with theme tokens, so it is readable in light AND dark mode.
const NODES: [number, number][] = [[12, 72], [28, 42], [46, 64], [62, 30], [78, 56], [90, 26], [54, 88], [20, 18]];
const LINKS: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [1, 7], [3, 5]];

function HeroScene() {
  return (
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false">
      <defs>
        <radialGradient id="hero-halo"><stop offset="0" stopColor="rgb(var(--c-secondary))" stopOpacity="0.5" /><stop offset="1" stopColor="rgb(var(--c-secondary))" stopOpacity="0" /></radialGradient>
        <linearGradient id="hero-link" x1="0" x2="1"><stop offset="0" stopColor="rgb(var(--c-primary))" /><stop offset="1" stopColor="rgb(var(--c-secondary))" /></linearGradient>
      </defs>
      {LINKS.map(([a, b], i) => (
        <g key={i}>
          <line className="cg-link" pathLength={100} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} stroke="url(#hero-link)" strokeOpacity="0.55" strokeWidth="0.3" style={{ animationDelay: `${i * 0.2}s` }} />
          <line className="cg-flow" x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} stroke="rgb(var(--c-accent))" strokeOpacity="0.7" strokeWidth="0.4" strokeLinecap="round" />
        </g>
      ))}
      {NODES.map(([x, y], i) => (
        <g key={i}>
          <circle className="cg-node-halo" cx={x} cy={y} r="5" fill="url(#hero-halo)" style={{ animationDelay: `${i * 0.4}s` }} />
          <circle cx={x} cy={y} r="1.3" fill="rgb(var(--c-card))" stroke="rgb(var(--c-secondary))" strokeWidth="0.45" />
        </g>
      ))}
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { setSession, demoLogin } = useAuth();
  const hydrated = useHydrated();
  const hasToken = useAuth((s) => !!s.token);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRememberChoice] = useState(true);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => { if (hydrated && hasToken && !success) router.replace("/dashboard"); }, [hydrated, hasToken, success, router]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const finish = () => { setSuccess(true); timer.current = window.setTimeout(() => router.push("/dashboard"), 900); };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const { access_token } = await login(email.trim(), password);
      // Remember me decides WHERE the session lives: on = localStorage (survives restart), off = sessionStorage (ends with the browser session).
      setRemember(remember);
      setSession(access_token);
      finish();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
    } finally { setLoading(false); }
  };

  const onDemo = () => { setRemember(false); demoLogin(); finish(); };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <MeshBackground intense />
      <div className="fixed right-4 top-4 z-20"><ThemeToggle /></div>

      {/* LEFT: hero (desktop) */}
      <section className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16" aria-label="Welcome">
        <HeroScene />
        <div className="relative z-10"><Logo /></div>
        <div className="relative z-10 max-w-xl">
          <p className="eyebrow">Nellore · Community platform</p>
          <h1 className="mt-4 text-5xl font-extrabold leading-[1.08] tracking-tight xl:text-6xl">
            Together, we make <span className="text-gradient">communities stronger.</span>
          </h1>
          <p className="mt-5 text-lg text-ink-2">Time, skills and kindness — turned into real, local impact.</p>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {features.map(({ icon: Icon, t, d }) => (
              <li key={t} className="glass-flat flex gap-3 rounded-2xl p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-secondary"><Icon className="h-5 w-5" aria-hidden /></span>
                <span><span className="block text-sm font-semibold">{t}</span><span className="text-xs text-ink-3">{d}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 flex items-center gap-2 text-sm text-ink-3"><MapPin className="h-4 w-4 text-secondary" aria-hidden />Neighbours helping neighbours, in Nellore.</p>
      </section>

      {/* RIGHT: sign-in */}
      <section className="flex flex-col items-center justify-center px-4 py-10 sm:p-8">
        <div className="glass-strong w-full max-w-md rounded-[28px] p-6 shadow-glow sm:rounded-[32px] sm:p-10">
          {success ? (
            <div className="flex flex-col items-center py-14 text-center" role="status">
              <CheckCircle2 className="h-20 w-20 text-accent" aria-hidden />
              <h2 className="mt-5 text-2xl font-bold">Welcome back!</h2>
              <p className="mt-1 text-ink-3">Taking you to your community…</p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-5" noValidate>
              <div className="lg:hidden"><Logo /></div>
              <div>
                <h2 className="text-3xl font-bold tracking-tight">Welcome back</h2>
                <p className="mt-1 text-sm text-ink-3">Sign in to continue helping your community.</p>
              </div>
              <FloatingInput label="Email address" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <FloatingInput label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              {error && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger-text">{error}</p>}
              <div>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink-2">
                  <input type="checkbox" checked={remember} onChange={(e) => setRememberChoice(e.target.checked)} className="h-5 w-5 accent-secondary" />
                  <span>Keep me signed in on this device<span className="block text-xs text-ink-3">Turn off on a shared computer: you’ll be signed out when the browser session ends.</span></span>
                </label>
              </div>
              <Button type="submit" loading={loading} className="w-full">Log in</Button>
              <div className="flex items-center gap-3 text-xs text-ink-3"><span className="h-px flex-1 bg-fg/10" />or<span className="h-px flex-1 bg-fg/10" /></div>
              <Button type="button" variant="ghost" onClick={onDemo} className="w-full border border-dashed border-fg/20">
                <Network className="h-4 w-4" aria-hidden /> Try demo login (sample data, nothing is saved)
              </Button>
              <p className="text-center text-sm text-ink-3">
                New here? <Link href="/register" className="focus-ring rounded font-semibold text-secondary hover:underline">Create an account</Link>
              </p>
            </form>
          )}
        </div>
        <div className="mt-6 w-full max-w-md"><Footer /></div>
      </section>
    </div>
  );
}
