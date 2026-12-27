"use client";

import Link from "next/link";
import { useState } from "react";

type Field = {
  name: string;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
};

export type Result = { error?: string | null; message?: string };

export function AuthForm({
  title,
  fields,
  submitLabel,
  onSubmit,
  links = [],
}: {
  title: string;
  fields: Field[];
  submitLabel: string;
  onSubmit: (values: Record<string, string>) => Promise<Result>;
  links?: { href: string; label: string }[];
}) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<Result>({});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setPending(true);
    setResult({});
    try {
      setResult(await onSubmit(values));
    } catch {
      setResult({ error: "Couldn't reach the server. Check your connection and try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {fields.map((field) => (
          <label key={field.name} className="flex flex-col gap-1 text-sm font-medium">
            {field.label}
            <input
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              minLength={field.autoComplete === "new-password" ? 8 : undefined}
              required
              className="min-h-11 rounded-md border border-border bg-surface px-3 text-base"
            />
          </label>
        ))}
        <p role="alert" className="text-sm text-error empty:hidden">{result.error}</p>
        <p role="status" className="text-sm text-text-secondary empty:hidden">{result.message}</p>
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-md bg-accent px-4 font-semibold text-bg-primary hover:bg-accent-hover disabled:opacity-60"
        >
          {pending ? "Working…" : submitLabel}
        </button>
      </form>
      <nav className="flex flex-col gap-1 text-sm">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="py-2 text-accent underline">
            {link.label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
