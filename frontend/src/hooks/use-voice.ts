/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/assistant/api";

export type VoiceState = "idle" | "requesting" | "listening" | "thinking" | "speaking" | "error";

const getSR = (): any =>
  typeof window === "undefined" ? null : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

const MSG = {
  unsupported: {
    te: "ఈ బ్రౌజర్‌లో వాయిస్ రికగ్నిషన్ లేదు. Chrome లేదా Edge వాడండి, లేదా టైప్ చేయండి.",
    en: "Speech recognition isn't supported in this browser. Use Chrome or Edge, or type your message.",
  },
  denied: {
    te: "మైక్రోఫోన్ అనుమతి ఇవ్వలేదు. బ్రౌజర్ సైట్ సెట్టింగ్స్‌లో అనుమతించి మళ్లీ ప్రయత్నించండి, లేదా టైప్ చేయండి.",
    en: "Microphone permission was denied. Allow it in your browser's site settings and try again, or type instead.",
  },
  noMic: { te: "మైక్రోఫోన్ కనబడలేదు.", en: "No microphone was found on this device." },
  noSpeech: { te: "మీ మాట వినబడలేదు. మళ్లీ ప్రయత్నించండి.", en: "I didn't hear anything. Tap the mic and try again." },
  langUnsupported: {
    te: "ఈ బ్రౌజర్ తెలుగు రికగ్నిషన్‌కు మద్దతు ఇవ్వదు. Chrome (Android/Windows) వాడండి లేదా English ఎంచుకోండి.",
    en: "This browser doesn't support that language for recognition. Try Chrome or pick another language.",
  },
  network: { te: "వాయిస్ సేవకు ఇంటర్నెట్ అవసరం. కనెక్షన్ చెక్ చేయండి.", en: "Speech recognition needs an internet connection." },
  generic: { te: "వాయిస్ లోపం జరిగింది. మళ్లీ ప్రయత్నించండి.", en: "A voice error occurred. Please try again." },
  noTeluguVoice: {
    te: "ఈ పరికరంలో తెలుగు వాయిస్ లేదు, కాబట్టి సమాధానాన్ని టెక్స్ట్‌గా చూపిస్తున్నాను. సిస్టమ్ సెట్టింగ్స్‌లో తెలుగు వాయిస్ ఇన్‌స్టాల్ చేయండి.",
    en: "No Telugu voice is installed on this device, so replies are shown as text. Install a Telugu voice in your system settings to hear them.",
  },
};

interface Options { lang: Lang; muted: boolean; onFinal: (text: string) => void }

/**
 * Real voice pipeline:
 *  - getUserMedia() is called first → explicit permission prompt + a live AnalyserNode (drives the waveform/orb)
 *  - Web Speech API (te-IN / en-IN) for speech-to-text
 *  - speechSynthesis for Telugu/English replies; word-boundary events drive the "speaking" animation
 * Browser support for Telugu STT varies (best in Chrome/Edge); unsupported cases surface a clear message.
 */
