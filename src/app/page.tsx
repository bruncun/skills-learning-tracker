import { CalendarDays, Flame, Target } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { VisitorsOnly } from "@/components/visitors-only";

const FEATURES = [
  { icon: Flame, title: "Streaks", text: "Keep your daily run alive." },
  { icon: CalendarDays, title: "Your year", text: "Watch your calendar fill." },
  { icon: Target, title: "Goals", text: "Set weekly or total hours." },
];

export default function Home() {
  return (
    <VisitorsOnly>
    <main className="mx-auto flex w-full max-w-content flex-1 flex-col gap-16 px-4 py-6 sm:px-8">
      <header className="flex items-center justify-between">
        <Logo />
        <Link href="/sign-in" className="btn btn-quiet">Sign in</Link>
      </header>
      <div className="rise flex flex-col items-center gap-6 pt-8 text-center">
        <h1 className="max-w-3xl text-4xl font-bold sm:text-6xl">
          See every hour you&apos;ve invested in <span className="text-accent">becoming better</span>.
        </h1>
        <p className="max-w-xl text-lg text-text-secondary">A simple practice journal for any skill: log a session in seconds and watch your consistency build.</p>
        <Link href="/sign-up" className="btn btn-primary min-h-12 px-8">Start tracking</Link>
      </div>
      <ul className="grid gap-4 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <li key={title} className="card flex flex-col gap-3 p-6">
            <Icon className="size-6 text-accent" aria-hidden />
            <h2 className="text-lg font-bold">{title}</h2>
            <p className="text-text-secondary">{text}</p>
          </li>
        ))}
      </ul>
    </main>
    </VisitorsOnly>
  );
}
