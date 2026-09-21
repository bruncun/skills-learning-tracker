import { describe, expect, it } from "vitest";

import { emailSchema, getEmailValidationError, normalizeEmail } from "./email";

describe("getEmailValidationError", () => {
  it("accepts a valid email address", () => {
    expect(getEmailValidationError("learner@example.com")).toBeNull();
    expect(emailSchema.safeParse({ email: "learner@example.com" }).success).toBe(true);
    expect(normalizeEmail(" learner@example.com ")).toEqual({
      ok: true,
      value: "learner@example.com",
    });
  });

  it("returns the feature validation message for an invalid email address", () => {
    expect(getEmailValidationError("not-an-email")).toBe("Enter a valid email address.");
    expect(emailSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });
});
