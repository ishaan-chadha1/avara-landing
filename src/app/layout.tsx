import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { SceneRoot } from "@/components/canvas/SceneRoot";
import { CursorReticle } from "@/components/dom/CursorReticle";
import { HUD } from "@/components/dom/HUD";
import { PilotDrawer } from "@/components/dom/PilotDrawer";
import { Preloader } from "@/components/dom/Preloader";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import "./globals.css";

const satoshi = localFont({ src: "./fonts/Satoshi-Variable.woff2", weight: "300 900", variable: "--font-satoshi", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: "variable", variable: "--font-jb", display: "swap" });

export const metadata: Metadata = {
  title: "Avara Intelligence: systems for automotive retail",
  description: "Turning showroom voice notes, SKU movements, and live registration data into daily execution for India's dealerships.",
};

export const viewport: Viewport = { themeColor: "#EEF1F5", colorScheme: "light", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${satoshi.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <SceneRoot />
        <SmoothScroll>
          <HUD />
          {children}
        </SmoothScroll>
        <CursorReticle />
        <PilotDrawer />
        <Preloader />
        <noscript>
          <style>{".preloader{display:none}.vitrine-card{opacity:1!important;visibility:visible!important}"}</style>
        </noscript>
      </body>
    </html>
  );
}
