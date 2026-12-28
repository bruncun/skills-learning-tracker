import type { Metadata } from "next";
import { GuestDashboard } from "@/components/guest-dashboard";
import { readVisitor } from "@/lib/visitor";

export const metadata: Metadata = {
  title: "Demo",
  description: "Have a look around with made-up data. You don't need an account.",
};

// Sent complete: with a part of the page first, React would hold the rest back for about 300 ms.
export const instant = false;

export default async function GuestPage() {
  return <GuestDashboard visitor={await readVisitor()} />;
}
