/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AssistantAction, AssistantCard, Lang } from "@/lib/assistant/api";

export interface Msg {
  id: string;
  role: "user" | "assistant";
  text: string;
  ts: number;
  lang: Lang;
  actions?: AssistantAction[];
  cards?: AssistantCard[];
  source?: "rules" | "llm" | "local";
  error?: boolean;
}

export type Panel = "none" | "chat" | "voice";

interface AssistantState {
  panel: Panel;
  messages: Msg[];
  suggestions: string[];
  muted: boolean;
  lang: Lang;
  open: (p: Panel) => void;
  push: (m: Msg) => void;
  setSuggestions: (s: string[]) => void;
  clear: () => void;
  toggleMute: () => void;
  setLang: (l: Lang) => void;
}

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const useAssistant = create<AssistantState>()(
  persist(
    (set) => ({
      panel: "none",
      messages: [],
      suggestions: [],
      muted: false,
      lang: "te",
      open: (panel) => set({ panel }),
      push: (m) => set((s) => ({ messages: [...s.messages, m].slice(-60) })),
      setSuggestions: (suggestions) => set({ suggestions }),
      clear: () => set({ messages: [], suggestions: [] }),
      toggleMute: () => set((s) => ({ muted: !s.muted })),
      setLang: (lang) => set({ lang }),
    }),
    {
      name: "lola-ai",
      // panel/open state is never persisted; chat history is kept in this browser only
      partialize: (s) => ({ messages: s.messages, muted: s.muted, lang: s.lang }),
    },
  ),
);
