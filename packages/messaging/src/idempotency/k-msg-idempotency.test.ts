import { describe, expect, test } from "bun:test";
import {
  fail,
  KMsgError,
  KMsgErrorCode,
  type MessageRepository,
  ok,
  type Provider,
  type Result,
  type SendOptions,
  type SendResult,
} from "@k-msg/core";
import { KMsg, type KMsgConfig } from "../k-msg.js";
import { InMemoryIdempotencyStore } from "./memory-store.js";
import type { IdempotencyStore } from "./types.js";

type Outcome = Result<SendResult, KMsgError> | (() => never);

function createProvider(outcomes: Outcome[] = []) {
  const sent: SendOptions[] = [];
  const provider: Provider = {
    id: "p",
    name: "P",
    supportedTypes: ["SMS", "LMS", "MMS"] as const,
    healthCheck: async () => ({ healthy: true, issues: [] }),
    send: async (options) => {
      sent.push(options);
      const next = outcomes.shift();
      if (typeof next === "function") return next();
      return (
        next ??
        ok({
          messageId: options.messageId ?? "id",
          providerId: "p",
          providerMessageId: `pm-${sent.length}`,
          status: "SENT" as const,
          type: options.type,
          to: options.to,
          raw: { big: "payload" },
        })
      );
    },
  };
  return { provider, sent };
}

const sms = (overrides: Record<string, unknown> = {}) => ({
  to: "01012345678",
  text: "인증번호 123456",
  idempotencyKey: "otp:01012345678:1",
  ...overrides,
});

function createKMsg(
  provider: Provider,
  idempotency: KMsgConfig["idempotency"] = {
    store: new InMemoryIdempotencyStore(),
  },
  hooks: KMsgConfig["hooks"] = {},
) {
  return new KMsg({ providers: [provider], idempotency, hooks });
}

const providerError = () =>
  fail(new KMsgError(KMsgErrorCode.PROVIDER_ERROR, "IWINV answered 502"));

