import { describe, expect, test } from "bun:test";
import { KMsgErrorCode, type ProviderFetch } from "@k-msg/core";
import { AligoProvider } from "../aligo/provider.js";
import { IWINVProvider } from "../iwinv/provider.js";
import { SolapiProvider } from "../solapi/provider.js";
import type { SolapiSdkClient } from "../solapi/solapi.internal.types.js";
import { resolveRecipient, resolveSender } from "./phone.js";

describe("resolveRecipient / resolveSender", () => {
  test("return the normalized number", () => {
    const recipient = resolveRecipient(
      { type: "SMS", to: "+82 10-1234-5678", text: "hi" },
      "p",
    );
    const sender = resolveSender("1588-1234", "p");
    expect(recipient.isSuccess && recipient.value).toBe("01012345678");
    expect(sender.isSuccess && sender.value).toBe("15881234");
  });

  test("fail with field and reason, never the number", () => {
    const result = resolveRecipient(
      { type: "SMS", to: "1588-1234", text: "hi" },
      "p",
    );
    expect(result.isFailure).toBe(true);
    if (result.isFailure) {
      expect(result.error.code).toBe(KMsgErrorCode.INVALID_REQUEST);
      expect(result.error.details).toEqual({
        providerId: "p",
        field: "to",
        reason: "SENDER_ONLY_NUMBER",
      });
      expect(result.error.message).not.toContain("1588");
    }
  });

  test("domesticOnly refuses a number options.country makes international", () => {
    const options = {
      type: "SMS" as const,
      to: "415-555-0100",
      text: "hi",
      options: { country: "1" },
    };
    const domestic = resolveRecipient(options, "p", { domesticOnly: true });
    const anywhere = resolveRecipient(options, "p");
    expect(domestic.isFailure && domestic.error.details?.reason).toBe(
      "UNSUPPORTED_COUNTRY",
    );
    expect(anywhere.isSuccess && anywhere.value).toBe("4155550100");
  });
});

// Providers called without KMsg apply the same rules themselves.
describe("providers called directly", () => {
  const recordingFetch = (response: unknown) => {
    const bodies: unknown[] = [];
    const fetch: ProviderFetch = async (_input, init) => {
      bodies.push(init?.body);
      return new Response(JSON.stringify(response), { status: 200 });
    };
    return { fetch, bodies };
  };

  test("IWINV normalizes to and from, and refuses an invalid one before the request", async () => {
    const provider = new IWINVProvider({
      smsApiKey: "k",
      smsAuthKey: "a",
    });
    const { fetch, bodies } = recordingFetch({
      resultCode: 0,
      message: "ok",
      requestNo: "R",
    });

    const sent = await provider.send(
      {
        type: "SMS",
        to: "+82 10-1234-5678",
        from: "1588-1234",
        text: "hi",
      },
      { fetch },
    );
    const refused = await provider.send(
      { type: "SMS", to: "abc", from: "1588-1234", text: "hi" },
      { fetch },
    );

    expect(sent.isSuccess).toBe(true);
    expect(JSON.parse(String(bodies[0]))).toMatchObject({
      to: ["01012345678"],
      from: "15881234",
    });
    expect(refused.isFailure && refused.error.details?.reason).toBe(
      "INVALID_CHARACTERS",
    );
    expect(bodies).toHaveLength(1);
  });

  test("Aligo sends the normalized receiver, not the raw input", async () => {
    const provider = new AligoProvider({
      apiKey: "k",
      userId: "u",
      sender: "02-123-4567",
    });
    const { fetch, bodies } = recordingFetch({
      result_code: 1,
      message: "",
      msg_id: 1,
    });

    const result = await provider.send(
      { type: "SMS", to: "82-10-1234-5678", text: "hi" },
      { fetch },
    );

    expect(result.isSuccess).toBe(true);
    const form = bodies[0] as FormData;
    expect(form.get("receiver")).toBe("01012345678");
    expect(form.get("sender")).toBe("021234567");
  });

  test("SOLAPI normalizes to and refuses an invalid sender before the SDK call", async () => {
    const messages: Array<Record<string, unknown>> = [];
    const unused = async () => {
      throw new Error("unused");
    };
    const client = {
      uploadFile: unused,
      getBalance: unused,
      getMessages: unused,
      sendOne: async (message: Record<string, unknown>) => {
        messages.push(message);
        return { messageId: "m" };
      },
    } as unknown as SolapiSdkClient;
    const provider = new SolapiProvider(
      { apiKey: "k", apiSecret: "s", defaultFrom: "02-123-4567" },
      client,
    );

    const sent = await provider.send({
      type: "SMS",
      to: "０１０ １２３４ ５６７８",
      text: "hi",
    });
    const refused = await provider.send({
      type: "SMS",
      to: "01012345678",
      from: "070-12",
      text: "hi",
    });

    expect(sent.isSuccess).toBe(true);
    expect(messages[0]).toMatchObject({ to: "01012345678", from: "021234567" });
    expect(refused.isFailure && refused.error.details).toMatchObject({
      field: "from",
      reason: "INVALID_FORMAT",
    });
    expect(messages).toHaveLength(1);
  });
});
