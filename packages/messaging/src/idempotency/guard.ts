import {
  fail,
  KMsgError,
  KMsgErrorCode,
  ok,
  type Result,
  type SendOptions,
  type SendResult,
} from "@k-msg/core";
import { fingerprintSendOptions } from "./fingerprint.js";
import type {
  IdempotencyRecord,
  IdempotencyStore,
  IdempotencyUnknownOutcomePolicy,
  KMsgIdempotencyConfig,
} from "./types.js";

export const DEFAULT_IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Failures that prove the provider did not send the message: refusals of the
 * request, the account or the balance, and rate limits. A key whose send
 * failed with one of these is freed, so the corrected request can be sent.
 * Every other failure (a timeout, a 5xx, an unknown outcome) may have been
 * sent and follows the unknown-outcome policy.
 */
const NOT_SENT_CODES: ReadonlySet<string> = new Set([
  KMsgErrorCode.INVALID_REQUEST,
  KMsgErrorCode.AUTHENTICATION_FAILED,
  KMsgErrorCode.INSUFFICIENT_BALANCE,
  KMsgErrorCode.TEMPLATE_NOT_FOUND,
  KMsgErrorCode.RATE_LIMIT_EXCEEDED,
  KMsgErrorCode.IDEMPOTENCY_CONFLICT,
  KMsgErrorCode.CRYPTO_CONFIG_ERROR,
  KMsgErrorCode.CRYPTO_ENCRYPT_FAILED,
  KMsgErrorCode.CRYPTO_POLICY_VIOLATION,
]);

export type IdempotencyConflictReason =
  | "IN_PROGRESS"
  | "OUTCOME_UNKNOWN"
  | "KEY_REUSED";

export interface ResolvedIdempotency {
  store: IdempotencyStore;
  ttlMs: number;
  onUnknownOutcome: IdempotencyUnknownOutcomePolicy;
}

export function resolveIdempotencyConfig(
  config: KMsgIdempotencyConfig | undefined,
): ResolvedIdempotency | undefined {
  if (!config) return undefined;
  if (!config.store || typeof config.store.claim !== "function") {
    throw new Error("KMsg `idempotency.store` must implement IdempotencyStore");
  }
  const ttlMs = config.ttlMs ?? DEFAULT_IDEMPOTENCY_TTL_MS;
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
    throw new Error("KMsg `idempotency.ttlMs` must be a positive number");
  }
  return {
    store: config.store,
    ttlMs,
    onUnknownOutcome: config.onUnknownOutcome ?? "hold",
  };
}

export function readIdempotencyKey(options: SendOptions): string | undefined {
  const key = options.idempotencyKey;
  return typeof key === "string" && key.trim().length > 0
    ? key.trim()
    : undefined;
}

function conflict(
  key: string,
  reason: IdempotencyConflictReason,
  record: IdempotencyRecord,
): KMsgError {
  const messages: Record<IdempotencyConflictReason, string> = {
    IN_PROGRESS: "A send with this idempotency key is still in progress",
    OUTCOME_UNKNOWN:
      "A send with this idempotency key ended with an unknown outcome; check its delivery status before sending again with a new key",
    KEY_REUSED: "This idempotency key was used for a different request",
  };
  return new KMsgError(KMsgErrorCode.IDEMPOTENCY_CONFLICT, messages[reason], {
    reason,
    idempotencyKey: key,
    messageId: record.messageId,
    ...(record.error ? { originalCode: record.error.code } : {}),
  });
}

function replay(key: string, record: IdempotencyRecord): SendResult {
  const result = record.result as SendResult;
  return {
    ...result,
    warnings: [
      ...(result.warnings ?? []),
      {
        code: "IDEMPOTENT_REPLAY",
        message:
          "Returned the result of an earlier send with this idempotency key; nothing was sent",
        details: { idempotencyKey: key, messageId: record.messageId },
      },
    ],
  };
}

function withoutRaw(result: SendResult): Omit<SendResult, "raw"> {
  const { raw: _raw, ...rest } = result;
  return rest;
}

export type IdempotencyStoreErrorReporter = (
  phase: "settle" | "release",
  error: unknown,
) => void;

/**
 * A claimed key: `run` sends, `finish` records how the send ended, and
 * `abandon` frees the key when nothing was sent (a hook aborted the send).
 */
export interface IdempotencyClaim {
  finish(result: Result<SendResult, KMsgError>): Promise<void>;
  abandon(): Promise<void>;
}

export type IdempotencyBegin =
  | { kind: "claimed"; claim: IdempotencyClaim }
  | { kind: "answered"; result: Result<SendResult, KMsgError> };

/**
 * Claims `options.idempotencyKey`. Answers from the store when a live record
 * holds the key (a replay or a conflict); otherwise returns the claim for the
 * send to finish.
 */
export async function beginIdempotentSend(
  config: ResolvedIdempotency,
  key: string,
  options: SendOptions & { messageId: string },
  reportStoreError: IdempotencyStoreErrorReporter,
): Promise<IdempotencyBegin> {
  const fingerprint = await fingerprintSendOptions(options);
  const now = Date.now();
  const token = crypto.randomUUID();
  const record: IdempotencyRecord = {
    key,
    token,
    fingerprint,
    state: "in_progress",
    messageId: options.messageId,
    createdAt: now,
    expiresAt: now + config.ttlMs,
  };

  let existing: IdempotencyRecord | undefined;
  try {
    existing = await config.store.claim(record, now);
  } catch (error) {
    // Nothing was sent; a retry is safe.
    return {
      kind: "answered",
      result: fail(
        new KMsgError(
          KMsgErrorCode.UNKNOWN_ERROR,
          "Idempotency store failed to claim the key; nothing was sent",
          { reason: "IDEMPOTENCY_STORE_UNAVAILABLE", idempotencyKey: key },
          { causeChain: [error] },
        ),
      ),
    };
  }

  if (existing) {
    if (existing.fingerprint !== fingerprint) {
      return {
        kind: "answered",
        result: fail(conflict(key, "KEY_REUSED", existing)),
      };
    }
    if (existing.state === "succeeded" && existing.result) {
      return { kind: "answered", result: ok(replay(key, existing)) };
    }
    return {
      kind: "answered",
      result: fail(
        conflict(
          key,
          existing.state === "in_progress" ? "IN_PROGRESS" : "OUTCOME_UNKNOWN",
          existing,
        ),
      ),
    };
  }

  const release = async () => {
    try {
      await config.store.release(key, token);
    } catch (error) {
      reportStoreError("release", error);
    }
  };

  return {
    kind: "claimed",
    claim: {
      abandon: release,
      async finish(result) {
        if (result.isFailure && NOT_SENT_CODES.has(result.error.code)) {
          await release();
          return;
        }
        if (result.isFailure && config.onUnknownOutcome === "release") {
          await release();
          return;
        }
        try {
          await config.store.settle(key, token, {
            expiresAt: Date.now() + config.ttlMs,
            ...(result.isSuccess
              ? { state: "succeeded", result: withoutRaw(result.value) }
              : {
                  state: "outcome_unknown",
                  error: {
                    code: result.error.code,
                    message: result.error.message,
                  },
                }),
          });
        } catch (error) {
          reportStoreError("settle", error);
        }
      },
    },
  };
}
