import type { Metadata } from "next";
import Link from "next/link";
import { GuestDashboard } from "@/components/guest-dashboard";
import { readVisitor } from "@/lib/visitor";

export const metadata: Metadata = {
  title: "Demo",
  description: "Have a look around with made-up data. You don't need an account.",
};

// Sent complete: with a part of the page first, React would hold the rest back for about 300 ms.
export const instant = false;

export default async function GuestPage() {
  return (
    <>
      <aside aria-label="Demo" className="border-b border-border-subtle bg-accent-subtle">
        <div className="mx-auto flex w-full max-w-content items-center justify-between gap-4 px-4 py-2 md:px-8">
          <p className="text-sm">
            <strong className="hidden font-semibold md:inline">This data is made up, so change anything you like.</strong>
            <strong className="font-semibold md:hidden">This data is made up.</strong>{" "}
            <span className="hidden md:inline">Sign up to keep your own, on any device.</span>
            <span className="inline-block md:hidden">Sign up to track your own.</span>
          </p>
          <Link href="/sign-up" className="btn shrink-0 border border-accent/40 px-4 text-sm text-accent hover:border-accent hover:bg-accent/15">Sign up</Link>
        </div>
      </aside>
      <GuestDashboard visitor={await readVisitor()} />
    </>
  );
}
