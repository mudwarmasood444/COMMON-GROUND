/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import type { Config } from "tailwindcss";

/** Every colour resolves to a CSS variable (see globals.css) so dark/light themes swap without touching components. */
const c = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

const config: Config = {
  // Theme is applied as `data-theme` on <html>; the `dark:` variant follows it.
  darkMode: ["variant", [':root[data-theme="dark"] &', ".theme-dark-scope &"]],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: c("primary"), glow: c("primary-glow") },
        secondary: c("secondary"),
        violet: c("violet"),
        accent: c("accent"),   // success / earned credits
        success: c("accent"),
        warn: c("warn"),
        danger: c("danger"),
        bg: c("bg"),
        bg2: c("bg2"),
        sidebar: c("sidebar"),
        surface: c("card"),
        elevated: c("elevated"),
        fg: c("fg"),           // translucent tint base: bg-fg/10, border-fg/15
        ink: { 1: c("ink-1"), 2: c("ink-2"), 3: c("ink-3") },
        "warn-text": "rgb(var(--warn-text) / <alpha-value>)",
        "danger-text": "rgb(var(--danger-text) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        display: ["var(--font-manrope)", "var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "var(--shadow-glow)",
        "glow-cyan": "var(--shadow-glow-cyan)",
        "glow-emerald": "var(--shadow-glow-emerald)",
        float: "var(--shadow-float)",
      },
      backgroundImage: {
        // White text sits on these: both ends are dark enough for AA contrast.
        "grad-brand": "linear-gradient(135deg, #3454E0, #5B4DE8 60%, #7442E0)",
        "grad-blue-cyan": "linear-gradient(135deg, #3454E0, #5B4DE8 60%, #7442E0)", // legacy alias
        "grad-indigo-purple": "linear-gradient(135deg, #4F46E5, #7C3AED)",
        "grad-emerald-blue": "linear-gradient(135deg, #15803D, #3454E0)",
      },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-12px)" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        mesh: {
          "0%,100%": { transform: "translate(0,0) scale(1)" },
          "50%": { transform: "translate(40px,-30px) scale(1.15)" },
        },
      },
      animation: { float: "float 6s ease-in-out infinite", mesh: "mesh 22s ease-in-out infinite" },
    },
  },
  plugins: [],
};
export default config;
