import type { Metadata } from "next";
import Link from "next/link";
import { Message } from "@/components/parts";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Message title="There's no page here" action={<Link href="/" className="btn btn-primary">Go to the home page</Link>}>
      The link may be old, or the address has a typo.
    </Message>
  );
}
