import type { ErrorEvent } from "@sentry/browser";
import { describe, expect, it } from "vitest";
import { connectionDropped, toError } from "./report";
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

describe("connectionDropped", () => {
  it.each([
    new TypeError("Load failed"),
    new TypeError("Failed to fetch"),
    new TypeError("NetworkError when attempting to fetch resource."),
    new DOMException("Fetch is aborted", "AbortError"),
    new DOMException("The operation timed out.", "TimeoutError"),
  ])("leaves out %s", (error) => {
    expect(connectionDropped(toError(error))).toBe(true);
  });
  it.each([
    new Error("practice answered 502"),
    new TypeError("Cannot read properties of null (reading 'find')"),
    new TypeError("Failed to fetch dynamically imported module: https://example.com/a.js"),
  ])("still reports %s", (error) => {
    expect(connectionDropped(toError(error))).toBe(false);
  });
});

describe("scrub", () => {
  it("removes the reset secret from addresses", () => {
    const address = "https://example.com/reset-password";
    const event = { request: { url: `${address}?token=secret`, headers: { Referer: `${address}?token=secret#x` } } } as unknown as ErrorEvent;
    expect(scrub(event).request).toEqual({ url: address, headers: { Referer: address } });
  });
});
