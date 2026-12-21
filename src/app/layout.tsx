import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Hanken_Grotesk, IBM_Plex_Mono, Newsreader } from "next/font/google";
import { MotionShell } from "@/components/layout/MotionShell";
import { TopNavBar } from "@/components/layout/TopNavBar";
import { PROFILE_INFO } from "@/constants/profile";
import "./globals.css";

const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-hanken",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nur Fathur Rachman, Wall",
  description:
    "A personal wall for Nur Fathur Rachman with live visitor notes and photo sharing.",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  const fontClasses = [
    hankenGrotesk.variable,
    newsreader.variable,
    ibmPlexMono.variable,
  ].join(" ");

  return (
    <html lang="en" className={fontClasses}>
      <body>
        <MotionShell>
          <div className="wall-shell">
            <TopNavBar />
            <main className="wall-page">
              <div className="wall-container">{children}</div>
            </main>
            <footer className="wall-footer">
              <div className="wall-container">
                <p>
                  {PROFILE_INFO.fullName}, personal wall. Built with Next.js and
                  Supabase Realtime.
                </p>
              </div>
            </footer>
          </div>
        </MotionShell>
      </body>
    </html>
  );
}
