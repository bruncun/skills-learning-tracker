import Link from "next/link";
import { Logo, Main } from "@/components/parts";
import { Showcase } from "@/components/showcase";

function Actions() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row">
      <Link href="/sign-up" className="btn btn-primary min-h-12 sm:min-w-44">Sign up</Link>
      <Link href="/guest" prefetch className="btn btn-quiet min-h-12 bg-surface sm:min-w-44">Try as guest</Link>
    </div>
  );
}

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-content flex-1 flex-col px-4 sm:px-8">
      <header className="flex items-center justify-between py-4 sm:py-6">
        <Logo />
        <Link href="/sign-in" className="btn btn-quiet">Sign in</Link>
      </header>

      <Main className="flex flex-col gap-12 pt-8 pb-12 sm:gap-16 sm:pt-12 sm:pb-16">
        <section className="rise flex flex-col items-center gap-6 text-center">
          <h1 className="max-w-3xl text-4xl font-bold sm:text-6xl">
            See every hour you&apos;ve put into <span className="text-accent">getting better</span>.
          </h1>
          <p className="max-w-xl text-lg text-text-secondary">Learning guitar? Spanish? Jot down each time you practice and watch the hours add up.</p>
          <Actions />
          <p className="-mt-2 text-sm text-text-secondary">You don&apos;t need an account to look around.</p>
        </section>

        <Showcase />

        <section className="flex flex-col items-center gap-6 py-4 text-center sm:py-8">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">What are you working on?</h2>
            <p className="mt-2 text-text-secondary">Sign up and log your first session, or have a look around first.</p>
          </div>
          <Actions />
        </section>
      </Main>

      <footer className="mt-auto border-t border-border-subtle py-4 text-center text-sm">
        <Link href="/accessibility" className="inline-flex min-h-11 items-center px-3 text-text-secondary hover:text-text-primary">Accessibility</Link>
      </footer>
    </div>
  );
}
