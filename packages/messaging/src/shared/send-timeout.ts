import {
  fail,
  KMsgError,
  KMsgErrorCode,
  type ProviderRequestContext,
  type Result,
} from "@k-msg/core";

/** The provider-call timeout `KMsg` applies when none is configured. */
export const DEFAULT_SEND_TIMEOUT_MS = 30_000;

// setTimeout fires at once for delays above a signed 32-bit integer.
const MAX_TIMER_MS = 2_147_483_647;

/**
 * Checks a `timeoutMs` value and returns the delay to apply, or `undefined`
 * when it disables the timeout (`0` or `Infinity`).
 */
export function resolveSendTimeoutMs(
  value: unknown,
  label: string,
): number | undefined {
  if (value === Number.POSITIVE_INFINITY || value === 0) return undefined;
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > MAX_TIMER_MS
  ) {
    throw new Error(
      `${label} must be a number of milliseconds from 0 to ${MAX_TIMER_MS}, or Infinity; 0 and Infinity disable the timeout`,
    );
  }
  return value;
}

/**
 * Combines signals: the result aborts, with the first source's reason, when
 * any of them aborts. Uses `AbortSignal.any` where the runtime has it.
 * `dispose` removes the fallback's listeners from the sources.
 */
export function combineAbortSignals(signals: readonly AbortSignal[]): {
  signal: AbortSignal;
  dispose: () => void;
} {
  const native = (
    AbortSignal as { any?: (signals: AbortSignal[]) => AbortSignal }
  ).any;
  if (typeof native === "function") {
    return { signal: native.call(AbortSignal, [...signals]), dispose: noop };
  }

  const controller = new AbortController();
  const already = signals.find((signal) => signal.aborted);
  if (already) {
    controller.abort(already.reason);
    return { signal: controller.signal, dispose: noop };
  }

  const listeners = signals.map((signal) => {
    const onAbort = () => controller.abort(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    return () => signal.removeEventListener("abort", onAbort);
  });
  return {
    signal: controller.signal,
    dispose: () => {
      for (const remove of listeners) remove();
    },
  };
}

function noop(): void {}

function timeoutReason(timeoutMs: number): unknown {
  const message = `Provider call timed out after ${timeoutMs}ms`;
  return typeof DOMException === "function"
    ? new DOMException(message, "TimeoutError")
    : new KMsgError(KMsgErrorCode.NETWORK_TIMEOUT, message);
}

function withDetails(
  error: KMsgError,
  code: KMsgErrorCode,
  details: Record<string, unknown>,
): KMsgError {
  return new KMsgError(
    code,
    error.message,
    { ...(error.details ?? {}), ...details },
    {
      providerErrorCode: error.providerErrorCode,
      providerErrorText: error.providerErrorText,
      httpStatus: error.httpStatus,
      requestId: error.requestId,
      retryAfterMs: error.retryAfterMs,
      attempt: error.attempt,
      causeChain: error.causeChain,
    },
  );
}

/**
 * A failure that came after the timeout fired is reported as
 * NETWORK_TIMEOUT. A provider's REQUEST_ABORTED with `requestSent: true`
 * (SOLAPI, whose SDK may still send and retry the request) stays as it is,
 * so retry policies do not send it again.
 */
function toTimeoutError(error: KMsgError, timeoutMs: number): KMsgError {
  if (
    error.code === KMsgErrorCode.REQUEST_ABORTED &&
    error.details?.requestSent !== true
  ) {
    return withDetails(error, KMsgErrorCode.NETWORK_TIMEOUT, { timeoutMs });
  }
  if (error.code === KMsgErrorCode.NETWORK_TIMEOUT) {
    return withDetails(error, error.code, { timeoutMs });
  }
  return error;
}

/**
 * Calls the provider with `context`, bounded by `timeoutMs` when it is set.
 *
 * The provider gets a signal that aborts when the caller's signal aborts or
 * the timeout passes. A provider that ignores the signal is not waited for:
 * shortly after either one aborts, the call fails with NETWORK_TIMEOUT (the
 * timeout) or REQUEST_ABORTED (the caller), and the provider's eventual
 * outcome is dropped, although the request may still complete and deliver
 * the message. Which signal aborted first decides the code.
 *
 * Without a timeout, `context` is passed through as it is and nothing is
 * raced, as before.
 */
export async function callProviderWithTimeout<T>(
  call: (
    context: ProviderRequestContext | undefined,
  ) => Promise<Result<T, KMsgError>>,
  context: ProviderRequestContext | undefined,
  timeoutMs: number | undefined,
  providerId: string,
): Promise<Result<T, KMsgError>> {
  if (timeoutMs === undefined) return call(context);

  const callerSignal = context?.signal;
  const timeout = new AbortController();
  const combined = combineAbortSignals(
    callerSignal ? [callerSignal, timeout.signal] : [timeout.signal],
  );
  // Set from abort listeners; the cast keeps TypeScript from narrowing it to
  // its initial value.
  let firstAbort = (callerSignal?.aborted ? "caller" : undefined) as
    | "caller"
    | "timeout"
    | undefined;
  let graceTimer: ReturnType<typeof setTimeout> | undefined;
  let resolveAborted: (() => void) | undefined;
  const aborted = new Promise<void>((resolve) => {
    resolveAborted = resolve;
  });
  // Give a provider that honors the signal one macrotask to settle with its
  // own error (it knows whether the request went out) before giving up on it.
  const onAbort = (source: "caller" | "timeout") => () => {
    firstAbort ??= source;
    if (graceTimer === undefined) {
      graceTimer = setTimeout(() => resolveAborted?.(), 0);
    }
  };
  const onCallerAbort = onAbort("caller");
  const onTimeout = onAbort("timeout");
  if (firstAbort === "caller") {
    onCallerAbort();
  } else {
    callerSignal?.addEventListener("abort", onCallerAbort, { once: true });
  }
  timeout.signal.addEventListener("abort", onTimeout, { once: true });
  const timer = setTimeout(
    () => timeout.abort(timeoutReason(timeoutMs)),
    timeoutMs,
  );

  let pending: Promise<Result<T, KMsgError>>;
  try {
    pending = Promise.resolve(call({ ...context, signal: combined.signal }));
  } catch (error) {
    pending = Promise.reject(error);
  }
  const settled = pending.then(
    (result) => ({ kind: "result" as const, result }),
    (error: unknown) => ({ kind: "threw" as const, error }),
  );

  try {
    const outcome = await Promise.race([
      settled,
      aborted.then(() => ({ kind: "abandoned" as const })),
    ]);

    if (outcome.kind === "abandoned") {
      return fail(
        firstAbort === "timeout"
          ? new KMsgError(
              KMsgErrorCode.NETWORK_TIMEOUT,
              `Provider ${providerId} did not respond within ${timeoutMs}ms; the request may still complete and deliver the message`,
              { providerId, timeoutMs },
            )
          : new KMsgError(
              KMsgErrorCode.REQUEST_ABORTED,
              `Request aborted before provider ${providerId} responded; the request may still complete and deliver the message`,
              { providerId },
            ),
      );
    }

    if (firstAbort !== "timeout") {
      if (outcome.kind === "threw") throw outcome.error;
      return outcome.result;
    }

    if (outcome.kind === "threw") {
      return fail(
        outcome.error instanceof KMsgError
          ? toTimeoutError(outcome.error, timeoutMs)
          : new KMsgError(
              KMsgErrorCode.NETWORK_TIMEOUT,
              `Provider call timed out after ${timeoutMs}ms`,
              { providerId, timeoutMs },
              { causeChain: [outcome.error] },
            ),
      );
    }
    return outcome.result.isFailure
      ? fail(toTimeoutError(outcome.result.error, timeoutMs))
      : outcome.result;
  } finally {
    clearTimeout(timer);
    if (graceTimer !== undefined) clearTimeout(graceTimer);
    callerSignal?.removeEventListener("abort", onCallerAbort);
    timeout.signal.removeEventListener("abort", onTimeout);
    combined.dispose();
  }
}
