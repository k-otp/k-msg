import { afterEach, describe, expect, test } from "bun:test";
import { KMsgErrorCode } from "@k-msg/core";
import { IWINVProvider } from "./provider.js";

// Bun's `typeof fetch` also declares `preconnect`, which these stubs never use.
const fetchStub = globalThis as unknown as {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
};

const originalFetch = globalThis.fetch;
const originalDateNow = Date.now;
const BASE64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function toBase64Utf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let output = "";
  let i = 0;
  while (i < bytes.length) {
    const a = bytes[i++] ?? 0;
    const b = bytes[i++] ?? 0;
    const c = bytes[i++] ?? 0;
    const chunk = (a << 16) | (b << 8) | c;
    output += BASE64_ALPHABET[(chunk >> 18) & 63];
    output += BASE64_ALPHABET[(chunk >> 12) & 63];
    output += i - 2 < bytes.length ? BASE64_ALPHABET[(chunk >> 6) & 63] : "=";
    output += i - 1 < bytes.length ? BASE64_ALPHABET[chunk & 63] : "=";
  }
  return output;
}

afterEach(() => {
  fetchStub.fetch = originalFetch;
  Date.now = originalDateNow;
});

describe("IWINVProvider", () => {
  test("uses default AlimTalk base URL when baseUrl is omitted", async () => {
    let calledUrl = "";

    fetchStub.fetch = async (input: RequestInfo | URL) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      return new Response(
        JSON.stringify({ code: 200, message: "ok", seqNo: 1 }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const result = await provider.send({
      type: "ALIMTALK",
      to: "01012345678",
      templateId: "TPL_1",
      variables: { code: 1234 },
      providerOptions: { templateContent: "#{code}" },
    });

    expect(result.isSuccess).toBe(true);
    expect(calledUrl).toBe("https://alimtalk.bizservice.iwinv.kr/api/v2/send/");
  });

  test("SMS uses v2 endpoint with Secret header and v2 payload", async () => {
    let calledUrl = "";
    let calledSecret = "";
    let calledBody: Record<string, unknown> = {};

    fetchStub.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      calledSecret = new Headers(init?.headers).get("secret") || "";
      calledBody = JSON.parse((init?.body as string) || "{}") as Record<
        string,
        unknown
      >;
      return new Response(
        JSON.stringify({
          resultCode: 14,
          message: "인증 요청이 올바르지 않습니다.",
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      debug: false,
    });

    const result = await provider.send({
      type: "SMS",
      to: "01012345678",
      from: "01000000000",
      text: "테스트",
    });

    expect(calledUrl).toBe("https://sms.bizservice.iwinv.kr/api/v2/send/");
    expect(calledSecret).toBe(toBase64Utf8("sms-api-key&sms-auth-key"));
    expect(calledBody.version).toBe("1.0");
    expect(calledBody.from).toBe("01000000000");
    expect(calledBody.to).toEqual(["01012345678"]);
    expect(calledBody.text).toBe("테스트");
    expect(calledBody.msgType).toBe("SMS");
    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error.code).toBe(KMsgErrorCode.AUTHENTICATION_FAILED);
    }
  });

  test("sends SMS with only the SMS keys (no AlimTalk apiKey)", async () => {
    let calledUrl = "";
    let calledSecret = "";

    fetchStub.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      calledSecret = new Headers(init?.headers).get("secret") || "";
      return new Response(
        JSON.stringify({
          resultCode: 0,
          message: "전송 성공",
          requestNo: "REQ_1",
          msgType: "SMS",
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
    });

    expect(provider.supportedTypes).toEqual(["SMS", "LMS", "MMS"]);

    const result = await provider.send({
      type: "SMS",
      to: "01012345678",
      from: "01000000000",
      text: "테스트",
    });

    expect(result.isSuccess).toBe(true);
    expect(calledUrl).toBe("https://sms.bizservice.iwinv.kr/api/v2/send/");
    expect(calledSecret).toBe(toBase64Utf8("sms-api-key&sms-auth-key"));
  });

  test("SMS-only config rejects AlimTalk calls without contacting IWINV", async () => {
    let calls = 0;
    fetchStub.fetch = async () => {
      calls += 1;
      return new Response("{}", { status: 200 });
    };

    const provider = new IWINVProvider({
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
    });

    const results = [
      await provider.send({
        type: "ALIMTALK",
        to: "01012345678",
        templateId: "TPL_1",
        variables: {},
      }),
      await provider.getDeliveryStatus({
        providerMessageId: "17",
        type: "ALIMTALK",
        to: "01012345678",
        requestedAt: new Date(),
      }),
      await provider.getBalance({ channel: "ALIMTALK" }),
      await provider.listTemplates(),
    ];

    for (const result of results) {
      expect(result.isFailure).toBe(true);
      if (result.isFailure) {
        expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
        expect(result.error.message).toContain("apiKey");
      }
    }
    expect(calls).toBe(0);
  });

  test("SMS-only config queries the SMS balance by default", async () => {
    let calledUrl = "";

    fetchStub.fetch = async (input: RequestInfo | URL) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      return new Response(
        JSON.stringify({ code: 0, message: "OK", charge: 3456 }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
    });

    const result = await provider.getBalance();

    expect(calledUrl).toBe("https://sms.bizservice.iwinv.kr/api/charge/");
    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value.channel).toBe("SMS");
      expect(result.value.amount).toBe(3456);
    }
  });

  test("requires the AlimTalk apiKey, both SMS keys or the RCS key", () => {
    expect(() => new IWINVProvider({})).toThrow(
      "IWINVProvider requires `apiKey` (AlimTalk), `smsApiKey` and `smsAuthKey` (SMS), or `rcsApiKey` (RCS)",
    );
    // A single legacy SMS key authenticates together with the AlimTalk apiKey.
    expect(() => new IWINVProvider({ smsAuthKey: "legacy-auth-key" })).toThrow(
      "IWINVProvider requires `apiKey` (AlimTalk), `smsApiKey` and `smsAuthKey` (SMS), or `rcsApiKey` (RCS)",
    );
  });

  test("maps numeric SMS response code 202 to clear auth message", async () => {
    fetchStub.fetch = async () => new Response("202", { status: 200 });

    const provider = new IWINVProvider({
      apiKey: "test-api-key",
      smsAuthKey: "legacy-auth-key",
      debug: false,
    });

    const result = await provider.send({
      type: "SMS",
      to: "01012345678",
      from: "01000000000",
      text: "테스트",
    });

    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error.code).toBe(KMsgErrorCode.AUTHENTICATION_FAILED);
      expect(result.error.message).toContain("SMS API 인증 실패");
    }
  });

  test("ALIMTALK uses AUTH header and v2 payload", async () => {
    let calledUrl = "";
    let calledAuth = "";
    let calledBody: Record<string, unknown> = {};

    fetchStub.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      calledAuth = new Headers(init?.headers).get("AUTH") || "";
      calledBody = JSON.parse((init?.body as string) || "{}") as Record<
        string,
        unknown
      >;

      return new Response(
        JSON.stringify({ code: 200, message: "ok", seqNo: 123 }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const result = await provider.send({
      type: "ALIMTALK",
      to: "01012345678",
      from: "01000000000",
      templateId: "TPL_1",
      variables: { code: 1234 },
      providerOptions: { templateContent: "#{code}" },
    });

    expect(calledUrl).toBe("https://alimtalk.bizservice.iwinv.kr/api/v2/send/");
    expect(calledAuth).toBe(toBase64Utf8("api-key"));
    expect(calledBody.templateCode).toBe("TPL_1");
    expect(calledBody.reserve).toBe("N");
    expect(Array.isArray(calledBody.list)).toBe(true);
    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value.status).toBe("SENT");
      expect(result.value.providerMessageId).toBe("123");
    }
  });

  test("ALIMTALK maps failover options to IWINV resend fields", async () => {
    let calledBody: Record<string, unknown> = {};

    fetchStub.fetch = async (_input: RequestInfo | URL, init?: RequestInit) => {
      calledBody = JSON.parse((init?.body as string) || "{}") as Record<
        string,
        unknown
      >;
      return new Response(
        JSON.stringify({ code: 200, message: "ok", seqNo: 456 }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const result = await provider.send({
      type: "ALIMTALK",
      to: "01012345678",
      from: "01000000000",
      templateId: "TPL_1",
      variables: { code: 1234 },
      providerOptions: { templateContent: "#{code}" },
      failover: {
        enabled: true,
        fallbackChannel: "lms",
        fallbackTitle: "fallback title",
        fallbackContent: "fallback body",
      },
    });

    expect(calledBody.reSend).toBe("Y");
    // "N" is IWINV's direct-input type, which sends resendContent; "Y" would
    // resend the AlimTalk text and drop fallbackContent.
    expect(calledBody.resendType).toBe("N");
    expect(calledBody.resendTitle).toBe("fallback title");
    expect(calledBody.resendContent).toBe("fallback body");
    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value.warnings).toBeUndefined();
    }
  });

  test("ALIMTALK maps numeric-only response code 501 to TEMPLATE_NOT_FOUND", async () => {
    fetchStub.fetch = async () => new Response("501", { status: 200 });

    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const result = await provider.send({
      type: "ALIMTALK",
      to: "01012345678",
      from: "01000000000",
      templateId: "TPL_1",
      variables: { code: 1234 },
      providerOptions: { templateContent: "#{code}" },
    });

    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error.code).toBe(KMsgErrorCode.TEMPLATE_NOT_FOUND);
    }
  });

  test("ALIMTALK uses providerOptions.templateParam when provided", async () => {
    let calledBody: Record<string, unknown> = {};

    fetchStub.fetch = async (_input: RequestInfo | URL, init?: RequestInit) => {
      calledBody = JSON.parse((init?.body as string) || "{}") as Record<
        string,
        unknown
      >;

      return new Response(
        JSON.stringify({ code: 200, message: "ok", seqNo: 1 }),
        {
          status: 200,
        },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const result = await provider.send({
      type: "ALIMTALK",
      to: "01012345678",
      from: "01000000000",
      templateId: "TPL_1",
      variables: { code: 1234 },
      providerOptions: { templateParam: ["A", "B", "C"] },
    });

    const list = (calledBody as Record<string, unknown>).list;
    expect(Array.isArray(list)).toBe(true);
    if (Array.isArray(list)) {
      const first = list[0];
      expect(first && typeof first === "object" && !Array.isArray(first)).toBe(
        true,
      );
      if (first && typeof first === "object" && !Array.isArray(first)) {
        expect((first as Record<string, unknown>).templateParam).toEqual([
          "A",
          "B",
          "C",
        ]);
      }
    }
    expect(result.isSuccess).toBe(true);
  });

  test("SMS supports providerOptions.msgType override (e.g. GSMS)", async () => {
    let calledBody: Record<string, unknown> = {};

    fetchStub.fetch = async (_input: RequestInfo | URL, init?: RequestInit) => {
      calledBody = JSON.parse((init?.body as string) || "{}") as Record<
        string,
        unknown
      >;
      return new Response(
        JSON.stringify({
          resultCode: 14,
          message: "인증 요청이 올바르지 않습니다.",
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      debug: false,
    });

    const result = await provider.send({
      type: "SMS",
      to: "01012345678",
      from: "01000000000",
      text: "테스트",
      providerOptions: { msgType: "GSMS" },
    });

    expect(calledBody.msgType).toBe("GSMS");
    expect(result.isFailure).toBe(true);
  });

  test("MMS uses multipart/form-data with secret header and image", async () => {
    let calledUrl = "";
    let calledSecret = "";
    let calledBody = null as BodyInit | null;

    fetchStub.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      calledSecret = new Headers(init?.headers).get("secret") || "";
      calledBody = init?.body ?? null;

      return new Response(
        JSON.stringify({
          resultCode: 0,
          message: "전송 성공",
          requestNo: "REQ_1",
          msgType: "MMS",
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      debug: false,
    });

    const result = await provider.send({
      type: "MMS",
      to: "01012345678",
      from: "01000000000",
      text: "테스트",
      media: {
        image: {
          bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]),
          filename: "test.jpg",
          contentType: "image/jpeg",
        },
      },
    });

    expect(calledUrl).toBe("https://sms.bizservice.iwinv.kr/api/v2/send/");
    expect(calledSecret).toBe(toBase64Utf8("sms-api-key&sms-auth-key"));
    expect(calledBody instanceof FormData).toBe(true);
    if (calledBody instanceof FormData) {
      expect(calledBody.get("version")).toBe("1.0");
      expect(calledBody.get("from")).toBe("01000000000");
      expect(calledBody.get("to")).toBe("01012345678");
      expect(calledBody.get("title")).toBe("테스트");
      expect(calledBody.get("text")).toBe("테스트");
      const image = calledBody.get("image");
      expect(image).toBeTruthy();
      expect(image instanceof Blob).toBe(true);
    }
    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value.status).toBe("SENT");
      expect(result.value.providerMessageId).toBe("REQ_1");
    }
  });

  test("MMS fails when image is missing", async () => {
    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      debug: false,
    });

    const result = await provider.send({
      type: "MMS",
      to: "01012345678",
      from: "01000000000",
      text: "테스트",
    });

    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      expect(result.error.message).toContain("blob or bytes");
    }
  });

  test("MMS supports blob input", async () => {
    let calledBody = null as BodyInit | null;

    fetchStub.fetch = async (_input: RequestInfo | URL, init?: RequestInit) => {
      calledBody = init?.body ?? null;
      return new Response(
        JSON.stringify({
          resultCode: 0,
          message: "전송 성공",
          requestNo: "REQ_3",
          msgType: "MMS",
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      debug: false,
    });

    const blob = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], {
      type: "image/jpeg",
    });

    const result = await provider.send({
      type: "MMS",
      to: "01012345678",
      from: "01000000000",
      text: "테스트",
      media: {
        image: {
          blob,
          filename: "photo.jpg",
        },
      },
    });

    expect(calledBody instanceof FormData).toBe(true);
    if (calledBody instanceof FormData) {
      const image = calledBody.get("image");
      expect(image instanceof Blob).toBe(true);
    }
    expect(result.isSuccess).toBe(true);
  });

  test("MMS rejects media.image.ref with INVALID_REQUEST", async () => {
    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      debug: false,
    });

    const result = await provider.send({
      type: "MMS",
      to: "01012345678",
      from: "01000000000",
      text: "테스트",
      media: {
        image: {
          ref: "https://example.com/image.jpg",
        },
      },
    });

    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      expect(result.error.message).toContain("caller must provide blob/bytes");
    }
  });

  test("MMS rejects imageUrl alias with INVALID_REQUEST", async () => {
    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      debug: false,
    });

    const result = await provider.send({
      type: "MMS",
      to: "01012345678",
      from: "01000000000",
      text: "테스트",
      imageUrl: "https://example.com/image.jpg",
    });

    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      expect(result.error.message).toContain("caller must provide blob/bytes");
    }
  });

  test("MMS scheduledAt returns PENDING and includes date field", async () => {
    let calledBody = null as BodyInit | null;

    fetchStub.fetch = async (_input: RequestInfo | URL, init?: RequestInit) => {
      calledBody = init?.body ?? null;
      return new Response(
        JSON.stringify({
          resultCode: 0,
          message: "전송 성공",
          requestNo: "REQ_2",
          msgType: "MMS",
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      debug: false,
    });

    const scheduledAt = new Date("2030-01-01T00:00:00Z");

    const result = await provider.send({
      type: "MMS",
      to: "01012345678",
      from: "01000000000",
      text: "테스트",
      media: {
        image: { bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]) },
      },
      options: { scheduledAt },
    });

    expect(calledBody instanceof FormData).toBe(true);
    if (calledBody instanceof FormData) {
      // IWINV reads the reservation as Korea Standard Time (UTC+9).
      expect(calledBody.get("date")).toBe("2030-01-01 09:00:00");
    }
    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value.status).toBe("PENDING");
    }
  });

  test("getDeliveryStatus(ALIMTALK) queries history and maps delivered status", async () => {
    let calledUrl = "";
    let calledAuth = "";
    let calledBody: Record<string, unknown> = {};

    const fixedNow = new Date(2030, 0, 2, 3, 4, 5).getTime();
    Date.now = () => fixedNow;

    fetchStub.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      calledAuth = new Headers(init?.headers).get("AUTH") || "";
      calledBody = JSON.parse((init?.body as string) || "{}") as Record<
        string,
        unknown
      >;

      return new Response(
        JSON.stringify({
          code: 200,
          message: "데이터가 조회되었습니다.",
          totalCount: 1,
          list: [
            {
              seqNo: 17,
              phone: "01012345678",
              callback: "01000000000",
              templateCode: "TPL_1",
              sendMessage: "hi",
              reserve: "N",
              requestDate: "2030-01-01 00:00:00",
              sendDate: "2030-01-01 00:00:10",
              receiveDate: "2030-01-01 00:00:20",
              statusCode: "OK",
              statusCodeName: "성공",
              resendStatus: null,
              resendStatusName: null,
              buttons: {
                link1: null,
                link2: null,
                link3: null,
                link4: null,
                link5: null,
              },
            },
          ],
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const requestedAt = new Date(2030, 0, 1, 0, 0, 0);
    const result = await provider.getDeliveryStatus({
      providerMessageId: "17",
      type: "ALIMTALK",
      to: "010-1234-5678",
      requestedAt,
    });

    expect(calledUrl).toBe("https://alimtalk.bizservice.iwinv.kr/api/history/");
    expect(calledAuth).toBe(toBase64Utf8("api-key"));
    expect(calledBody.seqNo).toBe(17);
    expect(calledBody.phone).toBe("01012345678");
    expect(calledBody.pageNum).toBe(1);
    expect(calledBody.pageSize).toBe(15);
    expect(typeof calledBody.startDate).toBe("string");
    expect(typeof calledBody.endDate).toBe("string");

    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value?.status).toBe("DELIVERED");
      // receiveDate is Korea Standard Time.
      expect(result.value?.deliveredAt?.toISOString()).toBe(
        "2029-12-31T15:00:20.000Z",
      );
    }
  });

  test("getDeliveryStatus(ALIMTALK) settles a failed AlimTalk by its SMS resend", async () => {
    // 2030-01-01 00:00:10 KST is the AlimTalk send; now is 30 seconds later.
    const sentAtMs = Date.parse("2030-01-01T00:00:10+09:00");
    Date.now = () => sentAtMs + 30_000;
    let resend: { code: string | null; name: string | null } = {
      code: null,
      name: null,
    };
    fetchStub.fetch = async () =>
      new Response(
        JSON.stringify({
          code: 200,
          totalCount: 1,
          list: [
            {
              seqNo: 17,
              phone: "01012345678",
              requestDate: "2030-01-01 00:00:00",
              sendDate: "2030-01-01 00:00:10",
              receiveDate: "2030-01-01 00:00:25",
              statusCode: "3019",
              statusCodeName: null,
              resendStatus: resend.code,
              resendStatusName: resend.name,
            },
          ],
        }),
        { status: 200 },
      );

    const provider = new IWINVProvider({ apiKey: "api-key", debug: false });
    const query = {
      providerMessageId: "17",
      type: "ALIMTALK" as const,
      to: "010-1234-5678",
      requestedAt: new Date(sentAtMs - 10_000),
    };

    resend = { code: "OK", name: "성공" };
    const delivered = await provider.getDeliveryStatus(query);
    expect(delivered.isSuccess && delivered.value).toMatchObject({
      status: "DELIVERED",
      statusCode: "3019",
      fallback: {
        status: "DELIVERED",
        statusCode: "OK",
        statusMessage: "성공",
      },
      deliveredAt: new Date("2029-12-31T15:00:25.000Z"),
    });

    resend = { code: "SMS_20", name: "기타 에러" };
    const failed = await provider.getDeliveryStatus(query);
    expect(failed.isSuccess && failed.value).toMatchObject({
      status: "FAILED",
      statusCode: "3019",
      fallback: { status: "FAILED", statusCode: "SMS_20" },
    });

    // No resend result yet: failed at once by default, pending within an opted-in grace.
    resend = { code: null, name: null };
    const immediate = await provider.getDeliveryStatus(query);
    expect(immediate.isSuccess && immediate.value?.status).toBe("FAILED");
    expect(immediate.isSuccess && immediate.value?.fallback).toBeUndefined();
    const graced = await provider.getDeliveryStatus({
      ...query,
      fallbackGraceMs: 10 * 60_000,
    });
    expect(graced.isSuccess && graced.value?.status).toBe("PENDING");
    expect(graced.isSuccess && graced.value?.failedAt).toBeUndefined();
  });

  test("getDeliveryStatus(SMS) queries v2 history and maps delivered status", async () => {
    let calledUrl = "";
    let calledSecret = "";
    let calledBody: Record<string, unknown> = {};

    const fixedNow = new Date(2030, 0, 2, 3, 4, 5).getTime();
    Date.now = () => fixedNow;

    fetchStub.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      calledSecret = new Headers(init?.headers).get("secret") || "";
      calledBody = JSON.parse((init?.body as string) || "{}") as Record<
        string,
        unknown
      >;

      return new Response(
        JSON.stringify({
          resultCode: 0,
          message: "데이터가 조회되었습니다.",
          totalCount: 1,
          list: [
            {
              requestNo: "REQ_1",
              companyid: "cid",
              msgType: "SMS",
              phone: "01012345678",
              callback: "01000000000",
              sendStatusCode: "06",
              sendStatusMsg: "전송 성공",
              sendDate: "2030-01-01 00:00:10",
            },
          ],
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      smsCompanyId: "cid",
      debug: false,
    });

    const requestedAt = new Date(2030, 0, 1, 0, 0, 0);
    const result = await provider.getDeliveryStatus({
      providerMessageId: "REQ_1",
      type: "SMS",
      to: "010-1234-5678",
      requestedAt,
    });

    expect(calledUrl).toBe("https://sms.bizservice.iwinv.kr/api/history/");
    expect(calledSecret).toBe(toBase64Utf8("sms-api-key&sms-auth-key"));
    expect(calledBody.companyid).toBe("cid");
    expect(calledBody.requestNo).toBe("REQ_1");
    expect(calledBody.phone).toBe("01012345678");
    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value?.status).toBe("DELIVERED");
    }
  });

  test("getDeliveryStatus(SMS) keeps pending-like statuses as PENDING", async () => {
    fetchStub.fetch = async () =>
      new Response(
        JSON.stringify({
          resultCode: 0,
          message: "OK",
          list: [
            {
              requestNo: "REQ_2",
              sendStatusCode: "01",
              sendStatusMsg: "처리중",
            },
          ],
        }),
        { status: 200 },
      );

    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      smsCompanyId: "company",
      debug: false,
    });

    const result = await provider.getDeliveryStatus({
      providerMessageId: "REQ_2",
      type: "SMS",
      to: "01012345678",
      requestedAt: new Date(),
    });

    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value?.status).toBe("PENDING");
    }
  });
  test("getDeliveryStatus(SMS) fails when smsCompanyId is missing", async () => {
    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      debug: false,
    });

    const result = await provider.getDeliveryStatus({
      providerMessageId: "REQ_1",
      type: "SMS",
      to: "01012345678",
      requestedAt: new Date(),
    });

    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
    }
  });

  test("getBalance defaults to ALIMTALK and uses AUTH header", async () => {
    let calledUrl = "";
    let calledAuth = "";
    let calledBody: Record<string, unknown> = {};

    fetchStub.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      calledAuth = new Headers(init?.headers).get("AUTH") || "";
      calledBody = JSON.parse((init?.body as string) || "{}") as Record<
        string,
        unknown
      >;

      return new Response(
        JSON.stringify({
          code: 200,
          message: "OK",
          charge: 12000,
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const result = await provider.getBalance();

    expect(calledUrl).toBe("https://alimtalk.bizservice.iwinv.kr/api/charge/");
    expect(calledAuth).toBe(toBase64Utf8("api-key"));
    expect(calledBody).toEqual({});
    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value.channel).toBe("ALIMTALK");
      expect(result.value.amount).toBe(12000);
      expect(result.value.currency).toBe("KRW");
    }
  });

  test("getBalance(SMS) uses sms charge endpoint and secret header", async () => {
    let calledUrl = "";
    let calledSecret = "";
    let calledBody: Record<string, unknown> = {};

    fetchStub.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      calledSecret = new Headers(init?.headers).get("secret") || "";
      calledBody = JSON.parse((init?.body as string) || "{}") as Record<
        string,
        unknown
      >;

      return new Response(
        JSON.stringify({
          code: 0,
          message: "OK",
          charge: 3456,
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      smsApiKey: "sms-api-key",
      smsAuthKey: "sms-auth-key",
      debug: false,
    });

    const result = await provider.getBalance({ channel: "SMS" });

    expect(calledUrl).toBe("https://sms.bizservice.iwinv.kr/api/charge/");
    expect(calledSecret).toBe(toBase64Utf8("sms-api-key&sms-auth-key"));
    expect(calledBody).toEqual({ version: "1.0" });
    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value.channel).toBe("SMS");
      expect(result.value.amount).toBe(3456);
    }
  });

  test("getBalance(SMS) fails when smsApiKey/smsAuthKey are missing", async () => {
    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const result = await provider.getBalance({ channel: "SMS" });

    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      expect(result.error.message).toContain(
        "smsApiKey and smsAuthKey are required",
      );
    }
  });

  test("Template list uses AUTH header and maps status", async () => {
    let calledUrl = "";
    let calledAuth = "";
    let calledBody: Record<string, unknown> = {};

    fetchStub.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      calledAuth = new Headers(init?.headers).get("AUTH") || "";
      calledBody = JSON.parse((init?.body as string) || "{}") as Record<
        string,
        unknown
      >;

      return new Response(
        JSON.stringify({
          code: 200,
          message: "ok",
          totalCount: 1,
          list: [
            {
              templateCode: "10036",
              templateName: "알림",
              templateContent: "#{이름} 고객님 감사합니다.",
              status: "Y",
              createDate: "2021-06-21 10:01:31",
              buttons: [],
            },
          ],
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const result = await provider.listTemplates({ status: "APPROVED" });

    expect(calledUrl).toBe(
      "https://alimtalk.bizservice.iwinv.kr/api/template/",
    );
    expect(calledAuth).toBe(toBase64Utf8("api-key"));
    expect(calledBody.templateStatus).toBe("Y");

    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value[0]?.code).toBe("10036");
      expect(result.value[0]?.status).toBe("APPROVED");
    }
  });

  test("Template create uses add endpoint and returns templateId", async () => {
    let calledUrl = "";
    let calledAuth = "";
    let calledBody: Record<string, unknown> = {};

    fetchStub.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      calledUrl = typeof input === "string" ? input : input.toString();
      calledAuth = new Headers(init?.headers).get("AUTH") || "";
      calledBody = JSON.parse((init?.body as string) || "{}") as Record<
        string,
        unknown
      >;

      return new Response(
        JSON.stringify({
          code: 200,
          templateCode: "10031",
          message: "created",
        }),
        { status: 200 },
      );
    };

    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const result = await provider.createTemplate({
      name: "템플릿명",
      content: "템플릿 내용",
    });

    expect(calledUrl).toBe(
      "https://alimtalk.bizservice.iwinv.kr/api/template/add/",
    );
    expect(calledAuth).toBe(toBase64Utf8("api-key"));
    expect(calledBody.templateName).toBe("템플릿명");
    expect(calledBody.templateContent).toBe("템플릿 내용");

    expect(result.isSuccess).toBe(true);
    if (result.isSuccess) {
      expect(result.value.code).toBe("10031");
      expect(result.value.status).toBe("INSPECTION");
    }
  });

  test("Template create validates buttons before provider request", async () => {
    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const result = await provider.createTemplate({
      name: "템플릿명",
      content: "템플릿 내용",
      buttons: [
        {
          type: "WL",
          name: "",
          linkMobile: "https://example.com",
        },
      ],
    });

    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      expect(result.error.message).toBe("buttons[0].name is required");
    }
  });

  test("Template get fails with TEMPLATE_NOT_FOUND when list is empty", async () => {
    fetchStub.fetch = async () =>
      new Response(
        JSON.stringify({ code: 200, message: "ok", totalCount: 0, list: [] }),
        { status: 200 },
      );

    const provider = new IWINVProvider({
      apiKey: "api-key",
      debug: false,
    });

    const result = await provider.getTemplate("99999");
    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error.code).toBe(KMsgErrorCode.TEMPLATE_NOT_FOUND);
    }
  });
});
