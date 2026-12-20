import { describe, expect, test } from "bun:test";
import { describeIdempotencyStoreContract } from "../test-utils/idempotency-store-contract.js";
import { InMemoryIdempotencyStore } from "./memory-store.js";
import type { IdempotencyRecord } from "./types.js";

describeIdempotencyStoreContract(
  "InMemoryIdempotencyStore",
  () => new InMemoryIdempotencyStore(),
);

const record = (
  key: string,
  overrides: Partial<IdempotencyRecord> = {},
): IdempotencyRecord => ({
  key,
  token: key,
  fingerprint: "fp",
  state: "succeeded",
  messageId: key,
  createdAt: 0,
  expiresAt: 1_000,
  ...overrides,
});

describe("InMemoryIdempotencyStore bounds", () => {
  test("drops expired, then the oldest settled records past maxEntries", async () => {
    const store = new InMemoryIdempotencyStore({ maxEntries: 3 });
    await store.claim(record("expired", { expiresAt: 5 }), 0);
    await store.claim(record("pending", { state: "in_progress" }), 0);
    await store.claim(record("old"), 0);
    await store.claim(record("new"), 10);
    await store.claim(record("newest"), 10);

    expect(store.size).toBe(3);
    // The in-progress record is never evicted.
    expect(
      await store.claim(record("pending", { token: "x" }), 10),
    ).toBeDefined();
    expect(
      await store.claim(record("expired", { token: "x" }), 10),
    ).toBeUndefined();
  });

  test("prune drops expired records", async () => {
    let now = 0;
    const store = new InMemoryIdempotencyStore({ now: () => now });
    await store.claim(record("a", { expiresAt: 5 }), 0);
    await store.claim(record("b", { expiresAt: 50 }), 0);

    now = 10;
    expect(store.prune()).toBe(1);
    expect(store.size).toBe(1);
  });
});
