import type { SendResult } from "@k-msg/core";

/**
 * Where a keyed send stands:
 * - `in_progress`: claimed; the provider call has not settled.
 * - `succeeded`: the provider accepted it; `result` is what a replay returns.
 * - `outcome_unknown`: the provider call failed in a way that does not prove
 *   the message was not sent (a timeout, a 5xx, a response without a code);
 *   `error` keeps what it failed with.
 */
export type IdempotencyState = "in_progress" | "succeeded" | "outcome_unknown";

/**
 * One keyed send, as an idempotency store keeps it. Times are epoch
 * milliseconds and every field is JSON-serializable, so a record fits a KV
 * value or a SQL row as is.
 */
export interface IdempotencyRecord {
  key: string;
  /** Identifies the claim; settle and release act only on a matching token. */
  token: string;
  /** SHA-256 of the request, to tell a retry from a different request. */
  fingerprint: string;
  state: IdempotencyState;
  /** The `messageId` of the first send, for delivery-status lookups. */
  messageId: string;
  /** Set when `state` is `succeeded`; `raw` is left out. */
  result?: Omit<SendResult, "raw">;
  /** Set when `state` is `outcome_unknown`. */
  error?: { code: string; message: string };
  createdAt: number;
  /** The record is ignored, and may be dropped, from this time on. */
  expiresAt: number;
}

/** The fields `settle` replaces. */
export type IdempotencySettlement = Pick<
  IdempotencyRecord,
  "state" | "result" | "error" | "expiresAt"
>;

/**
 * Storage for idempotency records. `claim` must be atomic: of two concurrent
 * claims for one key, only one may succeed. A SQL store can implement it as
 * an insert that does nothing on conflict, replacing only an expired row; a KV
 * store needs a compare-and-set or a single-writer object (a Durable Object).
 */
export interface IdempotencyStore {
  /**
   * Inserts `record` unless a live record (expiresAt > now) holds its key.
   * Returns `undefined` when inserted, otherwise the live record.
   */
  claim(
    record: IdempotencyRecord,
    now: number,
  ): Promise<IdempotencyRecord | undefined>;
  /** Updates the record for `key` if it still carries `token`. */
  settle(
    key: string,
    token: string,
    settlement: IdempotencySettlement,
  ): Promise<void>;
  /** Deletes the record for `key` if it still carries `token`. */
  release(key: string, token: string): Promise<void>;
}

/** What `KMsg` does with a key whose send ended with an unknown outcome. */
export type IdempotencyUnknownOutcomePolicy =
  /** Keep the key: later sends with it fail (at most once). */
  | "hold"
  /** Free the key: a later send with it is sent again (at least once). */
  | "release";

export interface KMsgIdempotencyConfig {
  store: IdempotencyStore;
  /** How long a key is remembered. Defaults to 24 hours. */
  ttlMs?: number;
  /** Defaults to `"hold"`. */
  onUnknownOutcome?: IdempotencyUnknownOutcomePolicy;
}
