import { describe, expect, test } from "bun:test";
import { NhnProvider } from "./provider.js";

function isEnabled(): boolean {
  return Bun.env.KMSG_LIVE_NHN_ENABLED === "true";
}

describe("NhnProvider live integration", () => {
  test("health check and optional live send smoke", async () => {
    if (!isEnabled()) {
      expect(true).toBe(true);
      return;
    }

    const provider = new NhnProvider({
      smsAppKey: Bun.env.NHN_SMS_APP_KEY,
      smsSecretKey: Bun.env.NHN_SMS_SECRET_KEY,
      alimtalkAppKey: Bun.env.NHN_ALIMTALK_APP_KEY,
      alimtalkSecretKey: Bun.env.NHN_ALIMTALK_SECRET_KEY,
      defaultFrom: Bun.env.NHN_DEFAULT_FROM,
      senderKey: Bun.env.NHN_SENDER_KEY,
      smsBaseUrl: Bun.env.NHN_SMS_BASE_URL,
      alimtalkBaseUrl: Bun.env.NHN_ALIMTALK_BASE_URL,
    });

    const health = await provider.healthCheck();
    expect(health.healthy).toBe(true);

    if (Bun.env.KMSG_LIVE_NHN_ALLOW_SEND !== "true") {
      return;
    }

    const to = Bun.env.NHN_LIVE_TEST_TO;
    if (!to) {
      throw new Error("Missing NHN_LIVE_TEST_TO for live send smoke test");
    }

    if (provider.supportedTypes.includes("SMS")) {
      const sent = await provider.send({
        type: "SMS",
        to,
        text: "NHN Cloud live smoke test",
      });
      expect(sent.isSuccess).toBe(true);
      if (sent.isSuccess && sent.value.providerMessageId) {
        const status = await provider.getDeliveryStatus({
          providerMessageId: sent.value.providerMessageId,
          type: "SMS",
          to,
          requestedAt: new Date(),
        });
        expect(status.isSuccess).toBe(true);
      }
    }
  });
});
