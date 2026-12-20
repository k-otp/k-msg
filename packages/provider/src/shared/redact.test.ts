import { describe, expect, test } from "bun:test";
import {
  PROVIDER_TEXT_MAX_LENGTH,
  REDACTED,
  redactPhoneNumbers,
  sanitizeProviderText,
} from "./redact.js";
import { redactProviderData } from "./redact-data.js";

const PHONE_NUMBER_FORMATS = [
  "01012345678",
  "010-1234-5678",
  "010.1234.5678",
  "010 1234 5678",
  "(010) 1234-5678",
  "+82 10 1234 5678",
  "+82-10-1234-5678",
  "+821012345678",
  "02-123-4567",
] as const;

describe("redactPhoneNumbers", () => {
  test.each(PHONE_NUMBER_FORMATS)("masks %p", (phone) => {
    const text = `수신번호 ${phone} 가 유효하지 않습니다.`;
    expect(redactPhoneNumbers(text)).toBe(
      `수신번호 ${REDACTED} 가 유효하지 않습니다.`,
    );
  });

  test("keeps a parenthesis that closes outside the number", () => {
    expect(redactPhoneNumbers("수신번호(01012345678)가 없습니다")).toBe(
      `수신번호(${REDACTED})가 없습니다`,
    );
  });

  test("keeps short numbers such as codes and counts", () => {
    expect(redactPhoneNumbers("code 3059, 2 of 15 failed")).toBe(
      "code 3059, 2 of 15 failed",
    );
  });
});

describe("sanitizeProviderText", () => {
  test("strips control characters, collapses whitespace and masks numbers", () => {
    expect(sanitizeProviderText("  bad\u0000 to\n\t01012345678  ")).toBe(
      `bad to ${REDACTED}`,
    );
  });

  test("returns undefined for a non-string or empty text", () => {
    expect(sanitizeProviderText(undefined)).toBeUndefined();
    expect(sanitizeProviderText(42)).toBeUndefined();
    expect(sanitizeProviderText(" \u0000 ")).toBeUndefined();
  });

  test(`cuts text to ${PROVIDER_TEXT_MAX_LENGTH} characters`, () => {
    const text = sanitizeProviderText(
      "가".repeat(PROVIDER_TEXT_MAX_LENGTH + 10),
    );
    expect(Array.from(text ?? "")).toHaveLength(PROVIDER_TEXT_MAX_LENGTH);
    expect(text?.endsWith("…")).toBe(true);
  });
});

describe("redactProviderData", () => {
  test("masks phone keys whole and redacts free text, keeping ids and counts", () => {
    const redacted: unknown = redactProviderData({
      to: "01012345678",
      from: "1588-1234",
      receiver_1: "010-1234-5678",
      recipients: ["01012345678", "01087654321"],
      messageId: "M4V20180307110044DHIA8XRBNWJQT6",
      accountId: "19013012345678",
      statusCode: "3059",
      statusMessage: "수신번호(+82 10 1234 5678)가 유효하지 않습니다",
      totalCount: 2,
      nested: { phoneNumber: 1012345678, note: "call 010 1234 5678" },
      ok: false,
      empty: null,
    });

    expect(redacted).toEqual({
      to: REDACTED,
      from: REDACTED,
      receiver_1: REDACTED,
      recipients: [REDACTED, REDACTED],
      messageId: "M4V20180307110044DHIA8XRBNWJQT6",
      accountId: "19013012345678",
      statusCode: "3059",
      statusMessage: `수신번호(${REDACTED})가 유효하지 않습니다`,
      totalCount: 2,
      nested: { phoneNumber: REDACTED, note: `call ${REDACTED}` },
      ok: false,
      empty: null,
    });
  });

  test("does not change its input", () => {
    const input = { to: "01012345678", list: [{ from: "01012345678" }] };
    redactProviderData(input);
    expect(input).toEqual({
      to: "01012345678",
      list: [{ from: "01012345678" }],
    });
  });

  test("stops at deep nesting and cycles", () => {
    const input: Record<string, unknown> = { to: "01012345678" };
    input.self = input;
    const serialized = JSON.stringify(redactProviderData(input));
    expect(serialized).toContain('"[omitted]"');
    expect(serialized).not.toContain("5678");
  });
});
