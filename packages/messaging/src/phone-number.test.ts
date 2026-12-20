import { describe, expect, mock, test } from "bun:test";
import {
  KMsgError,
  KMsgErrorCode,
  ok,
  type Provider,
  type ProviderFetch,
  type SendInput,
} from "@k-msg/core";
import { AligoProvider, IWINVProvider } from "@k-msg/provider";
import { SolapiProvider } from "@k-msg/provider/solapi";
import { KMsg } from "./k-msg.js";

type Outcome =
  | { sent: { to: string; from: string } }
  | { rejected: { code: string; field: unknown; reason: unknown } }
  | { failed: string };

interface Harness {
  kmsg: KMsg;
  fetch: ProviderFetch;
  requests: () => Array<{ to: string; from: string }>;
}

const SENDER = "0212345678";

async function formFields(body: unknown): Promise<Record<string, string>> {
  if (!(body instanceof FormData)) return {};
  const fields: Record<string, string> = {};
  for (const [key, value] of body.entries()) fields[key] = String(value);
  return fields;
}

function iwinv(): Harness {
  const requests: Array<{ to: string; from: string }> = [];
  const fetch: ProviderFetch = async (_input, init) => {
    const body = JSON.parse(String(init?.body)) as {
      to: string[];
      from: string;
    };
    requests.push({ to: body.to[0] ?? "", from: body.from });
    return new Response(
      JSON.stringify({ resultCode: 0, message: "ok", requestNo: "REQ_1" }),
      { status: 200 },
    );
  };
  const provider = new IWINVProvider({
    smsApiKey: "sms-api-key",
    smsAuthKey: "sms-auth-key",
    smsSenderNumber: SENDER,
  });
  return {
    kmsg: new KMsg({ providers: [provider] }),
    fetch,
    requests: () => requests,
  };
}

function aligo(): Harness {
  const requests: Array<{ to: string; from: string }> = [];
  const fetch: ProviderFetch = async (_input, init) => {
    const fields = await formFields(init?.body);
    requests.push({ to: fields.receiver ?? "", from: fields.sender ?? "" });
    return new Response(
      JSON.stringify({ result_code: 1, message: "", msg_id: 1 }),
      { status: 200 },
    );
  };
  const provider = new AligoProvider({
    apiKey: "api-key",
    userId: "user",
    sender: SENDER,
  });
  return {
    kmsg: new KMsg({ providers: [provider] }),
    fetch,
    requests: () => requests,
  };
}

function solapi(): Harness {
  const requests: Array<{ to: string; from: string }> = [];
  const unused = async () => {
    throw new Error("not used by this test");
  };
  const client = {
    uploadFile: unused,
    getBalance: unused,
    getMessages: unused,
    sendOne: async (message: { to: string; from?: string }) => {
      requests.push({ to: message.to, from: message.from ?? "" });
      return { messageId: "msg_1" };
    },
  } as unknown as ConstructorParameters<typeof SolapiProvider>[1];
  const provider = new SolapiProvider(
    { apiKey: "key", apiSecret: "secret", defaultFrom: SENDER },
    client,
  );
  // SOLAPI's SDK does not take a fetch; this one only keeps the harness
  // uniform.
  const fetch: ProviderFetch = async () => {
    throw new Error("SOLAPI does not use fetch");
  };
  return {
    kmsg: new KMsg({ providers: [provider] }),
    fetch,
    requests: () => requests,
  };
}

const PROVIDERS = { iwinv, solapi, aligo } as const;

async function sendThrough(
  harness: Harness,
  input: SendInput,
): Promise<Outcome> {
  const result = await harness.kmsg.send(input, { fetch: harness.fetch });
  const requests = harness.requests();
  if (result.isSuccess) {
    const [request] = requests;
    return request ? { sent: request } : { failed: "no request" };
  }
  if (requests.length > 0) {
    return { failed: `rejected after a request: ${result.error.message}` };
  }
  return {
    rejected: {
      code: result.error.code,
      field: result.error.details?.field,
      reason: result.error.details?.reason,
    },
  };
}

function sent(to: string, from = SENDER): Outcome {
  return { sent: { to, from } };
}

function rejected(field: "to" | "from", reason: string): Outcome {
  return {
    rejected: { code: KMsgErrorCode.INVALID_REQUEST, field, reason },
  };
}

const CASES: Array<
  [label: string, input: { to: string; from?: string }, expected: Outcome]
> = [
  ["01012345678", { to: "01012345678" }, sent("01012345678")],
  ["010-1234-5678", { to: "010-1234-5678" }, sent("01012345678")],
  ["+82 10-1234-5678", { to: "+82 10-1234-5678" }, sent("01012345678")],
  ["82-10-1234-5678", { to: "82-10-1234-5678" }, sent("01012345678")],
  ["+82 010 1234 5678", { to: "+82 010 1234 5678" }, sent("01012345678")],
  [
    "full-width digits",
    { to: "０１０－１２３４－５６７８" },
    sent("01012345678"),
  ],
  ["02-123-4567", { to: "02-123-4567" }, sent("021234567")],
  [
    "1588-1234 as sender",
    { to: "010-1234-5678", from: "1588-1234" },
    sent("01012345678", "15881234"),
  ],
  [
    "02-123-4567 as sender",
    { to: "01012345678", from: "02-123-4567" },
    sent("01012345678", "021234567"),
  ],
  [
    "1588-1234 as recipient",
    { to: "1588-1234" },
    rejected("to", "SENDER_ONLY_NUMBER"),
  ],
  ["empty", { to: "" }, rejected("to", "EMPTY")],
  ["abc", { to: "abc" }, rejected("to", "INVALID_CHARACTERS")],
  [
    "+1 415 555 0100",
    { to: "+1 415 555 0100" },
    rejected("to", "UNSUPPORTED_COUNTRY"),
  ],
  [
    "abc as sender",
    { to: "01012345678", from: "abc" },
    rejected("from", "INVALID_CHARACTERS"),
  ],
];

