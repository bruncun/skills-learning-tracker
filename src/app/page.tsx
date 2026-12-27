import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-content flex-1 flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-bold">Skills Learning Tracker</h1>
      <p className="text-text-secondary">See every hour you&apos;ve invested in becoming better.</p>
      <div className="flex gap-4">
        <Link href="/sign-up" className="rounded-md bg-accent px-4 py-3 font-semibold text-bg-primary">Sign up</Link>
        <Link href="/sign-in" className="rounded-md border border-border px-4 py-3">Sign in</Link>
      </div>
    </main>
  );
}
