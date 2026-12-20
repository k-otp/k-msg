/**
 * Phone number normalization shared by `KMsg` and the providers, so the same
 * input reaches every provider as the same number.
 *
 * @module
 */

/**
 * What the number is used for. Senders may also be representative numbers
 * (15XX/16XX/18XX), 070 and 050X numbers; recipients may not.
 */
export type PhoneNumberKind = "recipient" | "sender";

/** The kind of number a valid input turned out to be. */
export type PhoneNumberType =
  | "mobile"
  | "landline"
  | "representative"
  | "voip"
  | "personal"
  | "international";

/**
 * Why a number was rejected:
 *
 * - `EMPTY`: nothing but whitespace and separators.
 * - `INVALID_CHARACTERS`: something other than digits, separators and one
 *   leading `+`.
 * - `INVALID_FORMAT`: digits that match none of the accepted formats.
 * - `SENDER_ONLY_NUMBER`: a representative (15XX/16XX/18XX), 070 or 050X
 *   number used as a recipient.
 * - `UNSUPPORTED_COUNTRY`: a `+` number with a country code other than 82,
 *   and no `country` option saying the send is international.
 */
export type PhoneNumberInvalidReason =
  | "EMPTY"
  | "INVALID_CHARACTERS"
  | "INVALID_FORMAT"
  | "SENDER_ONLY_NUMBER"
  | "UNSUPPORTED_COUNTRY";

export interface NormalizePhoneNumberOptions {
  /** Defaults to `"recipient"`. */
  kind?: PhoneNumberKind;
  /**
   * The country calling code of the number, as in
   * `SendOptions.options.country` (`"82"`, `"+82"`, `"1"`). Unset or 82 means
   * a Korean number. Any other code means an international send: the number
   * is then only stripped to its digits (a leading `+<country>` is dropped)
   * and must have 4 to 14 of them, because only the provider knows that
   * country's formats.
   */
  country?: string;
}

export type PhoneNumberNormalization =
  | {
      ok: true;
      /**
       * The normalized number: digits only, in the domestic `0`-prefixed form
       * for Korean numbers (`01012345678`, `0212345678`, `15881234`), or the
       * national digits without the country code for an international send.
       */
      value: string;
      type: PhoneNumberType;
      /** The country calling code, without `+` (`"82"` for Korean numbers). */
      country: string;
    }
  | {
      ok: false;
      reason: PhoneNumberInvalidReason;
      /** Describes the reason; it never contains the number. */
      message: string;
    };

const KOREA = "82";

// Spaces (including no-break and ideographic ones), hyphens and dashes, dots
// and parentheses, in their ASCII and full-width forms.
const SEPARATORS = /[\s\-\u2010-\u2015\u2212\uFF0D.\uFF0E()\uFF08\uFF09]/g;
const FULL_WIDTH_DIGITS = /[\uFF10-\uFF19]/g;
const FULL_WIDTH_PLUS = /\uFF0B/g;
const PLUS_AND_DIGITS = /^\+?\d+$/;

const MOBILE = /^01[016789]\d{7,8}$/;
const SEOUL = /^02\d{7,8}$/;
const REGIONAL = /^0[3-6][1-5]\d{7,8}$/;
const REPRESENTATIVE = /^1[568]\d{6}$/;
const VOIP = /^070\d{7,8}$/;
const PERSONAL = /^050\d{8,9}$/;
const INTERNATIONAL_NATIONAL_NUMBER = /^\d{4,14}$/;

const MESSAGES: Record<PhoneNumberInvalidReason, string> = {
  EMPTY: "is empty",
  INVALID_CHARACTERS:
    "may contain only digits, spaces, hyphens, dots, parentheses and a leading +",
  INVALID_FORMAT: "",
  SENDER_ONLY_NUMBER:
    "is a representative (15XX/16XX/18XX), 070 or 050X number, which can only be a sender",
  UNSUPPORTED_COUNTRY:
    "has a country code other than +82; set options.country for a provider that sends abroad (SOLAPI)",
};

const FORMAT_MESSAGES: Record<PhoneNumberKind, string> = {
  recipient:
    "is not a Korean mobile (01X) or landline (02, 0XX) number of the expected length",
  sender:
    "is not a Korean mobile (01X), landline (02, 0XX), representative (15XX/16XX/18XX), 070 or 050X number of the expected length",
};

function invalid(
  reason: PhoneNumberInvalidReason,
  kind: PhoneNumberKind,
): PhoneNumberNormalization {
  return {
    ok: false,
    reason,
    message:
      reason === "INVALID_FORMAT" ? FORMAT_MESSAGES[kind] : MESSAGES[reason],
  };
}