export function useVoice({ lang, muted, onFinal }: Options) {
  const [state, _setState] = useState<VoiceState>("idle");
  const stateRef = useRef<VoiceState>("idle");
  const setState = useCallback((s: VoiceState) => { stateRef.current = s; _setState(s); }, []);

  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [support, setSupport] = useState({ stt: true, tts: true });
  const [hasTeluguVoice, setHasTeluguVoice] = useState<boolean | null>(null);

  const recRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const levelRef = useRef(0);
  const energyRef = useRef(0);
  const finalRef = useRef("");
  const errorRef = useRef(false);
  const onFinalRef = useRef(onFinal);
  const langRef = useRef(lang);
  const mutedRef = useRef(muted);
  onFinalRef.current = onFinal;
  langRef.current = lang;
  mutedRef.current = muted;

  // capability + voice discovery (client only → no hydration mismatch)
  useEffect(() => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    setSupport({ stt: !!getSR(), tts: !!synth });
    if (!synth) return;
    const probe = () => setHasTeluguVoice(synth.getVoices().some((v) => v.lang.toLowerCase().replace("_", "-").startsWith("te")));
    probe();
    synth.addEventListener?.("voiceschanged", probe);
    return () => synth.removeEventListener?.("voiceschanged", probe);
  }, []);

  const releaseAudio = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
    analyserRef.current = null;
  }, []);

  // live level (0..1) for the orb: mic RMS while listening, speech-boundary energy while speaking
  useEffect(() => {
    if (state !== "listening" && state !== "speaking") { levelRef.current = 0; return; }
    const buf = new Uint8Array(256);
    let raf = 0;
    const tick = () => {
      if (stateRef.current === "listening" && analyserRef.current) {
        analyserRef.current.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) { const x = (buf[i] - 128) / 128; sum += x * x; }
        levelRef.current = Math.min(1, Math.sqrt(sum / buf.length) * 5);
      } else {
        energyRef.current *= 0.93;
        levelRef.current = 0.2 + energyRef.current * 0.8;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state]);

  const fail = useCallback((text: string) => { errorRef.current = true; setError(text); setState("error"); }, [setState]);

  const start = useCallback(async () => {
    const SR = getSR();
    const l = langRef.current;
    if (!SR) { fail(MSG.unsupported[l]); return; }
    if (stateRef.current === "listening" || stateRef.current === "requesting") return;

    window.speechSynthesis?.cancel();
    errorRef.current = false; finalRef.current = "";
    setError(null); setNotice(null); setInterim(""); setState("requesting");

    // 1) explicit microphone permission (graceful on denial)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;
      const Ctx: typeof AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
      const ctx = new Ctx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.75;
      ctx.createMediaStreamSource(stream).connect(analyser);
      ctxRef.current = ctx; analyserRef.current = analyser;
    } catch (e) {
      const name = (e as DOMException)?.name;
      fail(name === "NotFoundError" || name === "OverconstrainedError" ? MSG.noMic[l] : MSG.denied[l]);
      return;
    }

    // 2) speech recognition
    const rec = new SR();
    rec.lang = l === "te" ? "te-IN" : "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    rec.onresult = (e: any) => {
      let text = "", isFinal = false;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
        if (e.results[i].isFinal) isFinal = true;
      }
      setInterim(text);
      if (isFinal) finalRef.current = text.trim();
    };
    rec.onerror = (e: any) => {
      const code = e.error as string;
      if (code === "not-allowed" || code === "service-not-allowed") fail(MSG.denied[l]);
      else if (code === "no-speech") { setNotice(MSG.noSpeech[l]); }
      else if (code === "language-not-supported") fail(MSG.langUnsupported[l]);
      else if (code === "network") fail(MSG.network[l]);
      else if (code === "audio-capture") fail(MSG.noMic[l]);
      else if (code !== "aborted") fail(MSG.generic[l]);
    };
    rec.onend = () => {
      releaseAudio();
      recRef.current = null;
      const heard = finalRef.current || "";
      finalRef.current = "";
      if (heard && !errorRef.current) { setState("thinking"); onFinalRef.current(heard); }
      else if (stateRef.current === "listening" || stateRef.current === "requesting") setState("idle");
    };

    recRef.current = rec;
    try { rec.start(); setState("listening"); } catch { releaseAudio(); fail(MSG.generic[l]); }
  }, [fail, releaseAudio, setState]);

  /** Stop listening and process whatever was heard. */
  const stop = useCallback(() => { try { recRef.current?.stop(); } catch { /* already stopped */ } }, []);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    if (stateRef.current === "speaking") setState("idle");
  }, [setState]);

  /** Hard stop of everything (used when the panel closes). */
  const stopAll = useCallback(() => {
    finalRef.current = "";
    try { recRef.current?.abort(); } catch { /* noop */ }
    releaseAudio();
    window.speechSynthesis?.cancel();
    setInterim(""); setError(null); setNotice(null); setState("idle");
  }, [releaseAudio, setState]);

  /** Speak a reply. Resolves when speech ends (or immediately if muted / no suitable voice). */
  const speak = useCallback((text: string, l: Lang) => new Promise<void>((resolve) => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    const idleIfThinking = () => { if (stateRef.current === "thinking") setState("idle"); };
    if (!synth || mutedRef.current || !text) { idleIfThinking(); resolve(); return; }
    synth.cancel();

    const voices = synth.getVoices();
    const norm = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
    const voice = l === "te"
      ? voices.find((v) => norm(v).startsWith("te"))
      : voices.find((v) => norm(v) === "en-in") ?? voices.find((v) => norm(v).startsWith("en"));

    if (!voice && l === "te") { setNotice(MSG.noTeluguVoice[langRef.current]); idleIfThinking(); resolve(); return; }
    setNotice(null);

    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? (l === "te" ? "te-IN" : "en-IN");
    u.rate = 0.96;
    u.onstart = () => setState("speaking");
    u.onboundary = () => { energyRef.current = 1; }; // real word-boundary events drive the animation
    const done = () => { if (stateRef.current === "speaking") setState("idle"); resolve(); };
    u.onend = done; u.onerror = done;
    synth.speak(u);
  }), [setState]);

  const setThinking = useCallback(() => setState("thinking"), [setState]);
  const setIdle = useCallback(() => { if (stateRef.current !== "speaking") setState("idle"); }, [setState]);
  const clearError = useCallback(() => { errorRef.current = false; setError(null); if (stateRef.current === "error") setState("idle"); }, [setState]);

  // cleanup on unmount
  useEffect(() => () => { try { recRef.current?.abort(); } catch { /* noop */ } releaseAudio(); window.speechSynthesis?.cancel(); }, [releaseAudio]);

  return {
    state, interim, error, notice, support, hasTeluguVoice,
    analyserRef, levelRef, energyRef,
    start, stop, stopAll, speak, stopSpeaking, setThinking, setIdle, clearError,
  };
}

export type Voice = ReturnType<typeof useVoice>;
