import type { MessageType } from "./message.js";

export type DeliveryStatus =
  | "PENDING"
  | "SENT"
  | "DELIVERED"
  | "FAILED"
  | "CANCELLED"
  | "UNKNOWN";

export const KMSG_DELIVERY_STATUSES = [
  "PENDING",
  "SENT",
  "DELIVERED",
  "FAILED",
  "CANCELLED",
  "UNKNOWN",
] as const satisfies readonly DeliveryStatus[];

export const KMSG_TERMINAL_STATUSES = [
  "DELIVERED",
  "FAILED",
  "CANCELLED",
  "UNKNOWN",
] as const satisfies readonly DeliveryStatus[];

export const KMSG_POLLABLE_STATUSES = [
  "PENDING",
  "SENT",
] as const satisfies readonly DeliveryStatus[];

const DELIVERY_STATUS_SET: ReadonlySet<string> = new Set(
  KMSG_DELIVERY_STATUSES,
);
const TERMINAL_STATUS_SET: ReadonlySet<string> = new Set(
  KMSG_TERMINAL_STATUSES,
);
const POLLABLE_STATUS_SET: ReadonlySet<string> = new Set(
  KMSG_POLLABLE_STATUSES,
);

export function isKMsgDeliveryStatus(value: string): value is DeliveryStatus {
  return DELIVERY_STATUS_SET.has(value);
}

export function isKMsgTerminalStatus(value: string): boolean {
  return TERMINAL_STATUS_SET.has(value);
}

export function isTerminalDeliveryStatus(status: DeliveryStatus): boolean {
  return TERMINAL_STATUS_SET.has(status);
}

export function isPollableDeliveryStatus(status: DeliveryStatus): boolean {
  return POLLABLE_STATUS_SET.has(status);
}

export function getPollableStatuses(): readonly DeliveryStatus[] {
  return KMSG_POLLABLE_STATUSES;
}

export interface DeliveryStatusQuery {
  providerMessageId: string;
  type: MessageType;
  to: string;
  requestedAt: Date;
  scheduledAt?: Date;
  /**
   * For a message sent with a provider-side fallback (for example SMS after a
   * failed AlimTalk): how long after the primary send failed a missing
   * fallback result still reads as `PENDING` instead of `FAILED`, so a poller
   * does not settle a failure the fallback may still overturn. Omitted or `0`
   * reports the failure at once. See {@link resolveFailedPrimaryDeliveryStatus}.
   */
  fallbackGraceMs?: number;
}

/**
 * Outcome of the provider's own fallback of the queried message, such as the
 * SMS a provider resends after an AlimTalk failed. Only the provider's
 * terminal fallback result is reported; a fallback still running is absent.
 */
export interface DeliveryFallbackResult {
  status: Extract<DeliveryStatus, "DELIVERED" | "FAILED">;
  /** The provider's fallback result code, as reported. */
  statusCode?: string;
  statusMessage?: string;
}

/**
 * Status of a message whose primary send failed, settled by its fallback:
 * the fallback's own status once it reported one, otherwise `PENDING` until
 * `graceMs` after `failedAt` and `FAILED` after that (at once when `graceMs`
 * is 0, omitted, or `failedAt` is unknown). Providers use it so every adapter
 * reports a failed-then-fallback message the same way.
 */
export function resolveFailedPrimaryDeliveryStatus(params: {
  fallback?: DeliveryFallbackResult;
  failedAt?: Date;
  graceMs?: number;
  now?: Date;
}): Extract<DeliveryStatus, "PENDING" | "DELIVERED" | "FAILED"> {
  if (params.fallback) return params.fallback.status;
  const graceMs = params.graceMs ?? 0;
  const failedAtMs = params.failedAt?.getTime();
  if (
    graceMs > 0 &&
    failedAtMs !== undefined &&
    Number.isFinite(failedAtMs) &&
    (params.now?.getTime() ?? Date.now()) < failedAtMs + graceMs
  ) {
    return "PENDING";
  }
  return "FAILED";
}

export interface DeliveryStatusResult {
  providerId: string;
  providerMessageId: string;
  status: DeliveryStatus;
  statusCode?: string;
  statusMessage?: string;
  sentAt?: Date;
  deliveredAt?: Date;
  failedAt?: Date;
  /**
   * The provider's own fallback of this message, when it reported one. `status`
   * already accounts for it (see {@link resolveFailedPrimaryDeliveryStatus})
   * while `statusCode` keeps the primary send's code.
   */
  fallback?: DeliveryFallbackResult;
  raw?: unknown;
}
