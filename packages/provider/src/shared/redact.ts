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
