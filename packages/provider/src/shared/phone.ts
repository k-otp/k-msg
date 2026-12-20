import {
  fail,
  KMsgError,
  KMsgErrorCode,
  normalizePhoneNumber,
  ok,
  type PhoneNumberInvalidReason,
  type PhoneNumberKind,
  type Result,
  type SendOptions,
} from "@k-msg/core";

function invalidPhoneNumber(
  providerId: string,
  field: "to" | "from",
  reason: PhoneNumberInvalidReason,
  description: string,
): KMsgError {
  const label = field === "to" ? "recipient (to)" : "sender (from)";
  return new KMsgError(
    KMsgErrorCode.INVALID_REQUEST,
    `Invalid ${label}: the phone number ${description}`,
    { providerId, field, reason },
  );
}

/**
 * Normalizes a phone number a provider is about to send to or from.
 *
 * `KMsg` already passes `to` and `from` normalized, so for those this is a
 * no-op that returns the same value. It keeps a provider called directly
 * (without `KMsg`), and a sender taken from the provider's config, to the same
 * rules (`normalizePhoneNumber` in `@k-msg/core`): an invalid number fails
 * with the error `KMsg` reports (`INVALID_REQUEST` with `details.field` and
 * `details.reason`) before any request. With `domesticOnly`, a number the
 * `country` option makes international fails with `UNSUPPORTED_COUNTRY`.
 */
export function resolvePhoneNumber(params: {
  value: unknown;
  field: "to" | "from";
  kind: PhoneNumberKind;
  providerId: string;
  country?: string;
  domesticOnly?: boolean;
}): Result<string, KMsgError> {
  const { value, field, kind, providerId, country, domesticOnly } = params;
  const result = normalizePhoneNumber(value, {
    kind,
    ...(country !== undefined ? { country } : {}),
  });
  if (!result.ok) {
    return fail(
      invalidPhoneNumber(providerId, field, result.reason, result.message),
    );
  }
  if (domesticOnly && result.type === "international") {
    return fail(
      invalidPhoneNumber(
        providerId,
        field,
        "UNSUPPORTED_COUNTRY",
        "is international, and this provider sends only to Korean numbers (options.country must be 82 or unset)",
      ),
    );
  }
  return ok(result.value);
}

/** Returns `options.options.country`, or `undefined` when it is unset. */
export function readSendCountry(options: SendOptions): string | undefined {
  const country = (options.options as { country?: unknown } | undefined)
    ?.country;
  return typeof country === "string" && country.trim().length > 0
    ? country
    : undefined;
}

/**
 * Resolves `options.to` with the rules `KMsg` applies: a recipient, or for a
 * fax the wider sender rules (fax numbers are often 050X or 070 numbers), in
 * the country `options.options.country` names.
 */
export function resolveRecipient(
  options: SendOptions,
  providerId: string,
  params: { domesticOnly?: boolean; country?: string } = {},
): Result<string, KMsgError> {
  const country = params.country ?? readSendCountry(options);
  return resolvePhoneNumber({
    value: options.to,
    field: "to",
    kind: options.type === "FAX" ? "sender" : "recipient",
    providerId,
    ...(country !== undefined ? { country } : {}),
    ...(params.domesticOnly ? { domesticOnly: true } : {}),
  });
}

/** Resolves a sender number (`options.from` or the provider's default). */
export function resolveSender(
  value: unknown,
  providerId: string,
): Result<string, KMsgError> {
  return resolvePhoneNumber({
    value,
    field: "from",
    kind: "sender",
    providerId,
  });
}