describe("KMsg idempotency", () => {
  test("without a store the key is ignored", async () => {
    const { provider, sent } = createProvider();
    const kmsg = new KMsg({ providers: [provider] });

    await kmsg.send(sms());
    await kmsg.send(sms());

    expect(sent).toHaveLength(2);
  });

  test("replays the first result for the same key and sends once", async () => {
    const { provider, sent } = createProvider();
    const calls: string[] = [];
    const kmsg = createKMsg(provider, undefined, {
      onBeforeSend: () => {
        calls.push("before");
      },
      onSuccess: () => {
        calls.push("success");
      },
    });

    const first = await kmsg.send(sms());
    const second = await kmsg.send(sms());

    expect(sent).toHaveLength(1);
    if (first.isFailure || second.isFailure)
      throw new Error("expected success");
    expect(second.value.messageId).toBe(first.value.messageId);
    expect(second.value.providerMessageId).toBe("pm-1");
    expect(second.value).not.toHaveProperty("raw");
    expect(second.value.warnings?.map((w) => w.code)).toEqual([
      "IDEMPOTENT_REPLAY",
    ]);
    // A replay sends nothing, so it fires no hooks.
    expect(calls).toEqual(["before", "success"]);
  });

  test("the key is what matches: a new messageId does not make a new send", async () => {
    const { provider, sent } = createProvider();
    const kmsg = createKMsg(provider);

    await kmsg.send(sms({ messageId: "a" }));
    const second = await kmsg.send(sms({ messageId: "b" }));

    expect(sent).toHaveLength(1);
    expect(second.isSuccess && second.value.messageId).toBe("a");
  });

  test("a different request under the same key is KEY_REUSED", async () => {
    const { provider, sent } = createProvider();
    const kmsg = createKMsg(provider);

    await kmsg.send(sms());
    const second = await kmsg.send(sms({ text: "인증번호 654321" }));

    expect(sent).toHaveLength(1);
    if (second.isSuccess) throw new Error("expected a conflict");
    expect(second.error.code).toBe(KMsgErrorCode.IDEMPOTENCY_CONFLICT);
    expect(second.error.details).toMatchObject({ reason: "KEY_REUSED" });
  });

  test("a duplicate in flight is IN_PROGRESS, also inside one batch", async () => {
    const { provider, sent } = createProvider();
    let releaseSend: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      releaseSend = resolve;
    });
    const slow: Provider = {
      ...provider,
      send: async (options) => {
        await gate;
        return provider.send(options);
      },
    };
    const kmsg = createKMsg(slow);

    const pending = kmsg.send([sms(), sms()]);
    // Let both items claim before the first send settles.
    await Bun.sleep(20);
    releaseSend();
    const batch = await pending;

    expect(sent).toHaveLength(1);
    const outcomes = batch.results.map((r) =>
      r.isSuccess ? "ok" : (r.error.details?.reason as string),
    );
    expect(outcomes.sort()).toEqual(["IN_PROGRESS", "ok"]);
  });

  test("a batch item after the first one settled is a replay", async () => {
    const { provider, sent } = createProvider();
    const kmsg = createKMsg(provider);

    await kmsg.send(sms());
    const batch = await kmsg.send([sms(), sms()]);

    expect(sent).toHaveLength(1);
    expect(batch.results.every((r) => r.isSuccess)).toBe(true);
  });

  test("a refused send frees the key", async () => {
    const { provider, sent } = createProvider([
      fail(new KMsgError(KMsgErrorCode.INVALID_REQUEST, "13: sender")),
    ]);
    const kmsg = createKMsg(provider);

    const first = await kmsg.send(sms());
    const second = await kmsg.send(sms());

    expect(first.isFailure).toBe(true);
    expect(second.isSuccess).toBe(true);
    expect(sent).toHaveLength(2);
  });

  test("an unknown outcome holds the key by default", async () => {
    const { provider, sent } = createProvider([providerError()]);
    const kmsg = createKMsg(provider);

    const first = await kmsg.send(sms({ messageId: "m1" }));
    const second = await kmsg.send(sms());

    expect(first.isFailure && first.error.code).toBe(
      KMsgErrorCode.PROVIDER_ERROR,
    );
    expect(sent).toHaveLength(1);
    if (second.isSuccess) throw new Error("expected a conflict");
    expect(second.error.code).toBe(KMsgErrorCode.IDEMPOTENCY_CONFLICT);
    expect(second.error.details).toMatchObject({
      reason: "OUTCOME_UNKNOWN",
      messageId: "m1",
      originalCode: "PROVIDER_ERROR",
    });
  });

  test('onUnknownOutcome "release" lets the retry send', async () => {
    const { provider, sent } = createProvider([providerError()]);
    const kmsg = createKMsg(provider, {
      store: new InMemoryIdempotencyStore(),
      onUnknownOutcome: "release",
    });

    await kmsg.send(sms());
    const second = await kmsg.send(sms());

    expect(second.isSuccess).toBe(true);
    expect(sent).toHaveLength(2);
  });

  test("a key expires after ttlMs", async () => {
    const { provider, sent } = createProvider();
    const kmsg = createKMsg(provider, {
      store: new InMemoryIdempotencyStore(),
      ttlMs: 5,
    });

    await kmsg.send(sms());
    await Bun.sleep(15);
    await kmsg.send(sms());

    expect(sent).toHaveLength(2);
  });

  test("a hook that aborts the send frees the key", async () => {
    const { provider, sent } = createProvider();
    let abort = true;
    const kmsg = createKMsg(provider, undefined, {
      onBeforeSend: () => {
        if (abort) throw new Error("blocked");
      },
    });

    await expect(kmsg.send(sms())).rejects.toThrow("blocked");
    abort = false;
    const second = await kmsg.send(sms());

    expect(second.isSuccess).toBe(true);
    expect(sent).toHaveLength(1);
  });

  test("a throw after the provider accepted the send holds the key", async () => {
    const { provider, sent } = createProvider();
    const repo: MessageRepository = {
      save: async () => ok("record-1"),
      update: async () => {
        throw new Error("database down");
      },
      find: async () => ok(null),
    };
    const kmsg = new KMsg({
      providers: [provider],
      idempotency: { store: new InMemoryIdempotencyStore() },
      persistence: { strategy: "full", repo },
    });

    await expect(kmsg.send(sms())).rejects.toThrow("database down");
    const second = await kmsg.send(sms());

    expect(sent).toHaveLength(1);
    if (second.isSuccess) throw new Error("expected a conflict");
    expect(second.error.details).toMatchObject({
      reason: "OUTCOME_UNKNOWN",
      originalCode: "UNKNOWN_ERROR",
    });
  });

  test("a different image of the same size under the same key is KEY_REUSED", async () => {
    const { provider, sent } = createProvider();
    const kmsg = createKMsg(provider);
    const mms = (bytes: number[]) => ({
      type: "MMS" as const,
      to: "01012345678",
      text: "photo",
      idempotencyKey: "mms-1",
      media: {
        image: {
          blob: new Blob([new Uint8Array(bytes)], { type: "image/jpeg" }),
        },
      },
    });

    await kmsg.send(mms([1, 2, 3]));
    const same = await kmsg.send(mms([1, 2, 3]));
    const different = await kmsg.send(mms([4, 5, 6]));

    expect(sent).toHaveLength(1);
    expect(same.isSuccess).toBe(true);
    if (different.isSuccess) throw new Error("expected a conflict");
    expect(different.error.details).toMatchObject({ reason: "KEY_REUSED" });
  });

  test("a store that cannot claim fails the send without sending", async () => {
    const { provider, sent } = createProvider();
    const store: IdempotencyStore = {
      claim: async () => {
        throw new Error("D1 unavailable");
      },
      settle: async () => {},
      release: async () => {},
    };
    const kmsg = createKMsg(provider, { store });

    const result = await kmsg.send(sms());

    expect(sent).toHaveLength(0);
    if (result.isSuccess) throw new Error("expected a failure");
    expect(result.error.code).toBe(KMsgErrorCode.UNKNOWN_ERROR);
    expect(result.error.details).toMatchObject({
      reason: "IDEMPOTENCY_STORE_UNAVAILABLE",
    });
  });

  test("a store that cannot settle leaves the send result as it is", async () => {
    const { provider, sent } = createProvider();
    const memory = new InMemoryIdempotencyStore();
    const store: IdempotencyStore = {
      claim: (record, now) => memory.claim(record, now),
      settle: async () => {
        throw new Error("write failed");
      },
      release: (key, token) => memory.release(key, token),
    };
    const originalError = console.error;
    const logged: unknown[] = [];
    console.error = (...args: unknown[]) => {
      logged.push(args[0]);
    };
    try {
      const result = await createKMsg(provider, { store }).send(sms());

      expect(result.isSuccess).toBe(true);
      expect(sent).toHaveLength(1);
      expect(String(logged[0])).toContain("failed to settle");
    } finally {
      console.error = originalError;
    }
  });

  test("rejects an invalid config", () => {
    const { provider } = createProvider();
    expect(() =>
      createKMsg(provider, {
        store: new InMemoryIdempotencyStore(),
        ttlMs: 0,
      }),
    ).toThrow("ttlMs");
  });
});
