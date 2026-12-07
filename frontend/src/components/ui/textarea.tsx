/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Multi-line input styled like `.field`. Pair with a visible <label htmlFor>. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ className, invalid, rows = 4, ...rest }, ref) {
    return <textarea ref={ref} rows={rows} aria-invalid={invalid || undefined} className={cn("field resize-y", invalid && "border-danger", className)} {...rest} />;
  },
);
