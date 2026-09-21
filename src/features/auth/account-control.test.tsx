import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AccountControl } from "./account-control";

describe("AccountControl", () => {
  it("places the profile mark after the sign-out control", () => {
    const markup = renderToStaticMarkup(
      <AccountControl authenticatedEmail="avery@example.com" signOutAction={() => {}} />,
    );

    expect(markup.indexOf(">Sign out</button>")).toBeLessThan(
      markup.indexOf('aria-label="Signed in as avery@example.com"'),
    );
  });
});
