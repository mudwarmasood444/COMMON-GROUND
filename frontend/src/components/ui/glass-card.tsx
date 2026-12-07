/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface Props extends HTMLMotionProps<"div"> {
  hover?: boolean;
  glow?: "blue" | "cyan" | "emerald" | "none";
  /** Entrance animation. Turn off for items inside long lists. */
  animate?: boolean;
}

const glows = { blue: "shadow-glow", cyan: "shadow-glow-cyan", emerald: "shadow-glow-emerald", none: "shadow-float" };

/** Floating card. Uses the blur-free `.glass-flat` surface so dozens of cards stay cheap to scroll. */
export function GlassCard({ className, hover = true, glow = "none", children, animate = true, ...rest }: Props) {
  const reduce = useReducedMotion();
  const enter = animate && !reduce;
  return (
    <motion.div
      initial={enter ? { opacity: 0, y: 12 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      whileHover={hover && !reduce ? { y: -3 } : undefined}
      className={cn("glass-flat min-w-0 rounded-3xl p-5 sm:p-6", glows[glow], className)}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
