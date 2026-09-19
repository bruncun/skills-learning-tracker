import { describe, expect, it } from "vitest";

import { emailSchema, getEmailValidationError } from "./email";

describe("getEmailValidationError", () => {
  it("accepts a valid email address", () => {
    expect(getEmailValidationError("learner@example.com")).toBeNull();
    expect(emailSchema.safeParse("learner@example.com").success).toBe(true);
  });

  it("returns the feature validation message for an invalid email address", () => {
    expect(getEmailValidationError("not-an-email")).toBe("Enter a valid email address.");
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
  });
});
