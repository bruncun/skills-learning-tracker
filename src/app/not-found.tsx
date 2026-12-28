import type { Metadata } from "next";
import Link from "next/link";
import { Main } from "@/components/parts";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <div>
        <h1 className="text-2xl font-semibold">There&apos;s no page here</h1>
        <p className="mt-2 max-w-sm text-text-secondary">The link may be old, or the address has a typo.</p>
      </div>
      <Link href="/" className="btn btn-primary">Go to the home page</Link>
    </Main>
  );
}
