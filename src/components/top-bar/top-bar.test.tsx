import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TopBar } from "./top-bar";

describe("TopBar", () => {
  it("renders brand and end-content slots", () => {
    const markup = renderToStaticMarkup(<TopBar brand="Skills" endContent={<span>AB</span>} />);

    expect(markup).toContain("Skills");
    expect(markup).toContain("AB");
  });
});
