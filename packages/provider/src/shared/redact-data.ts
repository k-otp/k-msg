import { REDACTED, sanitizeProviderText } from "./redact.js";

// Keys whose value is a phone number (or a list of them), compared after
// `normalizeKey`: masked whole, so a number shorter than the phone-like
// pattern does not slip through either.
const PHONE_KEY =
  /^(to|from|receivers?|recipients?|senders?|phones?|phonenumbers?|mobile|tel|callback)$/;
// Keys whose value is an identifier or a code. Message and account ids carry
// long digit runs (a timestamp) that are not phone numbers, so they are kept.
const IDENTIFIER_KEY =
  /^((message|group|account|request|msg)?id|mid|(status|result|error|original)?code|type|country)$/;
const MAX_DEPTH = 8;

// `receiver_1` → `receiver`, `phone_number` → `phonenumber`, `msgId` → `msgid`.
function normalizeKey(key: string): string {
  return key
    .replace(/_\d+$/, "")
    .replace(/[^a-z\d]/gi, "")
    .toLowerCase();
}

function mask(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(mask);
  return value === null || value === undefined || value === ""
    ? value
    : REDACTED;
}

function redact(value: unknown, depth: number): unknown {
  if (typeof value === "string") {
    return value && (sanitizeProviderText(value) ?? "");
  }
  if (typeof value !== "object" || value === null) return value;
  if (depth >= MAX_DEPTH) return "[omitted]";
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));

  const result: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    const name = normalizeKey(key);
    result[key] = PHONE_KEY.test(name)
      ? mask(entry)
      : IDENTIFIER_KEY.test(name) &&
          (typeof entry === "string" || typeof entry === "number")
        ? entry
        : redact(entry, depth + 1);
  }
  return result;
}

/**
 * Copies provider data parsed from JSON (a response, a list of failed
 * messages) so it can go in error details: values under phone keys (`to`,
 * `from`, `receiver_1`, `sender`, ...) become {@link REDACTED}; identifiers
 * and codes (`messageId`, `accountId`, `statusCode`, ...) are kept; every
 * other string is cleaned with {@link sanitizeProviderText}. Numbers,
 * booleans and `null` are kept. Nesting deeper than eight levels is dropped.
 */
export function redactProviderData(value: unknown): unknown {
  return redact(value, 0);
}
