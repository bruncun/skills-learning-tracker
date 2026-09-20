import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Space_Grotesk } from "next/font/google";

import "./globals.css";

const inter = Inter({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

type RootLayoutProperties = Readonly<{ children: ReactNode }>;

export const metadata: Metadata = {
  title: "SkillTrack",
  description: "Track the skills you practise and the progress you make.",
};

export default function RootLayout({ children }: RootLayoutProperties) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${spaceGrotesk.variable}`}>{children}</body>
    </html>
  );
}
