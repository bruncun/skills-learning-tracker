import type { Metadata } from "next";
import { SignUp } from "@/components/auth-pages";
import { VisitorsOnly } from "@/components/visitors-only";

export const metadata: Metadata = { title: "Create your account" };

export default function Page() {
  return <VisitorsOnly><SignUp /></VisitorsOnly>;
}
