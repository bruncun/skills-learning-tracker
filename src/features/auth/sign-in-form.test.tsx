import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { focusInvalidSignInField } from "./sign-in-form";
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
  it("moves focus to the invalid email field after server validation", () => {
    const focus = vi.fn();
    const getElementById = vi.fn(() => ({ focus }) as unknown as HTMLElement);

    focusInvalidSignInField("Enter a valid email address.", getElementById);

    expect(getElementById).toHaveBeenCalledWith("email");
    expect(focus).toHaveBeenCalledOnce();
  });

  it("uses the shared field and button controls", () => {
    const markup = renderToStaticMarkup(<SignInFormView {...idleProperties} />);

    expect(markup).toContain('for="email"');
    expect(markup).toContain('name="next"');
    expect(markup).toContain("noValidate");
    expect(markup).toContain("rounded-[var(--radius-md)]");
    expect(markup).toContain("Continue with email");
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
