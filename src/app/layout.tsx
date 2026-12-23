import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL } from "@/lib/site";
import { SceneRoot } from "@/components/canvas/SceneRoot";
import { CursorReticle } from "@/components/dom/CursorReticle";
import { Exhibit } from "@/components/dom/Exhibit";
import { HUD } from "@/components/dom/HUD";
import { PilotDrawer } from "@/components/dom/PilotDrawer";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import "./globals.css";

const satoshi = localFont({ src: "./fonts/Satoshi-Variable.woff2", weight: "300 900", variable: "--font-satoshi", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: "variable", variable: "--font-jb", display: "swap" });

const TITLE = "Avara Intelligence: hear why your buyers don't buy";
const DESCRIPTION =
  "Your salespeople send a voice note after every customer. Avara shows what was missed and tells them what to do next. For vehicle dealers and tea exporters.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Avara Intelligence",
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_IN",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "A voice note enters a glass prism and leaves as three beams of colour, under the words: Buyers say why they don't buy." }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og.jpg"] },
};

export const viewport: Viewport = { themeColor: "#EEF1F5", colorScheme: "light", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${satoshi.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <a className="skip mono" href="#closing">
          SKIP TO BOOK A PILOT
        </a>
        <SceneRoot />
        <SmoothScroll>
          <HUD />
          <Exhibit />
          {children}
        </SmoothScroll>
        <CursorReticle />
        <PilotDrawer />
        <Analytics />
        <noscript>
          <style>{".preloader{display:none}.vitrine-card{opacity:1!important;visibility:visible!important}"}</style>
        </noscript>
      </body>
    </html>
  );
}
