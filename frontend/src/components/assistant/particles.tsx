/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect, useRef } from "react";

/** Soft floating neon particles for assistant surfaces. Pauses when hidden; static when reduced-motion. */
export function Particles({ count = 26, className }: { count?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const colors = ["#22d3ee", "#2f6bff", "#a855f7", "#c4b5fd"];
    let w = 0, h = 0, raf = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const ps = Array.from({ length: count }, (_, i) => ({
      x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.00005, vy: -0.00004 - Math.random() * 0.00008,
      c: colors[i % colors.length], ph: Math.random() * 6.28,
    }));

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        if (!reduce) { p.x += p.vx * 16; p.y += p.vy * 16; if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); } }
        const a = 0.35 + 0.35 * Math.sin(now / 1200 + p.ph);
        ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduce && !document.hidden) raf = requestAnimationFrame(draw);
      else if (!reduce) raf = window.setTimeout(() => (raf = requestAnimationFrame(draw)), 500) as unknown as number;
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); clearTimeout(raf); ro.disconnect(); };
  }, [count]);

  return <canvas ref={ref} className={className ?? "pointer-events-none absolute inset-0 h-full w-full"} aria-hidden />;
}
