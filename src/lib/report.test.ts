import type { ErrorEvent } from "@sentry/browser";
import { describe, expect, it } from "vitest";
import { toError } from "./report";
import { scrub } from "./sentry";

describe("toError", () => {
  it("leaves out database details, which can quote what someone typed", () => {
    const error = toError({ code: "23514", message: "violates check constraint", details: "Failing row contains (Guitar)" });
    expect(error.message).toBe("23514: violates check constraint");
    expect(JSON.stringify(error, Object.getOwnPropertyNames(error))).not.toContain("Guitar");
  });
  it("keeps real errors, and copes with nothing at all", () => {
    const error = new TypeError("Failed to fetch");
    expect(toError(error)).toBe(error);
    expect(toError(undefined).message).toBe("Unknown error");
  });
});

describe("scrub", () => {
  it("removes the reset secret from addresses", () => {
    const address = "https://example.com/reset-password";
    const event = { request: { url: `${address}?token=secret`, headers: { Referer: `${address}?token=secret#x` } } } as unknown as ErrorEvent;
    expect(scrub(event).request).toEqual({ url: address, headers: { Referer: address } });
  });
});
