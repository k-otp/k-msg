import type { ProviderOnboardingSpec } from "@k-msg/core";

/**
 * SOLAPI's onboarding spec. Kept in its own module so the SOLAPI entry point
 * reads it without bundling every provider's spec.
 */
export const solapiOnboardingSpec: ProviderOnboardingSpec = {
  providerId: "solapi",
  providerName: "SOLAPI Messaging Provider",
  channelOnboarding: "none",
  templateLifecycleApi: "unavailable",
  plusIdPolicy: "optional",
  plusIdInference: "unsupported",
  liveTestSupport: "partial",
  checks: [
    {
      id: "solapi_config_required",
      title: "SOLAPI config has required keys",
      kind: "config",
      severity: "blocker",
      scopes: ["doctor", "preflight"],
      configKeys: ["apiKey", "apiSecret"],
    },
  ],
  notes: [
    "SOLAPI ALIMTALK identifies the Kakao channel by pfId (kakao.profileId or config.kakaoPfId) and does not use a plusId.",
  ],
};
