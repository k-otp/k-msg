import { describe, expect, test } from "bun:test";
import {
  type KMsgError,
  KMsgErrorCode,
  normalizeProviderError,
} from "@k-msg/core";
import {
  ApiKeyError,
  BadRequestError,
  ClientError,
  DefaultError,
  MessageNotReceivedError,
  NetworkError,
  ServerError,
} from "solapi";
import { SolapiProvider } from "./provider.js";
import { mapSolapiError } from "./solapi.error.js";
import type { SolapiSdkClient } from "./solapi.internal.types.js";

// Every format shares the subscriber digits 1234 and 5678, and no other value
// in these fixtures contains them, so neither may appear anywhere afterwards.
const PHONE_FORMATS = [
  "01012345678",
  "010-1234-5678",
  "+82 10 1234 5678",
] as const;
const SUBSCRIBER_DIGITS = ["1234", "5678"] as const;

type SdkErrorArgs<T extends abstract new (...args: never) => unknown> =
  ConstructorParameters<T>[0];

function failedMessage(phone: string, index: number) {
  return {
    to: phone,
    from: phone,
    type: "SMS",
    statusMessage: `수신번호(${phone})가 유효하지 않습니다.`,
    country: "82",
    messageId: `M4V20240101000000ABCDE${index}`,
    statusCode: "3059",
    accountId: "acct_1",
    customFields: { note: `retry ${phone}` },
  };
}

function sdkErrors(phone: string): Array<[string, unknown]> {
  return [
    [
      "MessageNotReceivedError",
      new MessageNotReceivedError({
        failedMessageList: [failedMessage(phone, 0), failedMessage(phone, 1)],
        totalCount: 2,
      } as unknown as SdkErrorArgs<typeof MessageNotReceivedError>),
    ],
    [
      "BadRequestError",
      new BadRequestError({
        message: `invalid recipient ${phone}`,
        validationErrors: [`to: ${phone} is not a phone number`, "text: empty"],
      }),
    ],
    [
      "ClientError",
      new ClientError({
        errorCode: "ValidationError",
        errorMessage: `수신번호 ${phone} 형식 오류`,
        httpStatus: 400,
        url: "https://api.solapi.com/messages/v4/send-many/detail",
      }),
    ],
    [
      "ServerError",
      new ServerError({
        errorCode: "InternalError",
        errorMessage: `failed for ${phone}`,
        httpStatus: 500,
      }),
    ],
    [
      "DefaultError",
      new DefaultError({
        errorCode: "Unknown",
        errorMessage: `sender ${phone} rejected`,
      }),
    ],
    [
      "NetworkError",
      new NetworkError({
        url: "https://api.solapi.com/messages/v4/send-many/detail",
        method: "POST",
        cause: new Error(`socket closed while sending to ${phone}`),
      }),
    ],
    ["ApiKeyError", new ApiKeyError({ message: `bad key for ${phone}` })],
    ["Error", new Error(`unexpected reply for ${phone}`)],
  ];
}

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

describe("mapSolapiError redacts phone numbers", () => {
  for (const phone of PHONE_FORMATS) {
    test.each(sdkErrors(phone))(`%s carrying ${phone}`, (_name, sdkError) => {
      expectNoPhoneNumber(mapSolapiError(sdkError, "solapi"));
    });
  }

  test("keeps codes, counts and ids of failed messages", () => {
    const error = mapSolapiError(sdkErrors("01012345678")[0]?.[1], "solapi");

    expect(error.code).toBe(KMsgErrorCode.PROVIDER_ERROR);
    expect(error.details?.totalCount).toBe(2);
    expect(error.details?.failedMessageList).toEqual([
      {
        to: "***",
        from: "***",
        type: "SMS",
        statusMessage: "수신번호(***)가 유효하지 않습니다.",
        country: "82",
        messageId: "M4V20240101000000ABCDE0",
        statusCode: "3059",
        accountId: "acct_1",
        customFields: { note: "retry ***" },
      },
      expect.objectContaining({ messageId: "M4V20240101000000ABCDE1" }),
    ]);
  });

  test("keeps the error code and status of a client error", () => {
    const error = mapSolapiError(sdkErrors("010-1234-5678")[2]?.[1], "solapi");

    expect(error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
    expect(error.message).toBe("ValidationError: 수신번호 *** 형식 오류");
    expect(error.details).toMatchObject({
      httpStatus: 400,
      errorCode: "ValidationError",
      errorMessage: "수신번호 *** 형식 오류",
      url: "https://api.solapi.com/messages/v4/send-many/detail",
    });
  });

  test("keeps the validation errors that name no number", () => {
    const error = mapSolapiError(sdkErrors("01012345678")[1]?.[1], "solapi");

    expect(error.details?.validationErrors).toEqual([
      "to: *** is not a phone number",
      "text: empty",
    ]);
  });
});

describe("SolapiProvider.send redacts phone numbers in errors", () => {
  for (const phone of PHONE_FORMATS) {
    test(`a MessageNotReceivedError for ${phone}`, async () => {
      const client: SolapiSdkClient = {
        uploadFile: async () => {
          throw new Error("unused");
        },
        getBalance: async () => {
          throw new Error("unused");
        },
        getMessages: async () => {
          throw new Error("unused");
        },
        send: async () => {
          throw sdkErrors(phone)[0]?.[1];
        },
      };
      const provider = new SolapiProvider(
        {
          apiKey: "key",
          apiSecret: "secret",
          defaultFrom: "0200000000",
        },
        client,
      );

      const result = await provider.send({
        type: "SMS",
        to: "01099990000",
        text: "hello",
      });

      expect(result.isFailure).toBe(true);
      if (result.isFailure) {
        expect(result.error.details?.totalCount).toBe(2);
        expectNoPhoneNumber(result.error);
      }
    });
  }
});
