/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Mic, MapPin, Sparkles, Square, Star, Volume2, VolumeX, X } from "lucide-react";
import { Robot } from "./robot";
import { Waveform } from "./waveform";
import { Particles } from "./particles";
import { cn } from "@/lib/utils";
import type { Voice, VoiceState } from "@/hooks/use-voice";
import type { Lang } from "@/lib/assistant/api";
import type { Msg } from "@/stores/assistant-store";

const STATUS: Record<VoiceState, { en: string; te: string }> = {
  idle: { en: "Tap the mic to talk", te: "మాట్లాడటానికి మైక్ నొక్కండి" },
  requesting: { en: "Requesting microphone…", te: "మైక్ అనుమతి కోరుతున్నాను…" },
  listening: { en: "Listening…", te: "మీ మాట వింటున్నాను…" },
  thinking: { en: "Thinking…", te: "ఆలోచిస్తున్నాను…" },
  speaking: { en: "Speaking…", te: "మాట్లాడుతున్నాను…" },
  error: { en: "Microphone unavailable", te: "మైక్ అందుబాటులో లేదు" },
};

interface Props {
  voice: Voice;
  lang: Lang;
  setLang: (l: Lang) => void;
  muted: boolean;
  onToggleMute: () => void;
  onClose: () => void;
  onNavigate: (href: string) => void;
  lastUser?: Msg;
  lastReply?: Msg;
  location: string;
  points: number;
}

