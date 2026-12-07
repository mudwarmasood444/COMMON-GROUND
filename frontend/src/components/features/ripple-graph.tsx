/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { rippleLinks, rippleNodes } from "@/lib/mock-data";
import { useTheme } from "@/lib/theme";

type RGB = [number, number, number];
interface Palette { primary: RGB; secondary: RGB; accent: RGB; ink1: RGB; ink2: RGB }
interface Particle { link: number; t: number; speed: number }

/** Read the active theme's tokens ("r g b" channel triplets) from CSS so the canvas always matches light/dark. */
function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: RGB): RGB => {
    const parts = cs.getPropertyValue(name).trim().split(/\s+/).map(Number);
    return parts.length === 3 && parts.every((n) => Number.isFinite(n)) ? (parts as RGB) : fallback;
  };
  return {
    primary: get("--c-primary", [65, 105, 255]), secondary: get("--c-secondary", [72, 217, 245]), accent: get("--c-accent", [34, 197, 94]),
    ink1: get("--c-ink-1", [244, 247, 255]), ink2: get("--c-ink-2", [161, 170, 189]),
  };
}
const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const FRAME_MS = 1000 / 30; // 30 fps is plenty for slow ambient motion and halves CPU/GPU cost

/**
 * Community Ripple Effect — animated canvas network (ILLUSTRATIVE sample data, see ripple page badge).
 * - Theme-aware: colours come from CSS variables and are re-read when the theme changes.
 * - Runs only while on screen and the tab is visible (IntersectionObserver + visibilitychange); capped at 30 fps.
 * - prefers-reduced-motion: draws one static, fully-grown frame (and redraws only on resize / theme / interaction).
 * - Pointer events cover mouse, touch and pen; touch-action: pan-y keeps vertical page scrolling working over the canvas.
 * - Hover/selection live in refs, so moving the pointer never triggers a React re-render.
 * - Keyboard: a focusable list of the nodes is revealed on focus.
 */
