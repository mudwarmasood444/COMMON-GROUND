/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { ChatPanel } from "./chat-panel";
import { VoicePanel } from "./voice-panel";
import { Launcher } from "./launcher";
import { useVoice } from "@/hooks/use-voice";
import { askAssistant } from "@/lib/assistant/api";
import { isAllowedRoute } from "@/lib/assistant/routes";
import { uid, useAssistant, type Msg, type Panel } from "@/stores/assistant-store";
import { useAuth } from "@/stores/auth-store";

const hasTe = (s: string) => /[ఀ-౿]/.test(s);

/**
 * Mounted once in the authenticated app layout. Owns the conversation, the voice pipeline and
 * navigation. Navigation is limited to the route whitelist; no other action can be triggered by voice or chat.
 */
export function AssistantRoot() {
  const router = useRouter();
  const token = useAuth((s) => s.token);
  const user = useAuth((s) => s.user);
  const { panel, open, messages, push, suggestions, setSuggestions, clear, muted, toggleMute, lang, setLang } = useAssistant();
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => setMounted(true), []);

  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const sendRef = useRef<(text: string, via: "text" | "voice") => Promise<void>>(async () => {});
  const voice = useVoice({ lang, muted, onFinal: (t) => { void sendRef.current(t, "voice"); } });
  const voiceRef = useRef(voice);
  voiceRef.current = voice;

  sendRef.current = async (text, via) => {
    const clean = text.trim();
    if (!clean) return;
    push({ id: uid(), role: "user", text: clean, ts: Date.now(), lang: hasTe(clean) ? "te" : "en" });
    setBusy(true);
    if (via === "voice") voiceRef.current.setThinking();

    // history excludes the message just pushed — the backend appends the new message itself
    const history = messagesRef.current.slice(-10).map((m) => ({ role: m.role, content: m.text }));
    try {
      const res = await askAssistant(clean, history, lang, user, token);
      push({ id: uid(), role: "assistant", text: res.reply, ts: Date.now(), lang: res.language, actions: res.actions, cards: res.cards, source: res.source });
      if (res.suggestions?.length) setSuggestions(res.suggestions);

      const nav = res.actions.find((a) => a.auto && isAllowedRoute(a.href));
      if (nav) router.push(nav.href);

      if (via === "voice") {
        if (useAssistant.getState().panel === "voice") await voiceRef.current.speak(res.reply, res.language);
        else voiceRef.current.setIdle();
        if (nav && useAssistant.getState().panel === "voice") open("none"); // reveal the page we just navigated to
      }
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      if (/expired|invalid/i.test(m)) useAuth.getState().logout();
      push({
        id: uid(), role: "assistant", ts: Date.now(), error: true, lang,
        text: m || (lang === "te" ? "క్షమించండి, ఇప్పుడు సమాధానం ఇవ్వలేకపోతున్నాను. కాసేపటి తర్వాత ప్రయత్నించండి." : "Sorry, I couldn't answer just now. Please try again shortly."),
      });
      voiceRef.current.setIdle();
    } finally {
      setBusy(false);
    }
  };

  // opening the voice panel starts listening (a user click triggered it); leaving it releases mic + speech
  const prev = useRef<Panel>("none");
  useEffect(() => {
    if (panel === "voice" && prev.current !== "voice") void voiceRef.current.start();
    if (panel !== "voice" && prev.current === "voice") voiceRef.current.stopAll();
    prev.current = panel;
  }, [panel]);

  // privacy: drop the stored conversation when the user logs out
  useEffect(() => { if (mounted && !token) { clear(); open("none"); } }, [token, mounted, clear, open]);

  const go = useCallback((href: string) => { if (isAllowedRoute(href)) router.push(href); }, [router]);
  const send = useCallback((t: string) => { void sendRef.current(t, "text"); }, []);

  if (!mounted || !token) return null;

  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const lastReply = [...messages].reverse().find((m) => m.role === "assistant" && !m.error);
  const location = user?.area || "Nellore, Andhra Pradesh";

  return (
    <div className="theme-dark-scope">
      <AnimatePresence>
        {panel === "chat" && (
          <ChatPanel
            messages={messages} busy={busy} lang={lang} userName={user?.name ?? "You"} suggestions={suggestions}
            onSend={send} onClear={clear} onClose={() => open("none")} onMic={() => open("voice")} onNavigate={go}
            onSpeak={(m: Msg) => { void voiceRef.current.speak(m.text, m.lang); }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {panel === "voice" && (
          <VoicePanel
            voice={voice} lang={lang} setLang={setLang} muted={muted} onToggleMute={toggleMute}
            onClose={() => open("none")} onNavigate={(h) => { go(h); open("none"); }}
            lastUser={lastUser} lastReply={lastReply} location={location} points={user?.credits ?? 0}
          />
        )}
      </AnimatePresence>

      {panel !== "voice" && (
        <Launcher chatOpen={panel === "chat"} onChat={() => open(panel === "chat" ? "none" : "chat")} onVoice={() => open("voice")} />
      )}
    </div>
  );
}
