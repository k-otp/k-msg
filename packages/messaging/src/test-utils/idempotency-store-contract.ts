import { describe, expect, test } from "bun:test";
import type {
  IdempotencyRecord,
  IdempotencyStore,
} from "../idempotency/types.js";

const NOW = 1_800_000_000_000;

function record(
  key: string,
  token: string,
  overrides: Partial<IdempotencyRecord> = {},
): IdempotencyRecord {
  return {
    key,
    token,
    fingerprint: "fp",
    state: "in_progress",
    messageId: `msg-${token}`,
    createdAt: NOW,
    expiresAt: NOW + 60_000,
    ...overrides,
  };
}

/**
 * The behaviour every IdempotencyStore must have. A store adapter runs it
 * with a factory that returns an empty store.
 */
export function describeIdempotencyStoreContract(
  name: string,
  createStore: () => IdempotencyStore | Promise<IdempotencyStore>,
): void {
  describe(`${name} (IdempotencyStore contract)`, () => {
    test("claims a free key and reports the live record for a taken one", async () => {
      const store = await createStore();

      expect(await store.claim(record("k", "t1"), NOW)).toBeUndefined();
      const taken = await store.claim(record("k", "t2"), NOW);

      expect(taken).toMatchObject({
        key: "k",
        token: "t1",
        state: "in_progress",
      });
    });

    test("lets exactly one of concurrent claims for a key win", async () => {
      const store = await createStore();
      const outcomes = await Promise.all(
        Array.from({ length: 16 }, (_, i) =>
          store.claim(record("race", `t${i}`), NOW),
        ),
      );

      expect(outcomes.filter((outcome) => outcome === undefined)).toHaveLength(
        1,
      );
    });

    test("replaces an expired record", async () => {
      const store = await createStore();
      await store.claim(record("k", "old", { expiresAt: NOW + 10 }), NOW);

      expect(await store.claim(record("k", "new"), NOW + 10)).toBeUndefined();
      expect(await store.claim(record("k", "x"), NOW + 11)).toMatchObject({
        token: "new",
      });
    });

    test("settles only the claim that holds the token", async () => {
      const store = await createStore();
      await store.claim(record("k", "t1"), NOW);

      await store.settle("k", "other", {
        state: "succeeded",
        expiresAt: NOW + 60_000,
      });
      expect(await store.claim(record("k", "probe"), NOW)).toMatchObject({
        state: "in_progress",
      });

      await store.settle("k", "t1", {
        state: "succeeded",
        result: {
          messageId: "msg-t1",
          providerId: "p",
          status: "SENT",
          type: "SMS",
          to: "01012345678",
        },
        expiresAt: NOW + 60_000,
      });
      expect(await store.claim(record("k", "probe"), NOW)).toMatchObject({
        state: "succeeded",
        result: { messageId: "msg-t1", status: "SENT" },
      });
    });

    test("keeps an outcome-unknown settlement and its error", async () => {
      const store = await createStore();
      await store.claim(record("k", "t1"), NOW);
      await store.settle("k", "t1", {
        state: "outcome_unknown",
        error: { code: "PROVIDER_ERROR", message: "5xx" },
        expiresAt: NOW + 60_000,
      });

      expect(await store.claim(record("k", "probe"), NOW)).toMatchObject({
        state: "outcome_unknown",
        error: { code: "PROVIDER_ERROR" },
        messageId: "msg-t1",
      });
    });

    test("releases only the claim that holds the token", async () => {
      const store = await createStore();
      await store.claim(record("k", "t1"), NOW);

      await store.release("k", "other");
      expect(await store.claim(record("k", "probe"), NOW)).toBeDefined();

      await store.release("k", "t1");
      expect(await store.claim(record("k", "t2"), NOW)).toBeUndefined();
    });

    test("keeps keys apart", async () => {
      const store = await createStore();

      expect(await store.claim(record("a", "t1"), NOW)).toBeUndefined();
      expect(await store.claim(record("b", "t2"), NOW)).toBeUndefined();
    });
  });
}
