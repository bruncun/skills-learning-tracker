import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Speed } from "@/components/speed";
import { holdPlaceScript, restorePlaceScript } from "@/lib/keep-place";
import { redirectScript } from "@/lib/signed-in";
import { tabScript } from "@/lib/tab";
import { viewScript } from "@/lib/skill-url-script";
import { themeScript } from "@/lib/theme-script";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Skills Learning Tracker",
  description: "See every hour you've put into getting better.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: viewScript }} />
        <script dangerouslySetInnerHTML={{ __html: redirectScript }} />
        <script dangerouslySetInnerHTML={{ __html: holdPlaceScript }} />
        <script dangerouslySetInnerHTML={{ __html: tabScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <script dangerouslySetInnerHTML={{ __html: restorePlaceScript }} />
        <Speed />
      </body>
    </html>
  );
}