export function VoicePanel({ voice, lang, setLang, muted, onToggleMute, onClose, onNavigate, lastUser, lastReply, location, points }: Props) {
  const { state, interim, error, notice, support } = voice;
  const orbRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const active = state === "listening";
  const busy = state === "listening" || state === "speaking";

  // Orb scale + glow follow the live level (mic RMS / speech energy) — written straight to the DOM, no re-render.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = orbRef.current;
      if (el) {
        const lvl = voice.levelRef.current;
        el.style.setProperty("--lvl", lvl.toFixed(3));
        el.style.transform = `scale(${(1 + lvl * 0.1).toFixed(3)})`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [voice.levelRef]);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const onOrb = () => {
    if (state === "listening") voice.stop();
    else if (state === "speaking") voice.stopSpeaking();
    else if (state === "idle" || state === "error") { voice.clearError(); void voice.start(); }
  };

  const heard = state === "listening" || state === "requesting" ? interim : lastUser?.text ?? "";
  const nonAutoActions = lastReply?.actions?.filter((a) => !a.auto) ?? [];

  return (
    <motion.div
      className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-[#02030a]/75 p-4 backdrop-blur-md"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="LOLA AI voice assistant"
        className="relative my-auto w-full max-w-[430px] outline-none"
        initial={{ opacity: 0, y: 40, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: 0.94 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
      >
        {/* mascot + greeting bubble perched on the card */}
        <div className="relative z-10 -mb-14 flex items-end gap-2 pl-6">
          <div className="lola-float drop-shadow-[0_0_24px_rgba(47,107,255,0.8)]">
            <Robot size={104} talking={state === "speaking"} />
          </div>
          <div className="lola-bubble-ai mb-14 rounded-2xl rounded-bl-sm px-4 py-2.5 text-[13px] leading-snug text-white shadow-[0_0_30px_-8px_rgba(47,107,255,0.8)]">
            Namaste! 👋<br />How can I help you today?
          </div>
        </div>

        <section className="lola-card relative overflow-hidden rounded-[36px] px-5 pb-6 pt-16 sm:px-7">
          <Particles />
          <div aria-hidden className="pointer-events-none absolute -left-24 top-24 h-64 w-64 rounded-full bg-primary/30 blur-[90px]" />
          <div aria-hidden className="pointer-events-none absolute -right-24 top-40 h-64 w-64 rounded-full bg-violet-600/30 blur-[90px]" />

          <div className="relative text-center">
            <h2 className="flex items-center justify-center gap-2 text-3xl font-bold tracking-tight">
              <Sparkles className="h-6 w-6 text-secondary" aria-hidden /><span className="lola-text-grad">LOLA AI</span>
            </h2>
            <p className="mt-0.5 text-sm text-ink-3">Your Smart Assistant</p>

            <div role="group" aria-label="Voice language" className="mx-auto mt-3 inline-flex rounded-full border border-white/15 bg-white/5 p-1 text-xs">
              {(["te", "en"] as const).map((l) => (
                <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} disabled={busy}
                  className={cn("focus-ring rounded-full px-3.5 py-1 font-medium transition disabled:opacity-60", lang === l ? "bg-grad-blue-cyan text-white shadow-glow" : "text-ink-3 hover:text-white")}>
                  {l === "te" ? "తెలుగు" : "English"}
                </button>
              ))}
            </div>
          </div>

          {/* glowing mic + flanking live waveform */}
          <div className="relative mt-4 grid h-56 place-items-center">
            <Waveform state={state} analyserRef={voice.analyserRef} energyRef={voice.energyRef} variant="wide" className="absolute inset-x-[-8px] top-1/2 h-28 w-[calc(100%+16px)] -translate-y-1/2" />
            <div ref={orbRef} className="lola-orb relative grid h-40 w-40 place-items-center">
              {active && (<>
                <span className="lola-ring absolute inset-0 rounded-full border border-secondary/60" />
                <span className="lola-ring absolute inset-0 rounded-full border border-violet-400/50" style={{ animationDelay: "1.2s" }} />
              </>)}
              <span aria-hidden className={cn("absolute inset-0 rounded-full", busy ? "lola-spin" : "lola-spin-rev opacity-70")}
                style={{
                  background: "conic-gradient(from 0deg,#22d3ee,#2f6bff,#a855f7,#22d3ee)",
                  WebkitMask: "radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px))",
                  mask: "radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px))",
                }} />
              <button type="button" onClick={onOrb} disabled={state === "requesting" || state === "thinking"}
                aria-label={active ? "Stop listening" : state === "speaking" ? "Stop speaking" : "Start listening"}
                className="lola-orb-core focus-ring absolute inset-[9px] grid place-items-center rounded-full border border-indigo-300/30 bg-[radial-gradient(circle_at_50%_35%,#101a5c,#050824)] transition-transform hover:scale-[1.03] active:scale-95 disabled:cursor-wait">
                <Mic className={cn("h-14 w-14 transition", active ? "text-white drop-shadow-[0_0_14px_#22d3ee]" : "text-indigo-200")} strokeWidth={1.6} aria-hidden />
              </button>
            </div>
          </div>

          {/* status + recognised text */}
          <div className="relative text-center" aria-live="polite">
            <p className="text-xl font-semibold">{STATUS[state].en}</p>
            <p className="mt-0.5 text-base text-indigo-100/90">{STATUS[state].te}</p>
          </div>

          <div className="relative mt-4 min-h-[3.25rem] rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-center text-[15px] leading-relaxed">
            {heard ? <span className="text-white">{heard}</span> : <span className="text-ink-3">{lang === "te" ? "మీరు చెప్పినది ఇక్కడ కనిపిస్తుంది…" : "What you say will appear here…"}</span>}
          </div>

          {lastReply && state !== "listening" && (
            <motion.div key={lastReply.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="lola-bubble-ai relative mt-3 rounded-2xl px-4 py-3 text-[15px] leading-relaxed">
              {lastReply.text}
              {nonAutoActions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {nonAutoActions.map((a) => (
                    <button key={a.href} type="button" onClick={() => onNavigate(a.href)} className="focus-ring rounded-full border border-secondary/40 bg-secondary/15 px-3 py-1 text-xs font-medium text-cyan-100 hover:bg-secondary/25">
                      {a.label} →
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {(error || notice || !support.stt) && (
            <p role="alert" className="relative mt-3 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-4 py-2.5 text-sm text-amber-100">
              {error ?? notice ?? (lang === "te" ? "ఈ బ్రౌజర్‌లో వాయిస్ రికగ్నిషన్ లేదు — Chrome/Edge వాడండి." : "Voice recognition isn't supported here — use Chrome/Edge, or the chat.")}
            </p>
          )}

          <Waveform state={state} analyserRef={voice.analyserRef} energyRef={voice.energyRef} variant="strip" className="relative mt-4 h-10 w-full" />

          {/* controls */}
          <div className="relative mt-3 grid grid-cols-3 items-end text-center text-xs text-ink-2">
            <button type="button" onClick={onToggleMute} aria-pressed={muted} className="focus-ring group mx-auto flex flex-col items-center gap-1.5 rounded-2xl p-1">
              <span className={cn("grid h-14 w-14 place-items-center rounded-full border transition group-hover:bg-white/10", muted ? "border-amber-300/50 bg-amber-400/10" : "border-indigo-300/30 bg-white/5")}>
                {muted ? <VolumeX className="h-6 w-6" aria-hidden /> : <Volume2 className="h-6 w-6" aria-hidden />}
              </span>
              {muted ? "Unmute" : "Mute"}
            </button>

            <button type="button" onClick={busy ? (state === "listening" ? voice.stop : voice.stopSpeaking) : onOrb}
              disabled={state === "requesting" || state === "thinking"}
              className="focus-ring group mx-auto flex flex-col items-center gap-1.5 rounded-2xl p-1 disabled:opacity-50">
              <span className="grid h-[72px] w-[72px] place-items-center rounded-full border-2 border-violet-400/70 bg-gradient-to-br from-violet-600/60 to-indigo-700/60 shadow-[0_0_30px_-4px_rgba(168,85,247,0.9)] transition group-hover:scale-105">
                {busy ? <Square className="h-7 w-7 fill-white text-white" aria-hidden /> : <Mic className="h-8 w-8 text-white" aria-hidden />}
              </span>
              {busy ? "Stop" : "Speak"}
            </button>

            <button type="button" onClick={onClose} className="focus-ring group mx-auto flex flex-col items-center gap-1.5 rounded-2xl p-1">
              <span className="grid h-14 w-14 place-items-center rounded-full border border-indigo-300/30 bg-white/5 transition group-hover:bg-white/10"><X className="h-6 w-6" aria-hidden /></span>
              Close
            </button>
          </div>
        </section>

        {/* location + contribution pill */}
        <div className="lola-card mx-auto mt-4 flex w-fit max-w-full items-center gap-3 rounded-full px-5 py-2.5 text-[13px]">
          <MapPin className="h-4 w-4 shrink-0 text-secondary" aria-hidden />
          <span className="truncate font-medium">{location}</span>
          <span aria-hidden className="h-5 w-px shrink-0 bg-white/25" />
          <Star className="h-4 w-4 shrink-0 fill-yellow-300 text-yellow-300" aria-hidden />
          <span className="whitespace-nowrap">Your Contribution: <b>{points} Points</b></span>
        </div>
      </motion.div>
    </motion.div>
  );
}
