import Link from "next/link";
import { Showcase } from "@/components/showcase";
import { Logo } from "@/components/ui";
import { VisitorsOnly } from "@/components/visitors-only";

function Actions() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row">
      <Link href="/sign-up" className="btn btn-primary min-h-12 sm:min-w-44">Sign up</Link>
      <Link href="/guest" className="btn btn-quiet min-h-12 bg-surface sm:min-w-44">Try as guest</Link>
    </div>
  );
}

export default function Home() {
  return (
    <VisitorsOnly>
      <div className="mx-auto flex w-full max-w-content flex-1 flex-col px-4 sm:px-8">
        <header className="flex items-center justify-between py-4 sm:py-6">
          <Logo />
          <Link href="/sign-in" className="btn btn-quiet">Sign in</Link>
        </header>

        <main className="flex flex-col gap-12 pt-8 sm:gap-16 sm:pt-12">
          <section className="rise flex flex-col items-center gap-6 text-center">
            <h1 className="max-w-3xl text-4xl font-bold sm:text-6xl">
              See every hour you&apos;ve invested in <span className="text-accent">becoming better</span>.
            </h1>
            <p className="max-w-xl text-lg text-text-secondary">A simple practice journal for any skill: log a session in seconds and watch your consistency build.</p>
            <Actions />
            <p className="-mt-2 text-sm text-text-secondary">The guest demo opens instantly, no account needed.</p>
          </section>

          <Showcase />

          <section className="flex flex-col items-center gap-6 py-4 text-center sm:py-8">
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">What will you practice today?</h2>
              <p className="mt-2 text-text-secondary">Your first session starts your streak.</p>
            </div>
            <Actions />
          </section>
        </main>

        <footer className="mt-12 border-t border-border-subtle py-6 text-center text-sm text-text-secondary">
          <p>Built for the Frontend Mentor product challenge.</p>
        </footer>
      </div>
    </VisitorsOnly>
  );
}
