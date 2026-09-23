import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TopBar } from "./top-bar";

describe("TopBar", () => {
  it("renders brand, action, and end-content slots", () => {
    const markup = renderToStaticMarkup(
      <TopBar action="Timer" brand="Skills" endContent={<span>AB</span>} />,
    );

    expect(markup).toContain("Skills");
    expect(markup).toContain("Timer");
    expect(markup).toContain("AB");
  });
});
