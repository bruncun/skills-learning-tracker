import { signInCopy } from "./auth-contract";
import { z } from "zod";

export const emailSchema = z.string().trim().email(signInCopy.validationFailure);

export function getEmailValidationError(email: string): string | null {
  const result = emailSchema.safeParse(email);
  return result.success ? null : (result.error.issues[0]?.message ?? signInCopy.validationFailure);
}
