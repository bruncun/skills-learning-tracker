import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "./button";
import { InlineFeedback } from "./inline-feedback";
import { SelectField } from "./select-field";
import { TextField } from "./text-field";

describe("shared UI primitives", () => {
  it("keeps native disabled button behavior", () => {
    expect(renderToStaticMarkup(<Button disabled>Continue</Button>)).toContain("disabled");
  });

  it("associates text-field labels, hints, and errors", () => {
    const markup = renderToStaticMarkup(
      <TextField
        error="Enter a valid email."
        hint="We use this to sign you in."
        id="email"
        label="Email"
        required
      />,
    );

    expect(markup).toContain('for="email"');
    expect(markup).toContain('aria-describedby="email-hint email-error"');
    expect(markup).toContain('aria-invalid="true"');
  });

  it("associates select errors with the control", () => {
    const markup = renderToStaticMarkup(
      <SelectField error="Choose a level." id="level" label="Level">
        <option>Beginner</option>
      </SelectField>,
    );

    expect(markup).toContain('aria-describedby="level-error"');
    expect(markup).toContain('id="level-error"');
  });

  it("uses alert semantics for error feedback", () => {
    expect(
      renderToStaticMarkup(<InlineFeedback severity="error">Failed</InlineFeedback>),
    ).toContain('role="alert"');
  });
});
