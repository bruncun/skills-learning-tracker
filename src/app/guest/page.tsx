import type { Metadata } from "next";
import { GuestDashboard } from "@/components/guest-dashboard";

export const metadata: Metadata = {
  title: "Demo · Skills Learning Tracker",
  description: "Have a look around with made-up data. You don't need an account.",
};

export default function GuestPage() {
  return <GuestDashboard />;
}