describe("KMsg sends the same normalized number through every provider", () => {
  for (const [label, input, expected] of CASES) {
    test(label, async () => {
      const outcomes: Record<string, Outcome> = {};
      for (const [name, create] of Object.entries(PROVIDERS)) {
        outcomes[name] = await sendThrough(create(), {
          ...input,
          text: "hello",
        });
      }
      expect(outcomes).toEqual({
        iwinv: expected,
        solapi: expected,
        aligo: expected,
      });
    });
  }

  test("the typed path normalizes like the typeless one", async () => {
    for (const create of Object.values(PROVIDERS)) {
      expect(
        await sendThrough(create(), {
          type: "SMS",
          to: "+82 10-1234-5678",
          from: "1588-1234",
          text: "hello",
        }),
      ).toEqual(sent("01012345678", "15881234"));
    }
  });
});

describe("KMsg phone number validation", () => {
  function recordingProvider() {
    const send = mock(async (options: { messageId?: string; to: string }) =>
      ok({
        messageId: options.messageId ?? "id",
        providerId: "recording",
        status: "SENT" as const,
        type: "SMS" as const,
        to: options.to,
      }),
    );
    const provider: Provider = {
      id: "recording",
      name: "Recording",
      supportedTypes: ["SMS", "LMS", "ALIMTALK", "FAX"],
      healthCheck: async () => ({ healthy: true, issues: [] }),
      send: send as unknown as Provider["send"],
    };
    return { provider, send };
  }

  test("reports an invalid number like a send no provider takes: onBeforeSend, onError, onFinal", async () => {
    const { provider, send } = recordingProvider();
    const calls: string[] = [];
    const kmsg = new KMsg({
      providers: [provider],
      hooks: {
        onBeforeSend: () => {
          calls.push("onBeforeSend");
        },
        onError: (_context, error) => {
          calls.push(`onError:${error.code}`);
        },
        onFinal: (_context, outcome) => {
          calls.push(`onFinal:${outcome.outcome}`);
        },
        onSuccess: () => {
          calls.push("onSuccess");
        },
      },
    });

    const result = await kmsg.send({ to: "010-1234", text: "hello" });

    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error).toBeInstanceOf(KMsgError);
      expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      expect(result.error.details).toMatchObject({
        field: "to",
        reason: "INVALID_FORMAT",
      });
      expect(result.error.message).not.toContain("1234");
    }
    expect(send).not.toHaveBeenCalled();
    expect(calls).toEqual([
      "onBeforeSend",
      "onError:INVALID_REQUEST",
      "onFinal:failure",
    ]);
  });

  test("fails only the invalid item of a batch", async () => {
    const { provider, send } = recordingProvider();
    const kmsg = new KMsg({ providers: [provider] });

    const batch = await kmsg.send([
      { to: "010-1111-2222", text: "one" },
      { to: "abc", text: "two" },
      { type: "SMS", to: "+82 10 3333 4444", text: "three" },
    ]);

    expect(batch.total).toBe(3);
    expect(batch.results.map((result) => result.isSuccess)).toEqual([
      true,
      false,
      true,
    ]);
    const failed = batch.results[1];
    if (failed?.isFailure) {
      expect(failed.error.details).toMatchObject({
        field: "to",
        reason: "INVALID_CHARACTERS",
      });
    }
    expect(send.mock.calls.map(([options]) => options.to).sort()).toEqual([
      "01011112222",
      "01033334444",
    ]);
  });

  test("validates every message type's recipient, with fax numbers on the sender rules", async () => {
    const { provider, send } = recordingProvider();
    const kmsg = new KMsg({ providers: [provider] });

    const alimtalk = await kmsg.send({
      type: "ALIMTALK",
      to: "1588-1234",
      templateId: "TPL",
      variables: {},
    });
    const fax = await kmsg.send({
      type: "FAX",
      to: "0505-123-4567",
      from: "02-123-4567",
      fax: { fileUrls: ["https://example.com/a.pdf"] },
    });

    expect(alimtalk.isFailure).toBe(true);
    if (alimtalk.isFailure) {
      expect(alimtalk.error.details?.reason).toBe("SENDER_ONLY_NUMBER");
    }
    expect(fax.isSuccess).toBe(true);
    expect(send.mock.calls.map(([options]) => options.to)).toEqual([
      "05051234567",
    ]);
  });

  test("drops a blank from so the provider's own sender applies", async () => {
    const { provider, send } = recordingProvider();
    const kmsg = new KMsg({ providers: [provider] });

    await kmsg.send({ to: "01012345678", from: "  ", text: "hello" });

    expect(send.mock.calls[0]?.[0]).not.toHaveProperty("from");
  });

  test("keeps SOLAPI's international path: options.country with a national number", async () => {
    const harness = solapi();
    const result = await harness.kmsg.send({
      type: "SMS",
      to: "+1 415-555-0100",
      text: "hello",
      options: { country: "1" },
    });

    expect(result.isSuccess).toBe(true);
    expect(harness.requests()).toEqual([{ to: "4155550100", from: SENDER }]);
  });

  test("IWINV and Aligo refuse an international send before any request", async () => {
    for (const create of [iwinv, aligo]) {
      const harness = create();
      expect(
        await sendThrough(harness, {
          type: "SMS",
          to: "415-555-0100",
          text: "hello",
          options: { country: "1" },
        }),
      ).toEqual(rejected("to", "UNSUPPORTED_COUNTRY"));
    }
  });
});
