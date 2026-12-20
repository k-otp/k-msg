import { describe, expect, test } from "bun:test";
import {
  type KMsgError,
  KMsgErrorCode,
  normalizeProviderError,
  type ProviderFetch,
  type SendOptions,
} from "@k-msg/core";
import { mapAligoError, mapAligoKakaoError } from "./aligo.error.js";
import { ensureAligoKakaoOk } from "./aligo.http.js";
import { AligoProvider } from "./provider.js";

// Every format shares the subscriber digits 1234 and 5678, and no other value
// in these fixtures contains them, so neither may appear anywhere afterwards.
const PHONE_FORMATS = [
  "01012345678",
  "010-1234-5678",
  "+82 10 1234 5678",
] as const;
const SUBSCRIBER_DIGITS = ["1234", "5678"] as const;

function expectNoPhoneNumber(error: KMsgError) {
  const compat = normalizeProviderError(error, { mode: "compat" });
  const surfaces = {
    message: error.message,
    details: JSON.stringify(error.details ?? {}),
    providerErrorText: error.providerErrorText ?? "",
    compatProviderErrorText: compat.providerErrorText ?? "",
    stringify: JSON.stringify(error),
    toJSON: JSON.stringify(error.toJSON()),
  };
  for (const [surface, text] of Object.entries(surfaces)) {
    for (const digits of SUBSCRIBER_DIGITS) {
      expect({ surface, leaked: text.includes(digits) }).toEqual({
        surface,
        leaked: false,
      });
    }
  }
}

const createProvider = () =>
  new AligoProvider({
    apiKey: "api-key",
    userId: "user",
    senderKey: "SENDERKEY",
    sender: "0200000000",
  });

const respondWith =
  (body: Record<string, unknown>): ProviderFetch =>
  async () =>
    new Response(JSON.stringify(body), { status: 200 });

async function sendFailure(
  options: SendOptions,
  fetch: ProviderFetch,
): Promise<KMsgError> {
  const result = await createProvider().send(options, { fetch });
  if (result.isSuccess) throw new Error("expected the send to fail");
  return result.error;
}

describe("Aligo errors redact phone numbers", () => {
  for (const phone of PHONE_FORMATS) {
    test(`mapAligoError: message and msg carrying ${phone}`, () => {
      for (const field of ["message", "msg"]) {
        const error = mapAligoError(
          { result_code: -103, [field]: `수신번호 ${phone} 오류` },
          "aligo",
        );
        expect(error.message).toBe("수신번호 *** 오류 (code: -103)");
        expectNoPhoneNumber(error);
      }
    });

    test(`mapAligoError and mapAligoKakaoError: a thrown Error carrying ${phone}`, () => {
      const thrown = new Error(`unexpected reply for ${phone}`);
      expectNoPhoneNumber(mapAligoError(thrown, "aligo"));
      expectNoPhoneNumber(mapAligoKakaoError(thrown, "aligo"));
    });

    test(`ensureAligoKakaoOk: message and raw response carrying ${phone}`, () => {
      const result = ensureAligoKakaoOk({
        providerId: "aligo",
        response: {
          code: -99,
          message: `${phone} 수신거부 번호입니다.`,
          info: { receiver_1: phone, mid: 987654321, scnt: 0, fcnt: 1 },
        },
        fallbackMessage: "Aligo request failed",
      });

      expect(result.isFailure).toBe(true);
      if (result.isFailure) {
        expect(result.error.message).toBe("*** 수신거부 번호입니다.");
        expect(result.error.details).toMatchObject({
          originalCode: -99,
          raw: {
            code: -99,
            info: { receiver_1: "***", mid: 987654321, scnt: 0, fcnt: 1 },
          },
        });
        expectNoPhoneNumber(result.error);
      }
    });

    test(`AligoProvider.send: an SMS refusal carrying ${phone}`, async () => {
      const error = await sendFailure(
        { type: "SMS", to: "01099990000", text: "hello" },
        respondWith({ result_code: -103, message: `${phone} 는 잘못된 번호` }),
      );

      expect(error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      expect(error.details).toMatchObject({ resultCode: "-103" });
      expectNoPhoneNumber(error);
    });

    test(`AligoProvider.send: an AlimTalk refusal carrying ${phone}`, async () => {
      const error = await sendFailure(
        {
          type: "ALIMTALK",
          to: "01099990000",
          templateId: "TPL_1",
          variables: { name: "Jane" },
          providerOptions: { templateContent: "#{name}" },
        },
        respondWith({ code: -99, message: `포인트가 부족합니다. (${phone})` }),
      );

      expect(error.code).toBe(KMsgErrorCode.INSUFFICIENT_BALANCE);
      expect(error.message).toBe("포인트가 부족합니다. (***)");
      expectNoPhoneNumber(error);
    });
  }
});
