import { describe, expect, test } from "bun:test";
import { KMsgError, KMsgErrorCode } from "@k-msg/core";
import { createNhnProvider, NhnProvider } from "./provider.js";

type CapturedRequest = {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: Record<string, unknown> | undefined;
};

function createMockFetch(
  handlers: Array<(req: CapturedRequest) => Response | Promise<Response>>,
) {
  const calls: CapturedRequest[] = [];
  let index = 0;

  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    const method = init?.method ?? "GET";
    const headers: Record<string, string> = {};
    if (init?.headers && typeof init.headers === "object") {
      for (const [key, value] of Object.entries(
        init.headers as Record<string, string>,
      )) {
        headers[key] = value;
      }
    }
    const body =
      typeof init?.body === "string"
        ? (JSON.parse(init.body) as Record<string, unknown>)
        : undefined;

    const captured: CapturedRequest = { url, method, headers, body };
    calls.push(captured);

    const handler = handlers[Math.min(index, handlers.length - 1)];
    index += 1;
    if (!handler) {
      throw new Error("Unexpected fetch call");
    }
    return handler(captured);
  }) as unknown as typeof fetch;

  return { fetch: fetchImpl, calls };
}

function jsonResponse(
  payload: unknown,
  init: { status?: number; headers?: Record<string, string> } = {},
): Response {
  return new Response(JSON.stringify(payload), {
    status: init.status ?? 200,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
}

describe("NhnProvider", () => {
  describe("configuration and capability separation", () => {
    test("throws when neither SMS nor AlimTalk credentials are provided", () => {
      expect(() => new NhnProvider({})).toThrow(KMsgError);
      expect(() => new NhnProvider({ smsAppKey: "only-app-key" })).toThrow(
        KMsgError,
      );
      expect(
        () => new NhnProvider({ alimtalkSecretKey: "only-secret" }),
      ).toThrow(KMsgError);
    });

    test("supports SMS-only configuration", async () => {
      const provider = new NhnProvider({
        smsAppKey: "sms-app",
        smsSecretKey: "sms-secret",
        defaultFrom: "01000000000",
      });

      expect(provider.id).toBe("nhn");
      expect(provider.supportedTypes).toEqual(["SMS", "LMS", "MMS"]);

      const result = await provider.send({
        type: "ALIMTALK",
        to: "01012345678",
        templateId: "TPL_001",
        variables: {},
      });
      expect(result.isFailure).toBe(true);
      if (result.isFailure) {
        expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      }
    });

    test("supports AlimTalk-only configuration", async () => {
      const provider = new NhnProvider({
        alimtalkAppKey: "alim-app",
        alimtalkSecretKey: "alim-secret",
        senderKey: "sender-key-40",
      });

      expect(provider.supportedTypes).toEqual(["ALIMTALK"]);

      const result = await provider.send({
        type: "SMS",
        to: "01012345678",
        from: "01000000000",
        text: "hello",
      });
      expect(result.isFailure).toBe(true);
      if (result.isFailure) {
        expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      }
    });

    test("supports combined SMS and AlimTalk configuration", () => {
      const provider = createNhnProvider({
        smsAppKey: "sms-app",
        smsSecretKey: "sms-secret",
        alimtalkAppKey: "alim-app",
        alimtalkSecretKey: "alim-secret",
      });

      expect(provider.supportedTypes).toEqual([
        "ALIMTALK",
        "SMS",
        "LMS",
        "MMS",
      ]);
      expect(provider.getOnboardingSpec().providerId).toBe("nhn");
      expect(provider.transportCapabilities).toEqual({
        abortSignal: "supported",
        injectableFetch: "supported",
      });
    });

    test("healthCheck validates configured URLs without sending requests", async () => {
      const healthyProvider = new NhnProvider({
        smsAppKey: "sms-app",
        smsSecretKey: "sms-secret",
        alimtalkAppKey: "alim-app",
        alimtalkSecretKey: "alim-secret",
      });
      const healthy = await healthyProvider.healthCheck();
      expect(healthy.healthy).toBe(true);
      expect(healthy.issues).toEqual([]);

      const badUrlProvider = new NhnProvider({
        smsAppKey: "sms-app",
        smsSecretKey: "sms-secret",
        smsBaseUrl: "not-a-valid-url",
      });
      const unhealthy = await badUrlProvider.healthCheck();
      expect(unhealthy.healthy).toBe(false);
      expect(unhealthy.issues).toContain("Invalid smsBaseUrl");
    });
  });

  describe("SMS / LMS / MMS sending", () => {
    test("sends short SMS via SMS v3.0 endpoint", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: {
              isSuccessful: true,
              resultCode: 0,
              resultMessage: "SUCCESS",
            },
            body: {
              data: {
                requestId: "20261222100000REQ1",
                statusCode: "2",
                sendResultList: [
                  {
                    recipientNo: "01012345678",
                    resultCode: 0,
                    resultMessage: "SUCCESS",
                    recipientSeq: 1,
                  },
                ],
              },
            },
          }),
      ]);

      const provider = new NhnProvider({
        smsAppKey: "my-sms-app",
        smsSecretKey: "my-sms-secret",
        defaultFrom: "01000000000",
      });

      const scheduledAt = new Date("2026-12-22T01:30:00.000Z"); // 10:30 KST
      const result = await provider.send(
        {
          type: "SMS",
          to: "010-1234-5678",
          text: "Verification code: 123456",
          options: { scheduledAt },
        },
        { fetch: mock.fetch },
      );

      expect(result.isSuccess).toBe(true);
      if (result.isSuccess) {
        expect(result.value.providerId).toBe("nhn");
        expect(result.value.providerMessageId).toBe("20261222100000REQ1:1");
        expect(result.value.status).toBe("PENDING");
        expect(result.value.to).toBe("01012345678");
      }

      expect(mock.calls).toHaveLength(1);
      expect(mock.calls[0]?.url).toBe(
        "https://sms.api.nhncloudservice.com/sms/v3.0/appKeys/my-sms-app/sender/sms",
      );
      expect(mock.calls[0]?.headers["X-Secret-Key"]).toBe("my-sms-secret");
      expect(mock.calls[0]?.body).toEqual({
        body: "Verification code: 123456",
        sendNo: "01000000000",
        requestDate: "2026-12-22 10:30",
        recipientList: [{ recipientNo: "01012345678" }],
      });
    });

    test("sends LMS via sender/mms and derives title when subject is omitted", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: {
              isSuccessful: true,
              resultCode: 0,
              resultMessage: "SUCCESS",
            },
            body: {
              data: {
                requestId: "LMS_REQ_1",
                sendResultList: [{ recipientSeq: 2, resultCode: 0 }],
              },
            },
          }),
      ]);

      const provider = new NhnProvider({
        smsAppKey: "my-sms-app",
        smsSecretKey: "my-sms-secret",
        defaultFrom: "01000000000",
      });

      const longBody = "A".repeat(120);
      const result = await provider.send(
        {
          type: "LMS",
          to: "01012345678",
          text: longBody,
        },
        { fetch: mock.fetch },
      );

      expect(result.isSuccess).toBe(true);
      if (result.isSuccess) {
        expect(result.value.providerMessageId).toBe("LMS_REQ_1:2");
        expect(result.value.status).toBe("SENT");
      }

      expect(mock.calls[0]?.url).toContain("/sender/mms");
      expect(mock.calls[0]?.body?.title).toBe("A".repeat(40));
      expect(mock.calls[0]?.body?.body).toBe(longBody);
    });

    test("uploads JPEG attachment and sends MMS with attachFileIdList", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: {
              isSuccessful: true,
              resultCode: 0,
              resultMessage: "SUCCESS",
            },
            body: {
              data: {
                fileId: 42,
                fileName: "promo.jpg",
              },
            },
          }),
        () =>
          jsonResponse({
            header: {
              isSuccessful: true,
              resultCode: 0,
              resultMessage: "SUCCESS",
            },
            body: {
              data: {
                requestId: "MMS_REQ_99",
                sendResultList: [{ recipientSeq: 1, resultCode: 0 }],
              },
            },
          }),
      ]);

      const provider = new NhnProvider({
        smsAppKey: "my-sms-app",
        smsSecretKey: "my-sms-secret",
        defaultFrom: "01000000000",
        createUser: "notifier",
      });

      const result = await provider.send(
        {
          type: "MMS",
          to: "01012345678",
          subject: "Promo",
          text: "See attached image",
          media: {
            image: {
              bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]),
              filename: "promo.jpg",
              contentType: "image/jpeg",
            },
          },
        },
        { fetch: mock.fetch },
      );

      expect(result.isSuccess).toBe(true);
      expect(mock.calls).toHaveLength(2);
      expect(mock.calls[0]?.url).toContain("/attachfile/binaryUpload");
      expect(mock.calls[0]?.body).toEqual({
        fileName: "promo.jpg",
        createUser: "notifier",
        fileBody: "/9j/2Q==",
      });
      expect(mock.calls[1]?.url).toContain("/sender/mms");
      expect(mock.calls[1]?.body?.attachFileIdList).toEqual([42]);
    });

    test("validates EUC-KR byte limits and rejects unsupported emojis", async () => {
      const provider = new NhnProvider({
        smsAppKey: "my-sms-app",
        smsSecretKey: "my-sms-secret",
        defaultFrom: "01000000000",
      });

      const tooLongSms = await provider.send({
        type: "SMS",
        to: "01012345678",
        text: "A".repeat(91),
      });
      expect(tooLongSms.isFailure).toBe(true);
      if (tooLongSms.isFailure) {
        expect(tooLongSms.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      }

      const emojiSms = await provider.send({
        type: "SMS",
        to: "01012345678",
        text: "Hello 😀",
      });
      expect(emojiSms.isFailure).toBe(true);
      if (emojiSms.isFailure) {
        expect(emojiSms.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      }

      const nonJpegMms = await provider.send({
        type: "MMS",
        to: "01012345678",
        text: "Hi",
        media: {
          image: {
            bytes: new Uint8Array([1, 2, 3]),
            filename: "photo.png",
            contentType: "image/png",
          },
        },
      });
      expect(nonJpegMms.isFailure).toBe(true);
      if (nonJpegMms.isFailure) {
        expect(nonJpegMms.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      }
    });
  });

  describe("AlimTalk sending", () => {
    test("maps variables to templateParameter, failover to resendParameter, and idempotencyKey header", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: {
              isSuccessful: true,
              resultCode: 0,
              resultMessage: "SUCCESS",
            },
            message: {
              requestId: "ALIM_REQ_1",
              sendResults: [
                {
                  recipientSeq: 1,
                  recipientNo: "01012345678",
                  resultCode: 0,
                  resultMessage: "SUCCESS",
                },
              ],
            },
          }),
      ]);

      const provider = new NhnProvider({
        alimtalkAppKey: "my-alim-app",
        alimtalkSecretKey: "my-alim-secret",
        senderKey: "default-sender-key",
        defaultFrom: "01000000000",
      });

      const result = await provider.send(
        {
          type: "ALIMTALK",
          to: "01012345678",
          templateId: "AUTH_CODE",
          variables: { code: "654321", minutes: 5 },
          idempotencyKey: "order-123-otp",
          failover: {
            enabled: true,
            fallbackChannel: "lms",
            fallbackTitle: "Auth Code",
            fallbackContent: "Your code is 654321",
          },
        },
        { fetch: mock.fetch },
      );

      expect(result.isSuccess).toBe(true);
      if (result.isSuccess) {
        expect(result.value.providerMessageId).toBe("ALIM_REQ_1:1");
        expect(result.value.status).toBe("SENT");
      }

      expect(mock.calls).toHaveLength(1);
      expect(mock.calls[0]?.url).toBe(
        "https://kakaotalk-bizmessage.api.nhncloudservice.com/alimtalk/v2.3/appkeys/my-alim-app/messages",
      );
      expect(mock.calls[0]?.headers["X-Secret-Key"]).toBe("my-alim-secret");
      expect(mock.calls[0]?.headers["X-NC-API-IDEMPOTENCY-KEY"]).toBe(
        "order-123-otp",
      );
      expect(mock.calls[0]?.body).toEqual({
        senderKey: "default-sender-key",
        templateCode: "AUTH_CODE",
        recipientList: [
          {
            recipientNo: "01012345678",
            templateParameter: { code: "654321", minutes: "5" },
            resendParameter: {
              isResend: true,
              resendType: "LMS",
              resendTitle: "Auth Code",
              resendContent: "Your code is 654321",
              resendSendNo: "01000000000",
            },
          },
        ],
      });
    });

    test("disables native resend when failover.enabled is false", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: { isSuccessful: true, resultCode: 0, resultMessage: "OK" },
            message: {
              requestId: "ALIM_REQ_2",
              sendResults: [{ recipientSeq: 1, resultCode: 0 }],
            },
          }),
      ]);

      const provider = new NhnProvider({
        alimtalkAppKey: "my-alim-app",
        alimtalkSecretKey: "my-alim-secret",
        senderKey: "default-sender-key",
      });

      const result = await provider.send(
        {
          type: "ALIMTALK",
          to: "01012345678",
          templateId: "TPL_1",
          variables: {},
          failover: { enabled: false },
        },
        { fetch: mock.fetch },
      );

      expect(result.isSuccess).toBe(true);
      expect(
        mock.calls[0]?.headers["X-NC-API-IDEMPOTENCY-KEY"],
      ).toBeUndefined();
      const recipientList = mock.calls[0]?.body?.recipientList as Array<
        Record<string, unknown>
      >;
      expect(recipientList[0]?.resendParameter).toEqual({ isResend: false });
    });
  });

  describe("API error handling and phone redaction", () => {
    test("detects HTTP 200 with header.isSuccessful === false and redacts phone numbers", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: {
              isSuccessful: false,
              resultCode: -1001,
              resultMessage: "Invalid secret key for recipient 010-9876-5432",
            },
          }),
      ]);

      const provider = new NhnProvider({
        smsAppKey: "sms-app",
        smsSecretKey: "bad-secret",
        defaultFrom: "01000000000",
      });

      const result = await provider.send(
        { type: "SMS", to: "01098765432", text: "hi" },
        { fetch: mock.fetch },
      );

      expect(result.isFailure).toBe(true);
      if (result.isFailure) {
        expect(result.error.code).toBe(KMsgErrorCode.AUTHENTICATION_FAILED);
        expect(result.error.message).not.toContain("010-9876-5432");
        expect(result.error.message).toContain("***");
        expect(result.error.details?.providerErrorCode).toBe("-1001");
      }
    });

    test("detects HTTP 200 with per-recipient non-zero resultCode on SMS and AlimTalk", async () => {
      const smsMock = createMockFetch([
        () =>
          jsonResponse({
            header: { isSuccessful: true, resultCode: 0, resultMessage: "OK" },
            body: {
              data: {
                requestId: "REQ_ERR",
                sendResultList: [
                  {
                    recipientNo: "01012345678",
                    recipientSeq: 1,
                    resultCode: -2014,
                    resultMessage: "Invalid recipient parameter 01012345678",
                  },
                ],
              },
            },
          }),
      ]);

      const alimMock = createMockFetch([
        () =>
          jsonResponse({
            header: { isSuccessful: true, resultCode: 0, resultMessage: "OK" },
            message: {
              requestId: "ALIM_ERR",
              sendResults: [
                {
                  recipientSeq: 1,
                  resultCode: -3003,
                  resultMessage: "Template does not exist.",
                },
              ],
            },
          }),
      ]);

      const provider = new NhnProvider({
        smsAppKey: "sms-app",
        smsSecretKey: "sms-secret",
        alimtalkAppKey: "alim-app",
        alimtalkSecretKey: "alim-secret",
        defaultFrom: "01000000000",
        senderKey: "sender-key",
      });

      const smsRes = await provider.send(
        { type: "SMS", to: "01012345678", text: "hi" },
        { fetch: smsMock.fetch },
      );
      expect(smsRes.isFailure).toBe(true);
      if (smsRes.isFailure) {
        expect(smsRes.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
        expect(smsRes.error.message).not.toContain("01012345678");
      }

      const alimRes = await provider.send(
        {
          type: "ALIMTALK",
          to: "01012345678",
          templateId: "MISSING",
          variables: {},
        },
        { fetch: alimMock.fetch },
      );
      expect(alimRes.isFailure).toBe(true);
      if (alimRes.isFailure) {
        expect(alimRes.error.code).toBe(KMsgErrorCode.TEMPLATE_NOT_FOUND);
        expect(alimRes.error.details?.providerErrorCode).toBe("-3003");
      }
    });

    test("maps HTTP 429 with Retry-After header to RATE_LIMIT_EXCEEDED", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse(
            {
              header: {
                isSuccessful: false,
                resultCode: 429,
                resultMessage: "Too many requests",
              },
            },
            { status: 429, headers: { "Retry-After": "12" } },
          ),
      ]);

      const provider = new NhnProvider({
        smsAppKey: "sms-app",
        smsSecretKey: "sms-secret",
        defaultFrom: "01000000000",
      });

      const result = await provider.send(
        { type: "SMS", to: "01012345678", text: "hi" },
        { fetch: mock.fetch },
      );
      expect(result.isFailure).toBe(true);
      if (result.isFailure) {
        expect(result.error.code).toBe(KMsgErrorCode.RATE_LIMIT_EXCEEDED);
        expect(result.error.details?.httpStatus).toBe(429);
        expect(result.error.details?.retryAfterMs).toBe(12000);
      }
    });
  });

  describe("getDeliveryStatus", () => {
    test("queries SMS delivery status and parses KST timestamps", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: { isSuccessful: true, resultCode: 0, resultMessage: "OK" },
            body: {
              data: {
                requestId: "REQ_1",
                recipientSeq: 2,
                msgStatus: "3",
                msgStatusName: "successful",
                resultCode: "1000",
                resultCodeName: "successful",
                requestDate: "2026-12-22 10:06:30.0",
                resultDate: "2026-12-22 10:06:42.0",
              },
            },
          }),
      ]);

      const provider = new NhnProvider({
        smsAppKey: "sms-app",
        smsSecretKey: "sms-secret",
      });

      const result = await provider.getDeliveryStatus(
        {
          providerMessageId: "REQ_1:2",
          type: "SMS",
          to: "01012345678",
          requestedAt: new Date("2026-12-22T01:06:00.000Z"),
        },
        { fetch: mock.fetch },
      );

      expect(result.isSuccess).toBe(true);
      expect(mock.calls[0]?.url).toBe(
        "https://sms.api.nhncloudservice.com/sms/v3.0/appKeys/sms-app/sender/sms/REQ_1?recipientSeq=2",
      );
      if (result.isSuccess && result.value) {
        expect(result.value.status).toBe("DELIVERED");
        expect(result.value.statusCode).toBe("1000");
        expect(result.value.sentAt?.toISOString()).toBe(
          "2026-12-22T01:06:30.000Z",
        );
        expect(result.value.deliveredAt?.toISOString()).toBe(
          "2026-12-22T01:06:42.000Z",
        );
      }
    });

    test("queries AlimTalk delivery status and resolves native fallback RSC04/RSC05", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: { isSuccessful: true, resultCode: 0, resultMessage: "OK" },
            message: {
              requestId: "ALIM_1",
              recipientSeq: 1,
              messageStatus: "FAILED",
              resultCode: "3018",
              resultCodeName: "Not a KakaoTalk user",
              resendStatus: "RSC04",
              resendStatusName: "Fallback succeeded",
              resendResultCode: "1000",
              requestDate: "2026-12-22 10:00:00",
              receiveDate: "2026-12-22 10:00:05",
            },
          }),
        () =>
          jsonResponse({
            header: { isSuccessful: true, resultCode: 0, resultMessage: "OK" },
            message: {
              requestId: "ALIM_2",
              recipientSeq: 1,
              messageStatus: "FAILED",
              resultCode: "3018",
              resultCodeName: "Not a KakaoTalk user",
              resendStatus: "RSC05",
              resendStatusName: "Fallback failed",
              resendResultCode: "2001",
              requestDate: "2026-12-22 10:00:00",
              receiveDate: "2026-12-22 10:00:05",
            },
          }),
      ]);

      const provider = new NhnProvider({
        alimtalkAppKey: "alim-app",
        alimtalkSecretKey: "alim-secret",
      });

      const deliveredViaFallback = await provider.getDeliveryStatus(
        {
          providerMessageId: "ALIM_1",
          type: "ALIMTALK",
          to: "01012345678",
          requestedAt: new Date("2026-12-22T01:00:00.000Z"),
        },
        { fetch: mock.fetch },
      );

      expect(deliveredViaFallback.isSuccess).toBe(true);
      expect(mock.calls[0]?.url).toBe(
        "https://kakaotalk-bizmessage.api.nhncloudservice.com/alimtalk/v2.3/appkeys/alim-app/messages/ALIM_1/1",
      );
      if (deliveredViaFallback.isSuccess && deliveredViaFallback.value) {
        expect(deliveredViaFallback.value.status).toBe("DELIVERED");
        expect(deliveredViaFallback.value.statusCode).toBe("3018");
        expect(deliveredViaFallback.value.fallback).toEqual({
          status: "DELIVERED",
          statusCode: "1000",
          statusMessage: "Fallback succeeded",
        });
      }

      const failedFallback = await provider.getDeliveryStatus(
        {
          providerMessageId: "ALIM_2:1",
          type: "ALIMTALK",
          to: "01012345678",
          requestedAt: new Date("2026-12-22T01:00:00.000Z"),
        },
        { fetch: mock.fetch },
      );

      expect(failedFallback.isSuccess).toBe(true);
      if (failedFallback.isSuccess && failedFallback.value) {
        expect(failedFallback.value.status).toBe("FAILED");
        expect(failedFallback.value.fallback).toEqual({
          status: "FAILED",
          statusCode: "2001",
          statusMessage: "Fallback failed",
        });
      }
    });

    test("returns ok(null) on HTTP 404", async () => {
      const mock = createMockFetch([() => new Response("", { status: 404 })]);

      const provider = new NhnProvider({
        smsAppKey: "sms-app",
        smsSecretKey: "sms-secret",
      });

      const result = await provider.getDeliveryStatus(
        {
          providerMessageId: "MISSING:1",
          type: "LMS",
          to: "01012345678",
          requestedAt: new Date(),
        },
        { fetch: mock.fetch },
      );
      expect(result.isSuccess).toBe(true);
      if (result.isSuccess) {
        expect(result.value).toBeNull();
      }
    });
  });
  describe("review fixes", () => {
    const smsOk = {
      header: { isSuccessful: true, resultCode: 0, resultMessage: "SUCCESS" },
      body: {
        data: {
          requestId: "REQ_OK",
          statusCode: "2",
          sendResultList: [{ recipientSeq: 1, resultCode: 0 }],
        },
      },
    };
    const alimOk = {
      header: { isSuccessful: true, resultCode: 0, resultMessage: "SUCCESS" },
      message: {
        requestId: "ALIM_OK",
        sendResults: [{ recipientSeq: 1, resultCode: 0 }],
      },
    };

    function smsProvider() {
      return new NhnProvider({
        smsAppKey: "sms-app",
        smsSecretKey: "sms-secret",
        defaultFrom: "01000000000",
      });
    }

    function alimProvider() {
      return new NhnProvider({
        alimtalkAppKey: "alim-app",
        alimtalkSecretKey: "alim-secret",
        senderKey: "sender-key",
        defaultFrom: "01000000000",
      });
    }

    function headerError(resultCode: number, resultMessage: string) {
      return jsonResponse({
        header: { isSuccessful: false, resultCode, resultMessage },
      });
    }

    test("maps SMS API result codes by the SMS error-code table", async () => {
      const cases: Array<[number, string, KMsgErrorCode]> = [
        [-1000, "Invalid appKey.", KMsgErrorCode.AUTHENTICATION_FAILED],
        [-1004, "Not allow ip.", KMsgErrorCode.AUTHENTICATION_FAILED],
        [-2000, "Date format error.", KMsgErrorCode.INVALID_REQUEST],
        [
          -2001,
          "RecipientList can not be null.",
          KMsgErrorCode.INVALID_REQUEST,
        ],
        [-2002, "Invalid attach file name.", KMsgErrorCode.INVALID_REQUEST],
        [
          -2024,
          "LMS/MMS Type is not sent to outside of Korea.",
          KMsgErrorCode.INVALID_REQUEST,
        ],
        [-2110, "Template is not exist.", KMsgErrorCode.TEMPLATE_NOT_FOUND],
        [-9999, "System error.", KMsgErrorCode.PROVIDER_ERROR],
      ];

      for (const [resultCode, resultMessage, expected] of cases) {
        const mock = createMockFetch([
          () => headerError(resultCode, resultMessage),
        ]);
        const result = await smsProvider().send(
          { type: "SMS", to: "01012345678", text: "hi" },
          { fetch: mock.fetch },
        );
        expect(result.isFailure).toBe(true);
        if (result.isFailure) {
          expect(result.error.code).toBe(expected);
          expect(result.error.details?.providerErrorCode).toBe(
            String(resultCode),
          );
        }
      }
    });

    test("maps AlimTalk API result codes by the Bizmessage error-code table", async () => {
      const cases: Array<[number, string, KMsgErrorCode]> = [
        [-1000, "Invalid appKey.", KMsgErrorCode.AUTHENTICATION_FAILED],
        [-1001, "Invalid secretKey.", KMsgErrorCode.AUTHENTICATION_FAILED],
        [-1003, "Invalid Sms Sendno", KMsgErrorCode.INVALID_REQUEST],
        [
          -2025,
          "You can not send messages on past dates. Please check requestDate again.",
          KMsgErrorCode.INVALID_REQUEST,
        ],
        [-3003, "Template does not exist.", KMsgErrorCode.TEMPLATE_NOT_FOUND],
        [-4004, "Not exist appkey.", KMsgErrorCode.AUTHENTICATION_FAILED],
        [-9999, "System error.", KMsgErrorCode.PROVIDER_ERROR],
      ];

      for (const [resultCode, resultMessage, expected] of cases) {
        const mock = createMockFetch([
          () => headerError(resultCode, resultMessage),
        ]);
        const result = await alimProvider().send(
          {
            type: "ALIMTALK",
            to: "01012345678",
            templateId: "TPL_1",
            variables: {},
          },
          { fetch: mock.fetch },
        );
        expect(result.isFailure).toBe(true);
        if (result.isFailure) {
          expect(result.error.code).toBe(expected);
          expect(result.error.details?.providerErrorCode).toBe(
            String(resultCode),
          );
        }
      }
    });

    test("maps a per-recipient AlimTalk -3003 to TEMPLATE_NOT_FOUND", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: { isSuccessful: true, resultCode: 0, resultMessage: "OK" },
            message: {
              requestId: "ALIM_ERR",
              sendResults: [
                {
                  recipientSeq: 1,
                  resultCode: -3003,
                  resultMessage: "Template does not exist.",
                },
              ],
            },
          }),
      ]);
      const result = await alimProvider().send(
        {
          type: "ALIMTALK",
          to: "01012345678",
          templateId: "MISSING",
          variables: {},
        },
        { fetch: mock.fetch },
      );
      expect(result.isFailure).toBe(true);
      if (result.isFailure) {
        expect(result.error.code).toBe(KMsgErrorCode.TEMPLATE_NOT_FOUND);
      }
    });

    test("keeps the console fallback default when failover.enabled is omitted", async () => {
      const mock = createMockFetch([() => jsonResponse(alimOk)]);
      const result = await alimProvider().send(
        {
          type: "ALIMTALK",
          to: "01012345678",
          templateId: "TPL_1",
          variables: {},
          failover: {},
        },
        { fetch: mock.fetch },
      );
      expect(result.isSuccess).toBe(true);
      const recipientList = mock.calls[0]?.body?.recipientList as Array<
        Record<string, unknown>
      >;
      expect(recipientList[0]?.resendParameter).toBeUndefined();
    });

    test("sends fallback fields when failover.enabled is omitted but content is given", async () => {
      const mock = createMockFetch([() => jsonResponse(alimOk)]);
      const result = await alimProvider().send(
        {
          type: "ALIMTALK",
          to: "01012345678",
          templateId: "TPL_1",
          variables: {},
          failover: {
            fallbackChannel: "lms",
            fallbackTitle: "Fallback",
            fallbackContent: "Fallback body",
          },
        },
        { fetch: mock.fetch },
      );
      expect(result.isSuccess).toBe(true);
      const recipientList = mock.calls[0]?.body?.recipientList as Array<
        Record<string, unknown>
      >;
      expect(recipientList[0]?.resendParameter).toEqual({
        isResend: true,
        resendType: "LMS",
        resendTitle: "Fallback",
        resendContent: "Fallback body",
        resendSendNo: "01000000000",
      });
    });

    test("rejects international LMS and MMS before any request", async () => {
      for (const type of ["LMS", "MMS"] as const) {
        const mock = createMockFetch([() => jsonResponse(smsOk)]);
        const result = await smsProvider().send(
          {
            type,
            to: "415-555-0100",
            text: "hello",
            options: { country: "1" },
            ...(type === "MMS"
              ? {
                  media: {
                    image: {
                      bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]),
                      filename: "promo.jpg",
                      contentType: "image/jpeg",
                    },
                  },
                }
              : {}),
          },
          { fetch: mock.fetch },
        );
        expect(result.isFailure).toBe(true);
        if (result.isFailure) {
          expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
          expect(result.error.details?.reason).toBe("UNSUPPORTED_COUNTRY");
        }
        expect(mock.calls).toHaveLength(0);
      }
    });

    test("still sends international SMS with countryCode", async () => {
      const mock = createMockFetch([() => jsonResponse(smsOk)]);
      const result = await smsProvider().send(
        {
          type: "SMS",
          to: "415-555-0100",
          text: "hello",
          options: { country: "1" },
        },
        { fetch: mock.fetch },
      );
      expect(result.isSuccess).toBe(true);
      expect(mock.calls[0]?.body?.recipientList).toEqual([
        { recipientNo: "4155550100", countryCode: "1" },
      ]);
    });

    test("returns PROVIDER_ERROR when the SMS recipient result list is empty", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: { isSuccessful: true, resultCode: 0 },
            body: { data: { requestId: "REQ_EMPTY", sendResultList: [] } },
          }),
      ]);
      const result = await smsProvider().send(
        { type: "SMS", to: "01012345678", text: "hi" },
        { fetch: mock.fetch },
      );
      expect(result.isFailure).toBe(true);
      if (result.isFailure) {
        expect(result.error.code).toBe(KMsgErrorCode.PROVIDER_ERROR);
        expect(result.error.details?.requestId).toBe("REQ_EMPTY");
      }
    });

    test("returns PROVIDER_ERROR when the SMS request statusCode is 3", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: { isSuccessful: true, resultCode: 0 },
            body: {
              data: {
                requestId: "REQ_FAILED",
                statusCode: "3",
                sendResultList: [{ recipientSeq: 1, resultCode: 0 }],
              },
            },
          }),
      ]);
      const result = await smsProvider().send(
        { type: "SMS", to: "01012345678", text: "hi" },
        { fetch: mock.fetch },
      );
      expect(result.isFailure).toBe(true);
      if (result.isFailure) {
        expect(result.error.code).toBe(KMsgErrorCode.PROVIDER_ERROR);
        expect(result.error.details?.requestStatusCode).toBe("3");
      }
    });

    test("returns PROVIDER_ERROR when the AlimTalk recipient result list is missing", async () => {
      const mock = createMockFetch([
        () =>
          jsonResponse({
            header: { isSuccessful: true, resultCode: 0 },
            message: { requestId: "ALIM_EMPTY" },
          }),
      ]);
      const result = await alimProvider().send(
        {
          type: "ALIMTALK",
          to: "01012345678",
          templateId: "TPL_1",
          variables: {},
        },
        { fetch: mock.fetch },
      );
      expect(result.isFailure).toBe(true);
      if (result.isFailure) {
        expect(result.error.code).toBe(KMsgErrorCode.PROVIDER_ERROR);
        expect(result.error.details?.requestId).toBe("ALIM_EMPTY");
      }
    });
  });
});
