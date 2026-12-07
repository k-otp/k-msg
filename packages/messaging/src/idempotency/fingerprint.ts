import type { SendOptions } from "@k-msg/core";

// Fields that identify the send attempt rather than the message.
const IGNORED_FIELDS = new Set(["messageId", "idempotencyKey"]);

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    bytes as Uint8Array<ArrayBuffer>,
  );
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

async function toStableValue(value: unknown): Promise<unknown> {
  if (value === null || typeof value !== "object") {
    return typeof value === "bigint" ? value.toString() : value;
  }
  if (value instanceof Date) return value.toISOString();
  // Media is hashed by content, so a different image under the same key is a
  // different request.
  if (value instanceof Uint8Array) {
    return { bytes: await sha256Hex(value), size: value.byteLength };
  }
  if (typeof Blob !== "undefined" && value instanceof Blob) {
    return {
      blob: await sha256Hex(new Uint8Array(await value.arrayBuffer())),
      size: value.size,
      type: value.type,
    };
  }
  if (Array.isArray(value)) return Promise.all(value.map(toStableValue));

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entry]) => entry !== undefined && typeof entry !== "function")
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return Object.fromEntries(
    await Promise.all(
      entries.map(async ([key, entry]) => [key, await toStableValue(entry)]),
    ),
  );
}

/**
 * Hashes what a send asks for, with object keys sorted and media hashed by
 * content, so a retry of the same request matches and a different request
 * under the same key does not.
 */
export async function fingerprintSendOptions(
  options: SendOptions,
): Promise<string> {
  const request = Object.fromEntries(
    Object.entries(options).filter(([key]) => !IGNORED_FIELDS.has(key)),
  );
  return sha256Hex(
    new TextEncoder().encode(JSON.stringify(await toStableValue(request))),
  );
}
