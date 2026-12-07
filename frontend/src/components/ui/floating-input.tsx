/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

/** Floating-label input with animated focus ring (CSS peer technique, fully accessible). */
export const FloatingInput = forwardRef<HTMLInputElement, Props>(function FloatingInput(
  { label, error, className, ...rest },
  ref,
) {
  const id = useId();
  return (
    <div className="relative">
      <input
        id={id}
        ref={ref}
        placeholder=" "
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        className={cn(
          "peer h-14 w-full rounded-2xl border border-fg/15 bg-fg/5 px-4 pt-5 text-base text-ink-1 outline-none md:text-sm transition",
          "focus:border-secondary focus:bg-fg/10 focus:ring-4 focus:ring-secondary/20",
          error && "border-danger",
          className,
        )}
        {...rest}
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-ink-3 transition-all
          peer-focus:top-3.5 peer-focus:text-xs peer-focus:text-secondary
          peer-[:not(:placeholder-shown)]:top-3.5 peer-[:not(:placeholder-shown)]:text-xs"
      >
        {label}
      </label>
      {error && <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-danger-text">{error}</p>}
    </div>
  );
});