export function RippleGraph({ compact = false }: { compact?: boolean }) {
  const { theme } = useTheme();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paletteRef = useRef<Palette | null>(null);
  const hoverRef = useRef<string | null>(null);
  const pinRef = useRef<string | null>(null);
  const redrawRef = useRef<() => void>(() => {});
  const [unsupported, setUnsupported] = useState(false);
  const [announce, setAnnounce] = useState("");

  // Theme change → re-read tokens and repaint (the effect runs after <html data-theme> was updated).
  useEffect(() => { paletteRef.current = readPalette(); redrawRef.current(); }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current, wrap = wrapRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !wrap || !ctx) { setUnsupported(true); return; }
    paletteRef.current = paletteRef.current ?? readPalette();

    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = reducedQuery.matches;
    let w = 0, h = 0, raf = 0, last = 0, onScreen = true, tabVisible = !document.hidden;
    let t0 = performance.now();
    const index = new Map(rippleNodes.map((n) => [n.id, n]));
    const particles: Particle[] = rippleLinks.flatMap((_, i) => [
      { link: i, t: Math.random(), speed: 0.12 + Math.random() * 0.1 }, { link: i, t: Math.random(), speed: 0.12 + Math.random() * 0.1 },
    ]);
    const pos = (id: string) => { const n = index.get(id)!; return { x: n.x * w, y: n.y * h }; };

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      w = Math.max(1, Math.floor(r.width)); h = Math.max(1, Math.floor(r.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    };

    function draw(now: number) {
      const P = paletteRef.current ?? readPalette();
      const elapsed = reduce ? 99 : (now - t0) / 1000; // reduced motion: everything fully grown
      const active = pinRef.current ?? hoverRef.current;
      ctx!.clearRect(0, 0, w, h);

      rippleLinks.forEach(([a, b], i) => {
        const appear = Math.min(1, Math.max(0, elapsed - i * 0.45));
        if (!appear) return;
        const A = pos(a), B = pos(b), hot = active && (active === a || active === b);
        const ex = A.x + (B.x - A.x) * appear, ey = A.y + (B.y - A.y) * appear;
        const g = ctx!.createLinearGradient(A.x, A.y, B.x, B.y);
        g.addColorStop(0, rgba(P.primary, hot ? 1 : 0.55)); g.addColorStop(1, rgba(P.accent, hot ? 1 : 0.55));
        // soft underlay instead of shadowBlur (much cheaper)
        ctx!.lineCap = "round"; ctx!.strokeStyle = rgba(P.secondary, hot ? 0.25 : 0.1); ctx!.lineWidth = hot ? 8 : 5;
        ctx!.beginPath(); ctx!.moveTo(A.x, A.y); ctx!.lineTo(ex, ey); ctx!.stroke();
        ctx!.strokeStyle = g; ctx!.lineWidth = hot ? 2.8 : 1.6;
        ctx!.beginPath(); ctx!.moveTo(A.x, A.y); ctx!.lineTo(ex, ey); ctx!.stroke();
      });

      if (!reduce) {
        ctx!.fillStyle = rgba(P.ink1, 0.95);
        for (const p of particles) {
          if (elapsed < p.link * 0.45 + 1) continue;
          const [a, b] = rippleLinks[p.link]; const A = pos(a), B = pos(b);
          ctx!.beginPath(); ctx!.arc(A.x + (B.x - A.x) * p.t, A.y + (B.y - A.y) * p.t, 2.2, 0, Math.PI * 2); ctx!.fill();
        }
      }

      rippleNodes.forEach((n, i) => {
        const appear = Math.min(1, Math.max(0, (elapsed - i * 0.4) * 2));
        if (!appear) return;
        const { x, y } = pos(n.id);
        const pulse = reduce ? 0 : (Math.sin(elapsed * 2 + i) + 1) / 2;
        const isActive = active === n.id;
        const r = (isActive ? 13 : 10) * appear;
        const haloR = r * 3 + pulse * 6;
        const halo = ctx!.createRadialGradient(x, y, 0, x, y, haloR);
        halo.addColorStop(0, rgba(P.secondary, 0.4)); halo.addColorStop(1, rgba(P.secondary, 0));
        ctx!.fillStyle = halo; ctx!.beginPath(); ctx!.arc(x, y, haloR, 0, Math.PI * 2); ctx!.fill();
        const fill = ctx!.createLinearGradient(x - r, y - r, x + r, y + r);
        fill.addColorStop(0, rgba(P.primary, 1)); fill.addColorStop(1, rgba(P.accent, 1));
        ctx!.fillStyle = fill; ctx!.beginPath(); ctx!.arc(x, y, r, 0, Math.PI * 2); ctx!.fill();
        ctx!.strokeStyle = rgba(P.ink1, 0.85); ctx!.lineWidth = 1.5; ctx!.stroke();
        if (!compact || isActive) {
          ctx!.fillStyle = rgba(P.ink2, 1); ctx!.font = "12px Inter, system-ui, sans-serif"; ctx!.textAlign = "center";
          ctx!.fillText(n.label, x, y + r + 16);
        }
      });
    }

    const running = () => onScreen && tabVisible && !reduce;
    const loop = (now: number) => {
      raf = 0;
      if (!running()) return;
      if (now - last >= FRAME_MS) {
        const dt = Math.min(0.1, (now - last) / 1000); last = now;
        for (const p of particles) p.t = (p.t + p.speed * dt) % 1;
        draw(now);
      }
      raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && running()) raf = requestAnimationFrame(loop); };
    redrawRef.current = () => { if (!running()) draw(performance.now()); else kick(); };

    const ro = new ResizeObserver(resize); ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => { onScreen = !!e?.isIntersecting; if (onScreen) kick(); }, { threshold: 0.05 });
    io.observe(wrap);
    const onVis = () => { tabVisible = !document.hidden; if (tabVisible) kick(); };
    document.addEventListener("visibilitychange", onVis);
    const onMotion = () => { reduce = reducedQuery.matches; t0 = performance.now(); if (reduce) draw(performance.now()); else kick(); };
    reducedQuery.addEventListener("change", onMotion);

    const hit = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect(); const mx = e.clientX - r.left, my = e.clientY - r.top;
      const radius = e.pointerType === "touch" ? 30 : 22; // bigger target for fingers
      return rippleNodes.find((n) => Math.hypot(n.x * w - mx, n.y * h - my) < radius)?.id ?? null;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const id = hit(e);
      if (id !== hoverRef.current) { hoverRef.current = id; canvas.style.cursor = id ? "pointer" : "default"; redrawRef.current(); }
    };
    const onLeave = () => { if (hoverRef.current) { hoverRef.current = null; redrawRef.current(); } };
    const onDown = (e: PointerEvent) => {
      const id = hit(e); pinRef.current = id && id === pinRef.current ? null : id;
      setAnnounce(pinRef.current ? `${index.get(pinRef.current)?.label} selected` : "");
      redrawRef.current();
    };
    canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerleave", onLeave); canvas.addEventListener("pointerdown", onDown);

    resize(); kick();
    return () => {
      cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect();
      document.removeEventListener("visibilitychange", onVis); reducedQuery.removeEventListener("change", onMotion);
      canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("pointerdown", onDown);
      redrawRef.current = () => {};
    };
  }, [compact]);

  const focusNode = useCallback((id: string | null) => { pinRef.current = id; hoverRef.current = id; redrawRef.current(); }, []);

  if (unsupported) {
    return <p role="img" aria-label="Network diagram unavailable" className="grid h-full place-items-center p-6 text-center text-sm text-ink-3">The animated network can’t be drawn in this browser. {rippleLinks.length} sample connections between {rippleNodes.length} sample members.</p>;
  }
  return (
    <div ref={wrapRef} className="relative h-full w-full min-w-0 overflow-hidden rounded-[inherit]">
      <canvas
        ref={canvasRef} className="block touch-pan-y"
        role="img" aria-label="Illustrative animated network showing how one act of help can spread from person to person. Sample data, not real members."
      />
      <ul aria-label="Members in the sample network" onBlur={() => focusNode(null)} className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:inset-x-2 focus-within:bottom-2 focus-within:flex focus-within:flex-wrap focus-within:gap-2 focus-within:rounded-2xl focus-within:bg-bg/90 focus-within:p-2">
        {rippleNodes.map((n) => (
          <li key={n.id}>
            <button type="button" onFocus={() => focusNode(n.id)} onClick={() => focusNode(pinRef.current === n.id ? null : n.id)} className="focus-ring glass-flat min-h-10 rounded-full px-4 text-sm">{n.label}</button>
          </li>
        ))}
      </ul>
      <p className="sr-only" role="status">{announce}</p>
    </div>
  );
}
