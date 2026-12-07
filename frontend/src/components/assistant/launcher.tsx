/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { motion } from "framer-motion";
import { Mic } from "lucide-react";
import { Robot } from "./robot";
import { cn } from "@/lib/utils";

/** Floating glowing assistant orb (bottom-right) + a small mic shortcut for the voice assistant. */
export function Launcher({ chatOpen, onChat, onVoice }: { chatOpen: boolean; onChat: () => void; onVoice: () => void }) {
  return (
    <div className={cn("fixed bottom-24 right-4 z-[55] md:bottom-6 md:right-6", chatOpen && "max-md:hidden")}>
      <motion.button
        type="button" onClick={onVoice} aria-label="Open Telugu voice assistant"
        initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.94 }}
        className="focus-ring group absolute -top-14 right-2.5 grid h-11 w-11 place-items-center rounded-full border border-violet-300/40 bg-gradient-to-br from-violet-600 to-indigo-700 shadow-[0_0_26px_-2px_rgba(168,85,247,0.9)]"
      >
        <Mic className="h-5 w-5" aria-hidden />
        <span className="pointer-events-none absolute right-full mr-2 whitespace-nowrap rounded-full bg-[#0a1030]/90 px-3 py-1 text-xs opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-visible:opacity-100">తెలుగులో మాట్లాడండి</span>
      </motion.button>

      <motion.button
        type="button" onClick={onChat} aria-label={chatOpen ? "Close LOLA AI chat" : "Open LOLA AI chat"} aria-expanded={chatOpen}
        initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} whileHover={{ scale: 1.07 }} whileTap={{ scale: 0.94 }}
        className="focus-ring relative grid h-16 w-16 place-items-center rounded-full border-2 border-cyan-300/60 bg-[radial-gradient(circle_at_50%_30%,#1d2b8f,#070b2e)] shadow-[0_0_36px_-2px_rgba(47,107,255,0.95),0_0_70px_-10px_rgba(168,85,247,0.7)]"
      >
        <span aria-hidden className="lola-ring absolute inset-0 rounded-full border border-secondary/50" />
        <Robot size={48} />
        <span aria-hidden className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#070b2e] bg-emerald-400 shadow-[0_0_10px_#34d399]" />
      </motion.button>
    </div>
  );
}
