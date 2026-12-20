import { afterEach, describe, expect, jest, test } from "bun:test";
import {
  ErrorUtils,
  fail,
  KMsgError,
  KMsgErrorCode,
  ok,
  type Provider,
  type ProviderRequestContext,
  type Result,
  type SendOptions,
  type SendResult,
} from "@k-msg/core";
import { InMemoryIdempotencyStore } from "./idempotency/memory-store.js";
import { KMsg } from "./k-msg.js";
import { combineAbortSignals } from "./shared/send-timeout.js";

type SendImpl = (
  options: SendOptions,
  context: ProviderRequestContext | undefined,
) => Promise<Result<SendResult, KMsgError>>;

function sent(options: SendOptions): Result<SendResult, KMsgError> {
  return ok({
    messageId: options.messageId ?? "id",
    status: "SENT" as const,
    providerId: "slow",
    type: options.type,
    to: options.to,
  });
}

function createProvider(
  impl: SendImpl,
  extra: Record<string, unknown> = {},
): {
  provider: Provider;
  calls: Array<ProviderRequestContext | undefined>;
} {
  const calls: Array<ProviderRequestContext | undefined> = [];
  const provider = {
    id: "slow",
    name: "Slow Provider",
    supportedTypes: ["SMS"] as const,
    healthCheck: async () => ({ healthy: true, issues: [] }),
    send: (options: SendOptions, context?: ProviderRequestContext) => {
      calls.push(context);
      return impl(options, context);
    },
    ...extra,
  } as Provider;
  return { provider, calls };
}

// Never settles: a provider that ignores the signal and hangs.
const hang: SendImpl = () => new Promise(() => {});

// Fails the way the shared fetch transport does when its signal aborts.
const honorSignal: SendImpl = (_options, context) =>
  new Promise((resolve) => {
    const signal = context?.signal;
    if (!signal) return;
    const onAbort = () => {
      const timedOut =
        signal.reason instanceof DOMException &&
        signal.reason.name === "TimeoutError";
      resolve(
        fail(
          new KMsgError(
            timedOut
              ? KMsgErrorCode.NETWORK_TIMEOUT
              : KMsgErrorCode.REQUEST_ABORTED,
            signal.reason instanceof Error
              ? signal.reason.message
              : "Provider request aborted",
            { providerId: "slow" },
          ),
        ),
      );
    };
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });
  });

function delayed(ms: number): SendImpl {
  return (options) =>
    new Promise((resolve) => setTimeout(() => resolve(sent(options)), ms));
}

const message = { to: "01012345678", text: "hello" };

function expectFailure(
  result: Result<SendResult, KMsgError>,
  code: KMsgErrorCode,
): KMsgError {
  expect(result.isFailure).toBe(true);
  if (!result.isFailure) throw new Error("expected a failure");
  expect(result.error.code).toBe(code);
  return result.error;
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
}

afterEach(() => {
  jest.useRealTimers();
});

