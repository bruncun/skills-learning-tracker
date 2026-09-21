import { signInCopy } from "./auth-contract";
import { zodFieldErrors } from "@/lib/zod-field-errors";
import { z } from "zod";

export const emailSchema = z.object({
  email: z.string().trim().email(signInCopy.validationFailure),
});

export function normalizeEmail(
  email: string,
): { ok: true; value: string } | { ok: false; message: string } {
  const result = emailSchema.safeParse({ email });
  if (result.success) return { ok: true, value: result.data.email };
  return {
    ok: false,
    message: zodFieldErrors(result.error, ["email"]).email ?? signInCopy.validationFailure,
  };
}

export function getEmailValidationError(email: string): string | null {
  const result = normalizeEmail(email);
  return result.ok ? null : result.message;
}
