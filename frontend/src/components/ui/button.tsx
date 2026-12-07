/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props extends HTMLMotionProps<"button"> {
  /** `glass` is kept as an alias of `secondary` for existing pages. */
  variant?: "primary" | "secondary" | "glass" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
}

const variants = {
  primary: "bg-grad-brand text-white shadow-glow hover:brightness-110",
  secondary: "glass-flat text-ink-1 hover:bg-fg/10",
  glass: "glass-flat text-ink-1 hover:bg-fg/10",
  outline: "border border-fg/25 text-ink-1 hover:bg-fg/5 hover:border-secondary",
  ghost: "text-ink-2 hover:text-ink-1 hover:bg-fg/10",
  danger: "bg-danger text-white hover:brightness-110",
};

// All sizes keep a ≥40px target; md/lg/icon meet the 44px touch guideline.
const sizes = { sm: "h-10 px-4 text-sm", md: "h-12 px-6 text-sm", lg: "h-14 px-8 text-base", icon: "h-11 w-11 px-0" };

export function Button({ variant = "primary", size = "md", loading, className, children, disabled, ...rest }: Props) {
  const reduce = useReducedMotion();
  const inactive = disabled || loading;
  return (
    <motion.button
      whileTap={inactive || reduce ? undefined : { scale: 0.97 }}
      whileHover={inactive || reduce ? undefined : { scale: 1.02 }}
      disabled={inactive}
      aria-busy={loading || undefined}
      className={cn(
        "focus-ring inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-55",
        sizes[size], variants[variant], className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children as React.ReactNode}
    </motion.button>
  );
}
