import type { SendOptions } from "@k-msg/core";

// Fields that identify the send attempt rather than the message.
const IGNORED_FIELDS = new Set(["messageId", "idempotencyKey"]);

function toStableValue(value: unknown): unknown {
  if (value === null || typeof value !== "object") {
    return typeof value === "bigint" ? value.toString() : value;
  }
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Uint8Array) {
    return { bytes: Array.from(value, (b) => b.toString(16)).join(",") };
  }
  if (typeof Blob !== "undefined" && value instanceof Blob) {
    // Its bytes cannot be read synchronously; size and type stand in.
    return { blob: value.size, type: value.type };
  }
  if (Array.isArray(value)) return value.map(toStableValue);

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entry]) => entry !== undefined && typeof entry !== "function")
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return Object.fromEntries(
    entries.map(([key, entry]) => [key, toStableValue(entry)]),
  );
}

/**
 * Hashes what a send asks for, with object keys sorted, so a retry of the same
 * request matches and a different request under the same key does not.
 */
export async function fingerprintSendOptions(
  options: SendOptions,
): Promise<string> {
  const request = Object.fromEntries(
    Object.entries(options).filter(([key]) => !IGNORED_FIELDS.has(key)),
  );
  const bytes = new TextEncoder().encode(
    JSON.stringify(toStableValue(request)),
  );
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
