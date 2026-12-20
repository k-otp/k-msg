import { isObjectRecord } from "./type-guards.js";

/**
 * The longest provider text (an error message, `providerErrorText`, a string
 * inside error details) a provider error keeps.
 */
export const PROVIDER_TEXT_MAX_LENGTH = 500;

/** What a redacted phone number reads as. */
export const REDACTED = "***";

const CONTROL_CHARACTERS = /\p{Cc}+/gu;
const WHITESPACE_RUNS = /\s+/g;
// Nine or more digits, optionally `+`- or `(`-prefixed, with up to two of
// `-`, `.`, a space or a parenthesis between digits ("010 1234 5678",
// "(010) 1234-5678", "+82 10-1234-5678"): a phone number, which provider text
// has no other reason to hold.
const PHONE_LIKE_RUNS = /[+(]?\d(?:[-. ()]{0,2}\d){8,}/g;

/** Replaces every phone-like digit run in `text` with {@link REDACTED}. */
export function redactPhoneNumbers(text: string): string {
  // An opening parenthesis whose closing one is outside the run ("수신번호
  // (01012345678)") belongs to the text around the number, so it stays.
  return text.replace(PHONE_LIKE_RUNS, (run) =>
    run.startsWith("(") && !run.includes(")") ? `(${REDACTED}` : REDACTED,
  );
}

function truncate(text: string): string {
  const characters = Array.from(text);
  if (characters.length <= PROVIDER_TEXT_MAX_LENGTH) return text;
  return `${characters.slice(0, PROVIDER_TEXT_MAX_LENGTH - 1).join("")}…`;
}

/**
 * Cleans text a provider wrote before it goes on an error: control characters
 * become spaces, whitespace runs collapse, phone-like digit runs become
 * {@link REDACTED}, and it is cut to {@link PROVIDER_TEXT_MAX_LENGTH}
 * characters. Returns `undefined` for a non-string or for text that is empty
 * once cleaned.
 */
export function sanitizeProviderText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = redactPhoneNumbers(
    value.replace(CONTROL_CHARACTERS, " ").replace(WHITESPACE_RUNS, " ").trim(),
  );
  if (cleaned.length === 0) return undefined;
  return truncate(cleaned);
}

/**
 * {@link sanitizeProviderText} for an error message, which must be a string:
 * returns `fallback` when nothing is left.
 */
export function sanitizeProviderMessage(
  value: unknown,
  fallback: string,
): string {
  return sanitizeProviderText(value) ?? fallback;
}

// Keys whose value is a phone number (or a list of them): masked whole, so a
// number shorter than the phone-like pattern does not slip through either.
// Compared after `normalizeKey`.
const PHONE_KEYS = new Set([
  "to",
  "from",
  "receiver",
  "receivers",
  "recipient",
  "recipients",
  "sender",
  "phone",
  "phones",
  "phonenumber",
  "mobile",
  "tel",
  "callback",
  "destphone",
  "sendphone",
]);

// Keys whose value is an identifier or a code. Message and account ids carry
// long digit runs (a timestamp) that are not phone numbers, so they are kept
// as they are.
const IDENTIFIER_KEYS = new Set([
  "messageid",
  "groupid",
  "accountid",
  "requestid",
  "mid",
  "msgid",
  "code",
  "statuscode",
  "resultcode",
  "errorcode",
  "originalcode",
  "type",
  "country",
]);

// `receiver_1` → `receiver`, `phone_number` → `phonenumber`, `msgId` → `msgid`.
function normalizeKey(key: string): string {
  return key
    .replace(/_\d+$/, "")
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase();
}

const MAX_DEPTH = 8;

function maskPhoneValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(maskPhoneValue);
  if (typeof value === "string") return value.length > 0 ? REDACTED : value;
  if (typeof value === "number" || typeof value === "bigint") return REDACTED;
  return value === null || value === undefined ? value : REDACTED;
}

function redactValue(
  value: unknown,
  depth: number,
  seen: WeakSet<object>,
): unknown {
  if (typeof value === "string") {
    return value.length > 0 ? (sanitizeProviderText(value) ?? "") : value;
  }
  if (typeof value !== "object" || value === null) return value;
  if (seen.has(value) || depth >= MAX_DEPTH) return "[omitted]";
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, depth + 1, seen));
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: sanitizeProviderMessage(value.message, ""),
    };
  }
  if (!isObjectRecord(value)) return value;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    // A Date, a Map and the like carry no provider text worth keeping.
    return value instanceof Date ? value : String(value);
  }

  const result: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    const normalized = normalizeKey(key);
    if (PHONE_KEYS.has(normalized)) {
      result[key] = maskPhoneValue(entry);
    } else if (
      IDENTIFIER_KEYS.has(normalized) &&
      (typeof entry === "string" || typeof entry === "number")
    ) {
      result[key] = entry;
    } else {
      result[key] = redactValue(entry, depth + 1, seen);
    }
  }
  return result;
}

/**
 * Copies provider data (a response, a list of failed messages) so it can go
 * in error details: values under phone keys (`to`, `from`, `receiver_1`,
 * `sender`, ...) become {@link REDACTED}; identifiers and codes (`messageId`,
 * `accountId`, `statusCode`, ...) are kept; every other string is cleaned
 * with {@link sanitizeProviderText}. Numbers, booleans and `null` are kept.
 */
export function redactProviderData(value: unknown): unknown {
  return redactValue(value, 0, new WeakSet());
}
