import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { SkipLink } from "@/components/skip-link";
import { Speed } from "@/components/speed";
import { headScript, restorePlaceScript } from "@/lib/before-paint";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Skills Learning Tracker", template: "%s · Skills Learning Tracker" },
  description: "See every hour you've put into getting better.",
};

// lets the page reach every edge of the screen; globals.css keeps content clear of the notch
export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <SkipLink />
        {children}
        <script dangerouslySetInnerHTML={{ __html: restorePlaceScript }} />
        <Speed />
      </body>
    </html>
  );
}
