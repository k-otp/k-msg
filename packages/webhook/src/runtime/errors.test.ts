import { describe, expect, test } from "bun:test";
import { WebhookEndpointConflictError } from "./errors.js";

type ErrorsModule = typeof import("./errors.js");

describe("WebhookEndpointConflictError", () => {
  // The build bundles each entry point on its own, so the root and
  // @k-msg/webhook/adapters/cloudflare each carry a copy of this class. A
  // query string makes Bun load such a second copy.
  test("instanceof recognizes an error thrown by another copy of the class", async () => {
    const specifier = "./errors.ts?another-bundle";
    const copy = (await import(specifier)) as ErrorsModule;
    expect(copy.WebhookEndpointConflictError).not.toBe(
      WebhookEndpointConflictError,
    );

    const fromCopy = new copy.WebhookEndpointConflictError(
      "url",
      "https://example.com/hook",
      "first",
    );

    expect(fromCopy instanceof WebhookEndpointConflictError).toBe(true);
    expect(
      new WebhookEndpointConflictError("id", "a", "a") instanceof
        copy.WebhookEndpointConflictError,
    ).toBe(true);
  });

  test("the message leaves out the URL, which may hold a token", () => {
    // Built at run time: Bun.inspect() of an error also prints the source
    // lines around where it was created.
    const token = ["token", "abc123"].join("-");
    const url = `https://hooks.example.com/services/T0/B0/${token}`;
    const error = new WebhookEndpointConflictError("url", url, "first");

    expect(error.message).not.toContain(token);
    expect(error.message).toContain("first");
    expect(error.value).toBe(url);
    // Loggers print an error's own enumerable properties as well.
    expect(Object.keys(error)).not.toContain("value");
    expect(JSON.stringify(error)).not.toContain(token);
    expect(Bun.inspect(error)).not.toContain(token);
  });

  test("instanceof rejects other errors", () => {
    const lookalike = Object.assign(new Error("conflict"), {
      name: "WebhookEndpointConflictError",
      field: "url",
    });

    expect(lookalike instanceof WebhookEndpointConflictError).toBe(false);
    const nothing: unknown = null;
    expect(nothing instanceof WebhookEndpointConflictError).toBe(false);
  });

  test("a subclass keeps ordinary instanceof", () => {
    class NarrowConflict extends WebhookEndpointConflictError {}

    expect(new NarrowConflict("id", "a", "a")).toBeInstanceOf(
      WebhookEndpointConflictError,
    );
    expect(
      new WebhookEndpointConflictError("id", "a", "a") instanceof
        NarrowConflict,
    ).toBe(false);
  });
});
