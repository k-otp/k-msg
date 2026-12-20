import { describe, expect, test } from "bun:test";
import {
  type NormalizePhoneNumberOptions,
  normalizePhoneNumber,
  type PhoneNumberInvalidReason,
} from "./phone.js";

function normalized(input: unknown, options?: NormalizePhoneNumberOptions) {
  const result = normalizePhoneNumber(input, options);
  return result.ok ? result.value : `!${result.reason}`;
}

describe("normalizePhoneNumber", () => {
  test.each([
    ["01012345678", "01012345678"],
    ["010-1234-5678", "01012345678"],
    ["010.1234.5678", "01012345678"],
    ["(010) 1234 5678", "01012345678"],
    [" 010 1234 5678 ", "01012345678"],
    ["+82 10-1234-5678", "01012345678"],
    ["+821012345678", "01012345678"],
    ["82-10-1234-5678", "01012345678"],
    ["+82 010 1234 5678", "01012345678"],
    ["０１０－１２３４－５６７８", "01012345678"],
    ["＋８２ １０ １２３４ ５６７８", "01012345678"],
    ["011-123-4567", "0111234567"],
    ["02-123-4567", "021234567"],
    ["02-1234-5678", "0212345678"],
    ["+82 2 1234 5678", "0212345678"],
    ["031-123-4567", "0311234567"],
    ["064-1234-5678", "06412345678"],
  ])("recipient %p → %p", (input, expected) => {
    expect(normalized(input)).toBe(expected);
  });

  test.each<[unknown, PhoneNumberInvalidReason]>([
    ["", "EMPTY"],
    ["  - ", "EMPTY"],
    [undefined, "EMPTY"],
    [null, "EMPTY"],
    [1012345678, "INVALID_CHARACTERS"],
    ["abc", "INVALID_CHARACTERS"],
    ["010-1234-5678 ext 1", "INVALID_CHARACTERS"],
    ["010+12345678", "INVALID_CHARACTERS"],
    ["1012345678", "INVALID_FORMAT"],
    ["0101234567890", "INVALID_FORMAT"],
    ["010123456", "INVALID_FORMAT"],
    ["012-1234-5678", "INVALID_FORMAT"],
    ["0212345", "INVALID_FORMAT"],
    ["071-123-4567", "INVALID_FORMAT"],
    ["+", "INVALID_CHARACTERS"],
    ["1588-1234", "SENDER_ONLY_NUMBER"],
    ["1644-1234", "SENDER_ONLY_NUMBER"],
    ["1899-1234", "SENDER_ONLY_NUMBER"],
    ["070-1234-5678", "SENDER_ONLY_NUMBER"],
    ["0505-123-4567", "SENDER_ONLY_NUMBER"],
    ["+1 415 555 0100", "UNSUPPORTED_COUNTRY"],
    ["+81 90 1234 5678", "UNSUPPORTED_COUNTRY"],
  ])("recipient %p is rejected with %p", (input, reason) => {
    expect(normalized(input)).toBe(`!${reason}`);
  });

  test.each([
    ["1588-1234", "15881234", "representative"],
    ["+82 1588 1234", "15881234", "representative"],
    ["1600-0000", "16000000", "representative"],
    ["070-1234-5678", "07012345678", "voip"],
    ["0505-123-4567", "05051234567", "personal"],
    ["0504-1234-5678", "050412345678", "personal"],
    ["02-000-0000", "020000000", "landline"],
    ["010-0000-0000", "01000000000", "mobile"],
  ])("sender %p → %p (%s)", (input, value, type) => {
    expect(normalizePhoneNumber(input, { kind: "sender" })).toEqual({
      ok: true,
      value,
      type: type as "mobile",
      country: "82",
    });
  });

  test.each([
    ["1588-123", "INVALID_FORMAT"],
    ["1700-1234", "INVALID_FORMAT"],
    ["+1 415 555 0100", "UNSUPPORTED_COUNTRY"],
  ])("sender %p is rejected with %p", (input, reason) => {
    expect(normalized(input, { kind: "sender" })).toBe(`!${reason}`);
  });

  test("is idempotent on its own output", () => {
    for (const input of ["+82 10-1234-5678", "02-123-4567", "1588-1234"]) {
      const first = normalizePhoneNumber(input, { kind: "sender" });
      if (!first.ok) throw new Error(`expected ${input} to be valid`);
      expect(normalizePhoneNumber(first.value, { kind: "sender" })).toEqual(
        first,
      );
    }
  });

  describe("with a country other than 82", () => {
    test.each([
      ["415-555-0100", "1", "4155550100"],
      ["+1 415 555 0100", "1", "4155550100"],
      ["+1 415 555 0100", "+1", "4155550100"],
      ["090-1234-5678", "81", "09012345678"],
    ])("%p in country %p → %p", (input, country, expected) => {
      expect(normalizePhoneNumber(input, { country })).toEqual({
        ok: true,
        value: expected,
        type: "international",
        country: country.replace("+", ""),
      });
    });

    test.each([
      ["+82 10 1234 5678", "1", "INVALID_FORMAT"],
      ["123", "1", "INVALID_FORMAT"],
      ["abc", "1", "INVALID_CHARACTERS"],
      ["", "1", "EMPTY"],
    ])("%p in country %p is rejected with %p", (input, country, reason) => {
      expect(normalized(input, { country })).toBe(`!${reason}`);
    });

    test("82 and +82 mean a Korean number", () => {
      expect(normalized("+82 10 1234 5678", { country: "+82" })).toBe(
        "01012345678",
      );
      expect(normalized("1588-1234", { country: "82" })).toBe(
        "!SENDER_ONLY_NUMBER",
      );
    });
  });

  test("failure messages never contain the number", () => {
    for (const input of ["010123", "1588-1234", "+1 415 555 0100", "abc1234"]) {
      const result = normalizePhoneNumber(input);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.message).not.toContain("1234");
        expect(result.message).not.toContain("0123");
      }
    }
  });
});
