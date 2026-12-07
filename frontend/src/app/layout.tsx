/**
 * COMMONGROUND — The Community Help Exchange
 * Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
 * Contact: mudwarmasood20@gmail.com
 * LinkedIn: https://www.linkedin.com/in/shaik-mudwar-masood-470779353
 */
import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { ThemeProvider, themeInitScript } from "@/lib/theme";

// Self-hosted by next/font at build time: no render-blocking request to Google Fonts at runtime.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  title: "COMMONGROUND — The Community Help Exchange",
  description: "Together, we make communities stronger. Share skills, earn community credits and track real-world impact in Nellore.",
  authors: [{ name: "Shaik Mudwar Masood", url: "https://www.linkedin.com/in/shaik-mudwar-masood-470779353" }],
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#080B12" }, { media: "(prefers-color-scheme: light)", color: "#F5F7FC" }],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the init script sets data-theme/class before React hydrates.
    <html lang="en" data-theme="dark" className={`dark ${inter.variable} ${manrope.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-white">
          Skip to content
        </a>
        <ThemeProvider>
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