function toAsciiDigits(value: string): string {
  return value
    .replace(FULL_WIDTH_DIGITS, (digit) =>
      String.fromCharCode(digit.charCodeAt(0) - 0xff10 + 0x30),
    )
    .replace(FULL_WIDTH_PLUS, "+");
}

function normalizeCountry(country: string | undefined): string {
  if (typeof country !== "string") return KOREA;
  const digits = toAsciiDigits(country).replace(/[\s+]/g, "");
  return /^\d{1,4}$/.test(digits) ? digits.replace(/^0+(?=\d)/, "") : KOREA;
}

function classifyDomestic(number: string): PhoneNumberType | undefined {
  if (MOBILE.test(number)) return "mobile";
  if (SEOUL.test(number) || REGIONAL.test(number)) return "landline";
  if (REPRESENTATIVE.test(number)) return "representative";
  if (VOIP.test(number)) return "voip";
  if (PERSONAL.test(number)) return "personal";
  return undefined;
}

/**
 * Normalizes and validates a phone number.
 *
 * The input may contain spaces, hyphens, dots and parentheses (ASCII or
 * full-width) and full-width digits. A Korean number in international form
 * (`+82 10-1234-5678`, `82-10-1234-5678`, `+82 010 1234 5678`) becomes its
 * domestic `0`-prefixed form (`01012345678`); a representative number keeps
 * no `0` (`+82 1588 1234` → `15881234`).
 *
 * Accepted formats after normalization:
 *
 * | Format | Pattern | Recipient | Sender |
 * | --- | --- | --- | --- |
 * | Mobile | `01[016789]` + 7–8 digits | yes | yes |
 * | Seoul landline | `02` + 7–8 digits | yes | yes |
 * | Other landline | `0[3-6][1-5]` + 7–8 digits | yes | yes |
 * | Representative | `15XX`/`16XX`/`18XX` + 4 digits (8 digits) | no | yes |
 * | Internet phone | `070` + 7–8 digits | no | yes |
 * | Personal number | `050X` + 7–8 digits | no | yes |
 *
 * A `+` number with another country code is rejected with
 * `UNSUPPORTED_COUNTRY` unless `options.country` names that country.
 *
 * @example
 * ```ts
 * normalizePhoneNumber("+82 10-1234-5678");
 * // { ok: true, value: "01012345678", type: "mobile", country: "82" }
 * normalizePhoneNumber("1588-1234", { kind: "sender" });
 * // { ok: true, value: "15881234", type: "representative", country: "82" }
 * normalizePhoneNumber("1588-1234");
 * // { ok: false, reason: "SENDER_ONLY_NUMBER", message: "..." }
 * ```
 */
export function normalizePhoneNumber(
  value: unknown,
  options: NormalizePhoneNumberOptions = {},
): PhoneNumberNormalization {
  const kind: PhoneNumberKind = options.kind ?? "recipient";
  if (value === undefined || value === null) return invalid("EMPTY", kind);
  if (typeof value !== "string") return invalid("INVALID_CHARACTERS", kind);

  const cleaned = toAsciiDigits(value).replace(SEPARATORS, "");
  if (cleaned.length === 0) return invalid("EMPTY", kind);
  if (!PLUS_AND_DIGITS.test(cleaned)) {
    return invalid("INVALID_CHARACTERS", kind);
  }

  const hasPlus = cleaned.startsWith("+");
  const digits = hasPlus ? cleaned.slice(1) : cleaned;
  const country = normalizeCountry(options.country);

  if (country !== KOREA) {
    let national = digits;
    if (hasPlus) {
      if (!digits.startsWith(country)) return invalid("INVALID_FORMAT", kind);
      national = digits.slice(country.length);
    }
    return INTERNATIONAL_NATIONAL_NUMBER.test(national)
      ? { ok: true, value: national, type: "international", country }
      : invalid("INVALID_FORMAT", kind);
  }

  let national = digits;
  if (hasPlus || digits.startsWith(KOREA)) {
    if (!digits.startsWith(KOREA)) return invalid("UNSUPPORTED_COUNTRY", kind);
    const rest = digits.slice(KOREA.length);
    national =
      rest.startsWith("0") || REPRESENTATIVE.test(rest) ? rest : `0${rest}`;
  }

  const type = classifyDomestic(national);
  if (!type) return invalid("INVALID_FORMAT", kind);
  if (
    kind === "recipient" &&
    (type === "representative" || type === "voip" || type === "personal")
  ) {
    return invalid("SENDER_ONLY_NUMBER", kind);
  }
  return { ok: true, value: national, type, country: KOREA };
}
