import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin, Mukta } from "next/font/google";
import type { ReactNode } from "react";
import { Assistant } from "@/components/assistant/assistant";
import { Offline } from "@/components/offline";
import { Footer, Header } from "@/components/site";
import "./globals.css";

/* Free (OFL) fonts, each made for both English and Hindi. Next.js serves them from our own site.
   Only the English files load up front; the Hindi files load when Hindi is on screen. */
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek", display: "swap" });
const anekHindi = Anek_Devanagari({ subsets: ["devanagari"], axes: ["wdth"], variable: "--font-anek-hi", display: "swap", preload: false });
const font = Mukta({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-app", display: "swap" });

export const metadata: Metadata = {
  title: { default: "SaathiClaim: find what a road accident family can claim", template: "%s | SaathiClaim" },
  description: "Add the papers you have. SaathiClaim finds the claims that fit, using rules from official Indian government sites, and writes the letters.",
};
export const viewport: Viewport = { themeColor: "#faf9f6", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${font.variable} ${anek.variable} ${anekHindi.variable}`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main id="main" className="grow">{children}</main>
        <Footer />
        <Assistant />
        <Offline />
      </body>
    </html>
  );
}
