import type { Metadata } from "next";
import { preload } from "react-dom";
import { PRACTICE_PATH } from "@/lib/neon-urls";

export const metadata: Metadata = { title: "Dashboard · Skills Learning Tracker" };

export default function Layout({ children }: { children: React.ReactNode }) {
  // ask for the data while the dashboard's code is still loading
  preload(PRACTICE_PATH, { as: "fetch", crossOrigin: "use-credentials" });
  return children;
}
