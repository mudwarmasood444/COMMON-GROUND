/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Compass, Home, MapPin, Mic, Minus, Send, Sparkles, Trash2, Volume2, Wallet, X } from "lucide-react";
import { Robot } from "./robot";
import { Particles } from "./particles";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { Lang } from "@/lib/assistant/api";
import type { Msg } from "@/stores/assistant-store";

const WELCOME: Record<Lang, string> = {
  te: "నమస్తే! నేను LOLA AI 🤖\nమీకు ఏ సహాయం చేయగలను?",
  en: "Namaste! I'm LOLA AI 🤖\nHow can I help you today?",
};
const PLACEHOLDER: Record<Lang, string> = { te: "సందేశం టైప్ చేయండి…", en: "Type a message…" };
const QUICK = [
  { href: "/dashboard", icon: Home, en: "Home Page", te: "హోమ్" },
  { href: "/wallet", icon: Wallet, en: "My Wallet", te: "వాలెట్" },
  { href: "/explore", icon: Compass, en: "Explore", te: "ఎక్స్‌ప్లోర్" },
  { href: "/impact", icon: Sparkles, en: "Impact", te: "ఇంపాక్ట్" },
];
const DEFAULT_SUGGESTIONS: Record<Lang, string[]> = {
  en: ["What is COMMONGROUND?", "How can I earn points?", "How many people have I helped?", "Who can help near me?"],
  te: ["ఈ వెబ్‌సైట్ ఎందుకు ఉపయోగపడుతుంది?", "నేను ఎలా పాయింట్స్ సంపాదించగలను?", "నా వాలెట్‌లో ఎన్ని పాయింట్లు ఉన్నాయి?", "నా దగ్గరలో ఎవరు సహాయం చేయగలరు?"],
};

const time = (ts: number) => new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

interface Props {
  messages: Msg[];
  busy: boolean;
  lang: Lang;
  userName: string;
  suggestions: string[];
  onSend: (text: string) => void;
  onClear: () => void;
  onClose: () => void;
  onMic: () => void;
  onNavigate: (href: string) => void;
  onSpeak: (m: Msg) => void;
}

