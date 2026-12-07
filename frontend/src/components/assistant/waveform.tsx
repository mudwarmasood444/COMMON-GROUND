/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect, useRef, type MutableRefObject } from "react";
import type { VoiceState } from "@/hooks/use-voice";

interface Props {
  state: VoiceState;
  analyserRef: MutableRefObject<AnalyserNode | null>;
  energyRef: MutableRefObject<number>;
  /** "wide" = tall bars flanking the mic orb, "strip" = slim spectrum line under it */
  variant?: "wide" | "strip";
  className?: string;
}

/**
 * Audio visualiser driven by REAL signals:
 *  listening → live microphone spectrum from the AnalyserNode
 *  speaking  → energy pulses fired by speechSynthesis word-boundary events
 *  otherwise → flat idle dots (no fake motion)
 */
export function Waveform({ state, analyserRef, energyRef, variant = "wide", className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const N = variant === "wide" ? 46 : 72;
    const heights = new Float32Array(N);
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

    let freq: Uint8Array<ArrayBuffer> | null = null;
    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      const s = stateRef.current;
      const analyser = analyserRef.current;
      if (analyser && (!freq || freq.length !== analyser.frequencyBinCount)) freq = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      if (s === "listening" && analyser && freq) analyser.getByteFrequencyData(freq);

      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, "#22d3ee"); grad.addColorStop(0.35, "#2f6bff");
      grad.addColorStop(0.65, "#a855f7"); grad.addColorStop(1, "#22d3ee");
      ctx.strokeStyle = grad;
      ctx.lineCap = "round";
      ctx.lineWidth = variant === "wide" ? 3.2 : 2.4;
      ctx.shadowColor = "rgba(79,140,255,0.9)";
      ctx.shadowBlur = variant === "wide" ? 12 : 8;

      const t = now / 1000;
      const energy = energyRef.current;
      for (let i = 0; i < N; i++) {
        let target = 0.03;
        if (s === "listening" && freq) {
          const bin = 1 + Math.floor((i / N) * freq.length * 0.6);
          target = freq[bin] / 255;
        } else if (s === "speaking") {
          const wave = 0.5 + 0.5 * Math.sin(t * 7 + i * 0.55);
          target = 0.06 + energy * (0.25 + 0.75 * wave);
        }
        heights[i] += (target - heights[i]) * 0.38;

        const c = (N - 1) / 2;
        const env = variant === "wide" ? 1 - Math.pow(Math.abs(i - c) / c, 1.4) * 0.65 : 1;
        const x = ((i + 0.5) / N) * w;
        const bar = Math.max(variant === "wide" ? 3 : 2, heights[i] * env * h * 0.95);
        ctx.beginPath();
        ctx.moveTo(x, h / 2 - bar / 2);
        ctx.lineTo(x, h / 2 + bar / 2);
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [analyserRef, energyRef, variant]);

  return <canvas ref={ref} className={className} aria-hidden />;
}
