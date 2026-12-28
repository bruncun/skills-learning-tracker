"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import type { Result, Values } from "@/lib/auth-actions";
import { claimGuestPractice, clearClaim } from "@/lib/guest-store";
import { report } from "@/lib/report";
import { RequiredLabel } from "./ui";

type Field = {
  name: string;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
};

function problem(field: Field, value: string) {
  if (!value.trim()) return `Enter your ${field.name === "password" ? "password" : field.name}.`;
  if (field.type === "email" && !/^\S+@\S+\.\S+$/.test(value)) return "Enter a valid email address.";
  if (field.autoComplete === "new-password" && value.length < 8) return "Use at least 8 characters.";
  return "";
}

export function AuthForm({
  fields,
  submitLabel,
  onSubmit,
  keepsDemo,
}: {
  fields: Field[];
  submitLabel: string;
  onSubmit: (values: Values) => Promise<Result>;
  /** What was logged in the demo moves to the new account. */
  keepsDemo?: boolean;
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
    // before the request: the dashboard can open as soon as the session exists
    if (keepsDemo) claimGuestPractice();
    const token = new URLSearchParams(window.location.search).get("token") ?? ""; // from a reset link
    const answer = await onSubmit({ ...values, token }).catch((cause): Result => {
      report(cause, submitLabel.toLowerCase());
      return { error: "Couldn't reach the server. Check your connection and try again." };
    });
    if (answer.error && keepsDemo) clearClaim();
    // a full page load, so no password stays behind in a hidden page
    if (answer.next) return window.location.replace(answer.next);
    setResult(answer);
    setPending(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {fields.map((field) => {
        const password = field.type === "password";
        const error = errors[field.name];
        return (
          <div key={field.name}>
            <RequiredLabel htmlFor={field.name}>{field.label}</RequiredLabel>
            <div className="relative">
              <input
                id={field.name}
                name={field.name}
                required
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
  );
}
