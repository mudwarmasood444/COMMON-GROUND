/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import { api } from "@/lib/api";
import type { User } from "@/types";

export type Lang = "te" | "en";

export interface AssistantAction { label: string; href: string; auto?: boolean }
export interface AssistantCard { title: string; subtitle?: string; href?: string }
export interface AssistantReply {
  reply: string;
  language: Lang;
  intent: string;
  source: "rules" | "llm" | "local";
  actions: AssistantAction[];
  cards: AssistantCard[];
  suggestions: string[];
  offline?: boolean;
}

const DEMO_TOKEN = "demo-token";

const norm = (s: string) => s.normalize("NFC").replace(/[​-‍⁠﻿]/g, "").toLowerCase();
const hasTe = (s: string) => /[ఀ-౿]/.test(s);

const NAV = [
  { k: ["home", "dashboard", "హోమ్"], href: "/dashboard", en: "Home", te: "హోమ్" },
  { k: ["wallet", "వాలెట్"], href: "/wallet", en: "Wallet", te: "వాలెట్" },
  { k: ["impact", "ఇంపాక్ట్"], href: "/impact", en: "Impact", te: "ఇంపాక్ట్" },
  { k: ["profile", "ప్రొఫైల్"], href: "/profile", en: "Profile", te: "ప్రొఫైల్" },
  { k: ["explore", "map", "ఎక్స్ప్లోర్", "మ్యాప్"], href: "/explore", en: "Explore", te: "ఎక్స్‌ప్లోర్" },
  { k: ["ripple", "రిపుల్"], href: "/ripple", en: "Ripple Effect", te: "రిపుల్ ఎఫెక్ట్" },
  { k: ["create", "రిక్వెస్ట్"], href: "/create", en: "Create Request", te: "రిక్వెస్ట్" },
];
const STATS = ["points", "point", "helped", "balance", "credits", "పాయింట్", "క్రెడిట్", "సహాయం చేశాను"];

/**
 * Minimal on-device fallback used ONLY for demo login (no backend account) or when the API is unreachable.
 * Supports navigation + the demo profile's numbers. Everything else needs the real backend.
 */
export function localAnswer(message: string, user: User | null): AssistantReply {
  const t = norm(message);
  const lang: Lang = hasTe(message) ? "te" : "en";
  const base = { language: lang, source: "local" as const, cards: [], suggestions: [] };

  if (STATS.some((k) => t.includes(k))) {
    const c = user?.credits ?? 0;
    const w = user?.completedTasks ?? 0;
    return {
      ...base, intent: "stats", actions: [],
      reply: lang === "te"
        ? `(డెమో ప్రొఫైల్) మీ వాలెట్‌లో ${c} పాయింట్లు ఉన్నాయి, ${w} పనులు పూర్తి చేశారు.`
        : `(Demo profile) You have ${c} credits and ${w} completed tasks.`,
    };
  }
  const nav = NAV.find((n) => n.k.some((k) => t.includes(k)));
  if (nav) {
    return {
      ...base, intent: "navigate",
      reply: lang === "te" ? `${nav.te} పేజీని తెరుస్తున్నాను.` : `Opening ${nav.en}.`,
      actions: [{ label: nav[lang], href: nav.href, auto: true }],
    };
  }
  return {
    ...base, intent: "unknown", actions: [],
    reply: lang === "te"
      ? "ప్రస్తుతం ఆఫ్‌లైన్ మోడ్‌లో ఉన్నాను — పేజీలు తెరవడం మాత్రమే చేయగలను. పూర్తి సహాయం కోసం నిజమైన ఖాతాతో లాగిన్ చేయండి."
      : "I'm in offline/demo mode, so I can only open pages. Log in with a real account for full answers.",
  };
}

export async function askAssistant(
  message: string,
  history: { role: "user" | "assistant"; content: string }[],
  lang: Lang,
  user: User | null,
  token: string | null,
): Promise<AssistantReply> {
  if (!token || token === DEMO_TOKEN) return localAnswer(message, user);
  try {
    return await api<AssistantReply>("/assistant/chat", {
      method: "POST",
      body: JSON.stringify({ message, history, language_hint: lang }),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (/too quickly|expired|invalid/i.test(msg)) throw e; // surface rate-limit/auth problems honestly
    return { ...localAnswer(message, user), offline: true }; // network down → degrade gracefully
  }
}