describe("KMsg send timeout", () => {
  test("applies a 30 second timeout by default", async () => {
    jest.useFakeTimers();
    const { provider } = createProvider(hang);
    const kmsg = new KMsg({ providers: [provider] });

    let settled: Result<SendResult, KMsgError> | undefined;
    const pending = kmsg.send(message).then((result) => {
      settled = result;
      return result;
    });
    await flush();

    jest.advanceTimersByTime(29_999);
    await flush();
    expect(settled).toBeUndefined();

    jest.advanceTimersByTime(1);
    await flush();
    jest.advanceTimersByTime(0);
    const error = expectFailure(await pending, KMsgErrorCode.NETWORK_TIMEOUT);
    expect(error.details).toMatchObject({
      providerId: "slow",
      timeoutMs: 30_000,
    });
    expect(error.message).toContain("may still complete and deliver");
    expect(ErrorUtils.isRetryable(error)).toBe(true);
  });

  test("aborts the provider's signal with a TimeoutError at the configured timeout", async () => {
    const { provider, calls } = createProvider(honorSignal);
    const kmsg = new KMsg({ providers: [provider], timeoutMs: 20 });

    const error = expectFailure(
      await kmsg.send(message),
      KMsgErrorCode.NETWORK_TIMEOUT,
    );

    expect(calls[0]?.signal?.aborted).toBe(true);
    expect(calls[0]?.signal?.reason).toBeInstanceOf(DOMException);
    expect((calls[0]?.signal?.reason as DOMException | undefined)?.name).toBe(
      "TimeoutError",
    );
    expect(error.message).toBe("Provider call timed out after 20ms");
    expect(error.details).toMatchObject({ providerId: "slow", timeoutMs: 20 });
  });

  test("a per-call timeoutMs overrides the config and is not passed to the provider", async () => {
    const { provider, calls } = createProvider(hang);
    const kmsg = new KMsg({ providers: [provider], timeoutMs: 60_000 });

    const started = Date.now();
    const error = expectFailure(
      await kmsg.send(message, { timeoutMs: 20 }),
      KMsgErrorCode.NETWORK_TIMEOUT,
    );

    expect(Date.now() - started).toBeLessThan(1_000);
    expect(error.details).toMatchObject({ timeoutMs: 20 });
    expect(calls[0]).not.toHaveProperty("timeoutMs");
    await expect(
      kmsg.sendOrThrow(message, { timeoutMs: 20 }),
    ).rejects.toMatchObject({ code: KMsgErrorCode.NETWORK_TIMEOUT });
  });

  test("a per-call timeoutMs of 0 or Infinity disables a configured timeout", async () => {
    const { provider } = createProvider(delayed(60));
    const kmsg = new KMsg({ providers: [provider], timeoutMs: 20 });

    expect((await kmsg.send(message, { timeoutMs: 0 })).isSuccess).toBe(true);
    expect(
      (await kmsg.send(message, { timeoutMs: Number.POSITIVE_INFINITY }))
        .isSuccess,
    ).toBe(true);
    expectFailure(await kmsg.send(message), KMsgErrorCode.NETWORK_TIMEOUT);
  });

  test("timeoutMs 0 or Infinity in the config disables the timeout", async () => {
    for (const timeoutMs of [0, Number.POSITIVE_INFINITY]) {
      const { provider, calls } = createProvider(delayed(30));
      const kmsg = new KMsg({ providers: [provider], timeoutMs });
      const request = { signal: new AbortController().signal };

      expect((await kmsg.send(message)).isSuccess).toBe(true);
      expect((await kmsg.send(message, request)).isSuccess).toBe(true);
      expect(calls[0]).toBeUndefined();
      expect(calls[1]).toBe(request);
    }
  });

  test("a caller abort stays REQUEST_ABORTED and a timeout becomes NETWORK_TIMEOUT", async () => {
    // A provider that reports every abort as REQUEST_ABORTED: KMsg tells
    // them apart by which signal fired, not by the error.
    const abortsAsRequestAborted: SendImpl = (_options, context) =>
      new Promise((resolve) => {
        context?.signal?.addEventListener(
          "abort",
          () =>
            resolve(
              fail(
                new KMsgError(KMsgErrorCode.REQUEST_ABORTED, "aborted", {
                  providerId: "slow",
                }),
              ),
            ),
          { once: true },
        );
      });
    const { provider } = createProvider(abortsAsRequestAborted);
    const kmsg = new KMsg({ providers: [provider], timeoutMs: 20 });

    const controller = new AbortController();
    const aborted = kmsg.send(message, {
      signal: controller.signal,
      timeoutMs: 10_000,
    });
    setTimeout(() => controller.abort(), 5);
    expectFailure(await aborted, KMsgErrorCode.REQUEST_ABORTED);

    const timedOut = expectFailure(
      await kmsg.send(message),
      KMsgErrorCode.NETWORK_TIMEOUT,
    );
    expect(timedOut.details).toMatchObject({ timeoutMs: 20 });
  });

  test("an already-aborted caller signal is REQUEST_ABORTED", async () => {
    const { provider } = createProvider(honorSignal);
    const kmsg = new KMsg({ providers: [provider] });
    const controller = new AbortController();
    controller.abort();

    expectFailure(
      await kmsg.send(message, { signal: controller.signal }),
      KMsgErrorCode.REQUEST_ABORTED,
    );
  });

  test("keeps a provider's REQUEST_ABORTED that says the request was already sent", async () => {
    const sentThenAborted: SendImpl = (_options, context) =>
      new Promise((resolve) => {
        context?.signal?.addEventListener(
          "abort",
          () =>
            resolve(
              fail(
                new KMsgError(KMsgErrorCode.REQUEST_ABORTED, "aborted", {
                  providerId: "slow",
                  requestSent: true,
                  abortCode: KMsgErrorCode.NETWORK_TIMEOUT,
                }),
              ),
            ),
          { once: true },
        );
      });
    const { provider } = createProvider(sentThenAborted);
    const kmsg = new KMsg({ providers: [provider], timeoutMs: 20 });

    const error = expectFailure(
      await kmsg.send(message),
      KMsgErrorCode.REQUEST_ABORTED,
    );
    expect(error.details).toMatchObject({ requestSent: true });
  });

  test("does not wait for a provider that ignores the signal", async () => {
    let finish: ((result: Result<SendResult, KMsgError>) => void) | undefined;
    const { provider, calls } = createProvider(
      (options) =>
        new Promise((resolve) => {
          finish = resolve;
          void options;
        }),
    );
    const onSuccess = jest.fn();
    const onError = jest.fn();
    const kmsg = new KMsg({
      providers: [provider],
      timeoutMs: 20,
      hooks: { onSuccess, onError },
    });

    expectFailure(await kmsg.send(message), KMsgErrorCode.NETWORK_TIMEOUT);
    expect(calls[0]?.signal?.aborted).toBe(true);
    expect(onError).toHaveBeenCalledTimes(1);

    // The provider finishing later changes nothing.
    finish?.(sent({ ...message, type: "SMS" } as SendOptions));
    await flush();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  test("does not wait for a provider that ignores a caller abort", async () => {
    const { provider } = createProvider(hang);
    const kmsg = new KMsg({ providers: [provider] });
    const controller = new AbortController();

    const pending = kmsg.send(message, { signal: controller.signal });
    setTimeout(() => controller.abort(), 5);

    const error = expectFailure(await pending, KMsgErrorCode.REQUEST_ABORTED);
    expect(error.message).toContain("may still complete and deliver");
  });

  test("reports a throw after the timeout as NETWORK_TIMEOUT", async () => {
    const throwsReason: SendImpl = (_options, context) =>
      new Promise((_resolve, reject) => {
        context?.signal?.addEventListener(
          "abort",
          () => reject(context.signal?.reason),
          { once: true },
        );
      });
    const { provider } = createProvider(throwsReason);
    const kmsg = new KMsg({ providers: [provider], timeoutMs: 20 });

    const error = expectFailure(
      await kmsg.send(message),
      KMsgErrorCode.NETWORK_TIMEOUT,
    );
    expect(error.details).toMatchObject({ timeoutMs: 20 });
  });

  test("a provider that answers in time is unaffected", async () => {
    const { provider } = createProvider(delayed(5));
    const kmsg = new KMsg({ providers: [provider], timeoutMs: 1_000 });

    const result = await kmsg.send(message);
    expect(result.isSuccess).toBe(true);
  });

  test("applies the timeout to each provider call in a batch, not to the batch", async () => {
    // One message per chunk, so the four calls run one after another and
    // together take longer than the timeout.
    const { provider, calls } = createProvider(delayed(15), {
      maxBatchSize: 1,
    });
    const kmsg = new KMsg({ providers: [provider], timeoutMs: 40 });

    const batch = await kmsg.send(
      [1, 2, 3, 4].map((n) => ({ to: "01012345678", text: `m${n}` })),
    );

    expect(calls).toHaveLength(4);
    expect(batch.results.every((result) => result.isSuccess)).toBe(true);

    const slow = createProvider(hang, { maxBatchSize: 1 });
    const timedOut = await new KMsg({
      providers: [slow.provider],
      timeoutMs: 10_000,
    }).send(
      [
        { to: "01012345678", text: "a" },
        { to: "01012345678", text: "b" },
      ],
      { timeoutMs: 10 },
    );
    for (const result of timedOut.results) {
      expectFailure(result, KMsgErrorCode.NETWORK_TIMEOUT);
    }
  });

  test("holds the idempotency key after a timeout", async () => {
    const { provider, calls } = createProvider(hang);
    const kmsg = new KMsg({
      providers: [provider],
      timeoutMs: 20,
      idempotency: { store: new InMemoryIdempotencyStore() },
    });
    const keyed = { ...message, idempotencyKey: "otp:1" };

    expectFailure(await kmsg.send(keyed), KMsgErrorCode.NETWORK_TIMEOUT);
    const again = expectFailure(
      await kmsg.send(keyed),
      KMsgErrorCode.IDEMPOTENCY_CONFLICT,
    );

    expect(again.details).toMatchObject({ reason: "OUTCOME_UNKNOWN" });
    expect(calls).toHaveLength(1);
  });

  test("rejects an invalid timeoutMs", async () => {
    const { provider } = createProvider(delayed(0));
    for (const timeoutMs of [
      -1,
      Number.NaN,
      Number.NEGATIVE_INFINITY,
      2 ** 31,
      "30" as unknown as number,
    ]) {
      expect(() => new KMsg({ providers: [provider], timeoutMs })).toThrow(
        "KMsg `timeoutMs` must be a number of milliseconds",
      );
    }

    const kmsg = new KMsg({ providers: [provider] });
    await expect(kmsg.send(message, { timeoutMs: -5 })).rejects.toThrow(
      "send `timeoutMs` must be a number of milliseconds",
    );
    await expect(
      kmsg.send([message], { timeoutMs: Number.NaN }),
    ).rejects.toThrow("send `timeoutMs`");
    await expect(kmsg.sendOrThrow(message, { timeoutMs: -5 })).rejects.toThrow(
      "send `timeoutMs`",
    );
  });

  test("the builder sets the timeout", async () => {
    const { provider } = createProvider(hang);
    const kmsg = KMsg.builder().addProvider(provider).withTimeout(20).build();

    expectFailure(await kmsg.send(message), KMsgErrorCode.NETWORK_TIMEOUT);
  });
});

describe("combineAbortSignals", () => {
  const nativeAny = (AbortSignal as { any?: unknown }).any;

  afterEach(() => {
    (AbortSignal as { any?: unknown }).any = nativeAny;
  });

  function withoutNativeAny(): void {
    (AbortSignal as { any?: unknown }).any = undefined;
  }

  test("aborts with the first source's reason without AbortSignal.any", () => {
    withoutNativeAny();
    const first = new AbortController();
    const second = new AbortController();
    const combined = combineAbortSignals([first.signal, second.signal]);

    expect(combined.signal.aborted).toBe(false);
    second.abort("second");
    first.abort("first");
    expect(combined.signal.aborted).toBe(true);
    expect(combined.signal.reason).toBe("second");
  });

  test("starts aborted when a source already is, without AbortSignal.any", () => {
    withoutNativeAny();
    const done = new AbortController();
    done.abort("done");
    const combined = combineAbortSignals([
      new AbortController().signal,
      done.signal,
    ]);

    expect(combined.signal.aborted).toBe(true);
    expect(combined.signal.reason).toBe("done");
  });

  test("dispose stops following the sources, without AbortSignal.any", () => {
    withoutNativeAny();
    const source = new AbortController();
    const combined = combineAbortSignals([source.signal]);

    combined.dispose();
    source.abort("late");
    expect(combined.signal.aborted).toBe(false);
  });

  test("KMsg still times out without AbortSignal.any", async () => {
    withoutNativeAny();
    const { provider } = createProvider(honorSignal);
    const kmsg = new KMsg({ providers: [provider], timeoutMs: 20 });
    const controller = new AbortController();

    expectFailure(
      await kmsg.send(message, { signal: controller.signal }),
      KMsgErrorCode.NETWORK_TIMEOUT,
    );
  });
});
