import {
  KMsgError,
  KMsgErrorCode,
  type NormalizePhoneNumberOptions,
  normalizePhoneNumber,
  type PhoneNumberNormalization,
  type SendOptions,
} from "@k-msg/core";

// A fax number is often a 050X or 070 number, which the sender rules accept
// and the recipient rules do not.
function recipientOptions(options: SendOptions): NormalizePhoneNumberOptions {
  const country = (options.options as { country?: unknown } | undefined)
    ?.country;
  return {
    kind: options.type === "FAX" ? "sender" : "recipient",
    ...(typeof country === "string" && country.trim().length > 0
      ? { country }
      : {}),
  };
}

function hasSender(options: SendOptions): boolean {
  return typeof options.from === "string" && options.from.trim().length > 0;
}

function checkRecipient(options: SendOptions): PhoneNumberNormalization {
  return normalizePhoneNumber(options.to, recipientOptions(options));
}

function checkSender(options: SendOptions): PhoneNumberNormalization {
  return normalizePhoneNumber(options.from, { kind: "sender" });
}

/**
 * Returns `options` with `to` and `from` in their normalized form (see
 * `normalizePhoneNumber` in `@k-msg/core`). A blank `from` is dropped so the
 * provider's configured sender applies. A number that does not normalize is
 * left as given; {@link findPhoneNumberError} reports it.
 */
export function normalizeSendPhoneNumbers<T extends SendOptions>(
  options: T,
): T {
  let next = options;
  const to = checkRecipient(options);
  if (to.ok && to.value !== options.to) next = { ...next, to: to.value };

  if (typeof options.from === "string") {
    if (!hasSender(options)) {
      const { from: _blank, ...rest } = next;
      next = rest as T;
    } else {
      const from = checkSender(options);
      if (from.ok && from.value !== options.from) {
        next = { ...next, from: from.value };
      }
    }
  }
  return next;
}

/**
 * Returns the `INVALID_REQUEST` error for the first of `to` and `from` that is
 * not a valid phone number, or `undefined` when both are. The error names the
 * field and the reason, never the number: `details.field` is `"to"` or
 * `"from"` and `details.reason` a `PhoneNumberInvalidReason`.
 */
export function findPhoneNumberError(
  options: SendOptions,
): KMsgError | undefined {
  const to = checkRecipient(options);
  if (!to.ok) {
    return new KMsgError(
      KMsgErrorCode.INVALID_REQUEST,
      `Invalid recipient (to): the phone number ${to.message}`,
      { field: "to", reason: to.reason, type: options.type },
    );
  }
  if (!hasSender(options)) return undefined;
  const from = checkSender(options);
  if (!from.ok) {
    return new KMsgError(
      KMsgErrorCode.INVALID_REQUEST,
      `Invalid sender (from): the phone number ${from.message}`,
      { field: "from", reason: from.reason, type: options.type },
    );
  }
  return undefined;
}
