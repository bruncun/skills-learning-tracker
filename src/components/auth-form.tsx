"use client";

import { Eye, EyeOff, Flame } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { report } from "@/lib/report";
import { Logo } from "./ui";

type Field = {
  name: string;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
};

export type Result = { error?: string | null; message?: string };

function problem(field: Field, value: string) {
  if (!value.trim()) return `Enter your ${field.name === "password" ? "password" : field.name}.`;
  if (field.type === "email" && !/^\S+@\S+\.\S+$/.test(value)) return "Enter a valid email address.";
  if (field.autoComplete === "new-password" && value.length < 8) return "Use at least 8 characters.";
  return "";
}

// A decorative sample of the heatmap; the pattern is fixed so server and client match.
const SHADES = ["bg-heatmap-empty", "bg-heatmap-light", "bg-heatmap-medium", "bg-heatmap-heavy"];
function Mosaic() {
  return (
    <div aria-hidden className="grid grid-flow-col grid-rows-7 gap-1.5">
      {Array.from({ length: 7 * 16 }, (_, i) => {
        const noise = (i * 37 + 11) % 17;
        const recency = Math.floor(i / 7) / 16;
        const shade = noise / 17 > 0.85 - recency ? 1 + (noise % 3) : 0;
        return <span key={i} className={`aspect-square rounded-[4px] ${SHADES[shade]}`} />;
      })}
    </div>
  );
}

export function AuthForm({
  title,
  intro,
  fields,
  submitLabel,
  onSubmit,
  links = [],
}: {
  title: string;
  intro: string;
  fields: Field[];
  submitLabel: string;
  onSubmit: (values: Record<string, string>) => Promise<Result>;
  links?: { href: string; label: string }[];
}) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<Result>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reveal, setReveal] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const found = Object.fromEntries(fields.map((f) => [f.name, problem(f, values[f.name])]).filter(([, message]) => message));
    setErrors(found);
    setResult({});
    const first = Object.keys(found)[0];
    if (first) return (form.elements.namedItem(first) as HTMLInputElement).focus();

    setPending(true);
    try {
      setResult(await onSubmit(values));
    } catch (error) {
      // the auth client throws when the server says no (a wrong password, say), with the reason
      const { status, message } = error as { status?: number; message?: string };
      const refused = status && status >= 400 && status < 500 && message;
      if (!refused) report(error, submitLabel.toLowerCase());
      setResult({ error: refused ? message : "Couldn't reach the server. Check your connection and try again." });
    } finally {
      setPending(false);
    }
  }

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

      <main className="flex flex-col items-center justify-center p-6">
        <div className="rise flex w-full max-w-sm flex-col gap-6">
          <Link href="/" className="lg:hidden"><Logo /></Link>
          <div>
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="mt-1 text-text-secondary">{intro}</p>
          </div>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            {fields.map((field) => {
              const password = field.type === "password";
              const error = errors[field.name];
              return (
                <div key={field.name}>
                  <label htmlFor={field.name} className="mb-2 block text-sm font-semibold">{field.label}</label>
                  <div className="relative">
                    <input
                      id={field.name}
                      name={field.name}
                      type={password && reveal ? "text" : field.type}
                      autoComplete={field.autoComplete}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? `${field.name}-error` : undefined}
                      className={`field ${password ? "pr-12" : ""}`}
                    />
                    {password && (
                      <button
                        type="button"
                        aria-label={reveal ? "Hide password" : "Show password"}
                        onClick={() => setReveal(!reveal)}
                        className="absolute top-0.5 right-0.5 flex size-11 items-center justify-center rounded-lg text-text-secondary"
                      >
                        {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    )}
                  </div>
                  {error && <p id={`${field.name}-error`} className="mt-1.5 text-sm text-error">{error}</p>}
                </div>
              );
            })}
            <p role="alert" className="rounded-xl bg-error/10 px-4 py-3 text-sm text-error empty:hidden">{result.error}</p>
            <p role="status" className="rounded-xl bg-accent-subtle px-4 py-3 text-sm empty:hidden">{result.message}</p>
            <button type="submit" disabled={pending} className="btn btn-primary min-h-12 disabled:opacity-60">
              {pending ? "Working…" : submitLabel}
            </button>
          </form>
          <nav className="flex flex-col items-center text-sm">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="flex min-h-11 items-center font-semibold text-accent hover:underline">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </main>
    </div>
  );
}
