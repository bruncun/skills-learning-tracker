import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { getInvalidSignInFocusTarget } from "./sign-in-form";
import { SignInFormView } from "./sign-in-form-view";

const idleProperties = {
  email: "",
  fieldError: null,
  message: null,
  next: "/dashboard",
  pending: false,
  status: "idle" as const,
};

describe("SignInFormView", () => {
  it("selects the email field after server validation", () => {
    const focus = vi.fn();
    const getElementById = vi.fn(() => ({ focus }) as unknown as HTMLElement);

    const target = getInvalidSignInFocusTarget("Enter a valid email address.", getElementById);

    expect(getElementById).toHaveBeenCalledWith("email");
    expect(target).toEqual({ focus });
  });

  it("associates field errors and preserves the entered email", () => {
    const markup = renderToStaticMarkup(
      <SignInFormView
        {...idleProperties}
        email="name@example.com"
        fieldError="Enter a valid email address."
        status="error"
      />,
    );

    expect(markup).toContain('value="name@example.com"');
    expect(markup).toContain('aria-describedby="email-error"');
    expect(markup).toContain('aria-invalid="true"');
  });

  it("renders request feedback before the field and disables the pending submit", () => {
    const markup = renderToStaticMarkup(
      <SignInFormView
        {...idleProperties}
        message="Your sign-in link is on its way. Check your inbox to keep going."
        pending
        status="sent"
      />,
    );

    expect(markup).toContain("inline-feedback--success");
    expect(markup).toContain("Sending your link…");
    expect(markup).toContain("disabled");
    expect(markup.indexOf("inline-feedback--success")).toBeLessThan(markup.indexOf('id="email"'));
  });
});
