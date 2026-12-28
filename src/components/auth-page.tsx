import { Flame } from "lucide-react";
import Link from "next/link";
import { LEVELS } from "@/lib/stats";
import { Logo, Main } from "./parts";

// A decorative sample of the heatmap; the pattern is fixed so server and client match.
function Mosaic() {
  return (
    <div aria-hidden className="grid grid-flow-col grid-rows-7 gap-1.5">
      {Array.from({ length: 7 * 16 }, (_, i) => {
        const noise = (i * 37 + 11) % 17;
        const recency = Math.floor(i / 7) / 16;
        const shade = noise / 17 > 0.85 - recency ? 1 + (noise % 3) : 0;
        return <span key={i} className={`aspect-square rounded-[4px] ${LEVELS[shade]}`} />;
      })}
    </div>
  );
}

export const EMAIL = { name: "email", label: "Email", type: "email", autoComplete: "email" } as const;

/** Everything around an account form. */
export function AuthPage({ title, intro, links, children }: {
  title: string;
  intro: string;
  links: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <aside className="hidden flex-col justify-between border-r border-border-subtle bg-linear-to-br from-accent/15 to-transparent p-12 lg:flex">
        <Link href="/"><Logo /></Link>
        <div className="flex max-w-md flex-col gap-8">
          <p className="font-heading text-3xl font-bold">See every hour you&apos;ve put into getting better.</p>
          <div className="card flex flex-col gap-4 p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Flame className="size-5 fill-streak/30 text-streak" aria-hidden /> Small sessions add up
            </p>
            <Mosaic />
          </div>
        </div>
        <p className="text-sm text-text-secondary">Even ten minutes counts.</p>
      </aside>

      <Main className="flex flex-col items-center justify-center p-6">
        <div className="rise flex w-full max-w-sm flex-col gap-6">
          <Link href="/" className="lg:hidden"><Logo /></Link>
          <div>
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="mt-1 text-text-secondary">{intro}</p>
          </div>
          {children}
          <nav className="flex flex-col items-center text-sm">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="flex min-h-11 items-center font-semibold text-accent hover:underline">
                {link.label}
              </Link>
            ))}
            <Link href="/accessibility" className="flex min-h-11 items-center text-text-secondary hover:text-text-primary">Accessibility</Link>
          </nav>
        </div>
      </Main>
    </div>
  );
}
