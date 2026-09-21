import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "./button";
import { InlineFeedback } from "./inline-feedback";
import { SelectField } from "./select-field";
import { TextField } from "./text-field";
import { TextareaField } from "./textarea-field";

describe("shared UI primitives", () => {
  it("keeps native disabled button behavior", () => {
    const markup = renderToStaticMarkup(<Button disabled>Continue</Button>);

    expect(markup).toContain("disabled");
    expect(markup).toContain("min-h-11");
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
    expect(markup).toContain("appearance-none");
    expect(markup).toContain('aria-hidden="true"');
  });

  it("associates textarea guidance and errors with the control", () => {
    const markup = renderToStaticMarkup(
      <TextareaField error="Keep notes brief." hint="Optional." id="notes" label="Notes" />,
    );

    expect(markup).toContain('for="notes"');
    expect(markup).toContain('aria-describedby="notes-hint notes-error"');
    expect(markup).toContain("<textarea");
  });

  it("uses distinct severity presentation and alert semantics", () => {
    const info = renderToStaticMarkup(<InlineFeedback>Information</InlineFeedback>);
    const success = renderToStaticMarkup(
      <InlineFeedback severity="success">Success</InlineFeedback>,
    );
    const error = renderToStaticMarkup(<InlineFeedback severity="error">Failed</InlineFeedback>);

    expect(info).toContain("inline-feedback--info");
    expect(success).toContain("inline-feedback--success");
    expect(error).toContain("inline-feedback--error");
    expect(error).toContain('role="alert"');
  });
});