export function ChatPanel({ messages, busy, lang, userName, suggestions, onSend, onClear, onClose, onMic, onNavigate, onSpeak }: Props) {
  const [text, setText] = useState("");
  const [minimized, setMinimized] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages.length, busy, minimized]);
  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    onSend(text); setText("");
  };
  const chips = (suggestions.length ? suggestions : DEFAULT_SUGGESTIONS[lang]).slice(0, 4);

  return (
    <motion.section
      role="dialog" aria-label="LOLA AI chat"
      className={cn(
        "lola-card fixed z-[60] flex flex-col overflow-hidden rounded-[32px] origin-bottom-right",
        "max-md:inset-x-3 max-md:bottom-24 max-md:top-16 md:bottom-24 md:right-6 md:w-[410px]",
        minimized ? "md:h-auto max-md:top-auto" : "md:h-[600px] md:max-h-[calc(100dvh-8rem)]",
      )}
      initial={{ opacity: 0, scale: 0.88, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 24 }}
      transition={{ type: "spring", stiffness: 280, damping: 26 }}
    >
      <Particles count={18} />

      {/* header */}
      <header className="relative flex items-center gap-3 border-b border-white/10 px-5 py-4">
        <div className="lola-float drop-shadow-[0_0_18px_rgba(47,107,255,0.8)]"><Robot size={56} talking={busy} /></div>
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-bold leading-none tracking-tight"><span className="lola-text-grad">LOLA AI</span></h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-emerald-300"><span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />Online</p>
          {!minimized && <p className="mt-0.5 truncate text-xs text-ink-3">{lang === "te" ? "మన ప్లాట్‌ఫామ్ గురించి ఏదైనా అడగండి! ✨" : "Ask me anything about our platform! ✨"}</p>}
        </div>
        <div className="flex gap-1.5">
          <HeaderBtn label="Clear chat" onClick={() => setConfirmClear(true)}><Trash2 className="h-4 w-4" aria-hidden /></HeaderBtn>
          <HeaderBtn label={minimized ? "Expand chat" : "Minimize chat"} onClick={() => setMinimized((m) => !m)}><Minus className="h-5 w-5" aria-hidden /></HeaderBtn>
          <HeaderBtn label="Close chat" onClick={onClose}><X className="h-5 w-5" aria-hidden /></HeaderBtn>
        </div>
      </header>

      {!minimized && (<>
        {/* clear confirmation (irreversible action → explicit confirm) */}
        <AnimatePresence>
          {confirmClear && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="relative overflow-hidden border-b border-white/10 bg-amber-400/10">
              <div className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                <span>{lang === "te" ? "చాట్ చరిత్ర తొలగించాలా?" : "Clear this chat history?"}</span>
                <span className="flex gap-2">
                  <button className="focus-ring rounded-full px-3 py-1 text-ink-2 hover:bg-white/10" onClick={() => setConfirmClear(false)}>{lang === "te" ? "వద్దు" : "Cancel"}</button>
                  <button className="focus-ring rounded-full bg-red-500/80 px-3 py-1 font-medium text-white" onClick={() => { onClear(); setConfirmClear(false); }}>{lang === "te" ? "తొలగించు" : "Clear"}</button>
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* messages */}
        <div className="relative flex-1 space-y-4 overflow-y-auto px-4 py-4" role="log" aria-live="polite" aria-label="Conversation">
          <Bubble ai lang={lang} ts={null}><span className="whitespace-pre-line">{WELCOME[lang]}</span></Bubble>

          {messages.map((m) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
              {m.role === "assistant" ? (
                <Bubble ai lang={m.lang} ts={m.ts} error={m.error} onSpeak={() => onSpeak(m)} badge={m.source === "llm" ? "AI" : undefined}>
                  <span className="whitespace-pre-line">{m.text}</span>
                  {m.cards && m.cards.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {m.cards.map((c, i) => (
                        <li key={i}>
                          <button type="button" onClick={() => onNavigate(c.href ?? "/explore")} className="focus-ring flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-black/25 p-2.5 text-left transition hover:bg-white/10">
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-grad-blue-cyan"><MapPin className="h-5 w-5" aria-hidden /></span>
                            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{c.title}</span><span className="block truncate text-xs text-ink-3">{c.subtitle}</span></span>
                            <span className="grid h-7 w-7 place-items-center rounded-full border border-indigo-300/40"><ChevronRight className="h-4 w-4" aria-hidden /></span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {m.actions && m.actions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {m.actions.map((a) => (
                        <button key={a.href} type="button" onClick={() => onNavigate(a.href)} className="focus-ring rounded-full border border-secondary/40 bg-secondary/15 px-3 py-1 text-xs font-medium text-cyan-100 hover:bg-secondary/25">{a.label} →</button>
                      ))}
                    </div>
                  )}
                </Bubble>
              ) : (
                <Bubble lang={m.lang} ts={m.ts} userName={userName}>{m.text}</Bubble>
              )}
            </motion.div>
          ))}

          {busy && (
            <div className="flex items-end gap-2" role="status" aria-label="LOLA AI is typing">
              <Robot size={34} />
              <div className="lola-bubble-ai flex gap-1.5 rounded-2xl rounded-bl-sm px-4 py-3.5">
                {[0, 1, 2].map((i) => <span key={i} className="lola-dot h-2 w-2 rounded-full bg-cyan-300" style={{ animationDelay: `${i * 0.18}s` }} />)}
              </div>
            </div>
          )}

          {messages.length === 0 && !busy && (
            <div className="flex flex-wrap gap-2 pt-1">
              {chips.map((s) => (
                <button key={s} type="button" onClick={() => onSend(s)} className="focus-ring rounded-full border border-indigo-300/30 bg-white/5 px-3 py-1.5 text-left text-xs text-indigo-100 transition hover:bg-white/10">{s}</button>
              ))}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* quick navigation */}
        <nav aria-label="Quick links" className="relative flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          {QUICK.map(({ href, icon: Icon, ...l }) => (
            <button key={href} type="button" onClick={() => onNavigate(href)} className="focus-ring flex shrink-0 items-center gap-1.5 rounded-full border border-indigo-300/30 bg-white/5 px-3.5 py-2 text-xs font-medium transition hover:bg-white/10">
              <Icon className="h-4 w-4 text-secondary" aria-hidden />{l[lang]}
            </button>
          ))}
        </nav>

        {/* composer */}
        <form onSubmit={submit} className="relative p-4 pt-2">
          <div className="flex items-center gap-2 rounded-full border border-indigo-300/35 bg-black/30 p-1.5 shadow-[0_0_30px_-10px_rgba(47,107,255,0.9)] focus-within:border-secondary/70">
            <button type="button" onClick={onMic} aria-label="Talk to LOLA with your voice" className="focus-ring grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-500/30 text-violet-100 transition hover:bg-violet-500/50"><Mic className="h-5 w-5" aria-hidden /></button>
            <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={PLACEHOLDER[lang]} aria-label="Message"
              className="min-w-0 flex-1 bg-transparent px-1 text-[15px] text-white outline-none placeholder:text-ink-3" />
            <button type="submit" disabled={!text.trim() || busy} aria-label="Send message" className="focus-ring grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-white shadow-glow transition enabled:hover:scale-105 disabled:opacity-40"><Send className="h-5 w-5" aria-hidden /></button>
          </div>
        </form>
      </>)}
    </motion.section>
  );
}

function HeaderBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label}
      className="focus-ring grid h-9 w-9 place-items-center rounded-full border border-indigo-300/25 bg-white/5 text-ink-2 transition hover:bg-white/15 hover:text-white">{children}</button>
  );
}

function Bubble({ ai, children, ts, lang, error, badge, userName, onSpeak }: {
  ai?: boolean; children: React.ReactNode; ts: number | null; lang: Lang; error?: boolean; badge?: string; userName?: string; onSpeak?: () => void;
}) {
  return (
    <div className={cn("flex items-end gap-2", !ai && "justify-end")}>
      {ai && <Robot size={36} />}
      <div className={cn("max-w-[82%]", !ai && "text-right")}>
        <div lang={lang} className={cn("inline-block rounded-2xl px-4 py-3 text-left text-[15px] leading-relaxed text-white", ai ? "lola-bubble-ai rounded-bl-sm" : "lola-bubble-user rounded-br-sm", error && "border-red-400/50")}>
          {children}
        </div>
        <div className={cn("mt-1 flex items-center gap-2 text-[11px] text-ink-3", !ai && "justify-end")}>
          {ts && <time dateTime={new Date(ts).toISOString()}>{time(ts)}</time>}
          {badge && <span className="rounded bg-violet-500/30 px-1.5 text-[10px] text-violet-100">{badge}</span>}
          {ai && onSpeak && <button type="button" onClick={onSpeak} aria-label="Read this reply aloud" className="focus-ring rounded p-0.5 hover:text-white"><Volume2 className="h-3.5 w-3.5" aria-hidden /></button>}
        </div>
      </div>
      {!ai && <Avatar name={userName || "You"} size={36} />}
    </div>
  );
}
