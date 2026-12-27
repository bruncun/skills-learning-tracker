import type { Metadata } from "next";
import { GuestDashboard } from "@/components/guest-dashboard";

export const metadata: Metadata = {
  title: "Demo · Skills Learning Tracker",
  description: "Explore a practice journal with six skills and four months of sessions. No account needed.",
};

export default function GuestPage() {
  return <GuestDashboard />;
}
