import type { z } from "zod";

export function zodFieldErrors<Field extends string>(
  error: z.ZodError,
  fields: readonly Field[],
): Partial<Record<Field, string>> {
  const allowedFields = new Set<string>(fields);

  return error.issues.reduce<Partial<Record<Field, string>>>((errors, issue) => {
    const field = issue.path[0];
    if (typeof field === "string" && allowedFields.has(field) && !errors[field as Field])
      errors[field as Field] = issue.message;
    return errors;
  }, {});
}
