import type { Metadata } from "next";
import { SignIn } from "@/components/auth-pages";
import { VisitorsOnly } from "@/components/visitors-only";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return <VisitorsOnly><SignIn /></VisitorsOnly>;
}
