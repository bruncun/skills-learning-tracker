import type { Metadata } from "next";
import { preconnect, preload } from "react-dom";
import { AUTH_PATH, NEON_DATA_API_URL } from "@/lib/neon-urls";

export const metadata: Metadata = { title: "Dashboard · Skills Learning Tracker" };

export default function Layout({ children }: { children: React.ReactNode }) {
  // start on the two things the dashboard waits for while its code is still loading
  preload(`${AUTH_PATH}/get-session`, { as: "fetch", crossOrigin: "use-credentials" });
  preconnect(new URL(NEON_DATA_API_URL).origin, { crossOrigin: "anonymous" });
  return children;
}
