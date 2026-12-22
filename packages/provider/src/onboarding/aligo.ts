import type { ProviderOnboardingSpec } from "@k-msg/core";

/**
 * Aligo's onboarding spec. Kept in its own module so the Aligo entry points
 * read it without bundling every provider's spec.
 */
export const aligoOnboardingSpec: ProviderOnboardingSpec = {
  providerId: "aligo",
  providerName: "Aligo Smart SMS",
  channelOnboarding: "api",
  templateLifecycleApi: "available",
  plusIdPolicy: "required_if_no_inference",
  plusIdInference: "supported",
  liveTestSupport: "supported",
  checks: [
    {
      id: "aligo_config_required",
      title: "Aligo config has required keys",
      kind: "config",
      severity: "blocker",
      scopes: ["doctor", "preflight"],
      configKeys: ["apiKey", "userId"],
    },
    {
      id: "channel_api_capability_available",
      title: "Kakao channel APIs are available",
      kind: "capability",
      severity: "warning",
      scopes: ["doctor", "preflight"],
      capabilityMethods: [
        "listKakaoChannels",
        "requestKakaoChannelAuth",
        "addKakaoChannel",
      ],
    },
    {
      id: "channel_list_probe",
      title: "Kakao channel list API probe",
      kind: "api_probe",
      severity: "warning",
      scopes: ["doctor", "preflight"],
      probeOperation: "list_kakao_channels",
    },
    {
      id: "template_list_probe",
      title: "Template list API probe",
      kind: "api_probe",
      severity: "warning",
      scopes: ["doctor", "preflight"],
      probeOperation: "list_templates",
    },
  ],
  notes: [
    "AlimTalk message_1 is the template body with variables filled in by name; the body comes from providerOptions.templateContent or the template list API.",
    'Delivery status lookup is not implemented (no getDeliveryStatus()): Aligo documents its result lookups but not their result codes. DeliveryTrackingService keeps tracked Aligo messages at SENT (PENDING when scheduled) until polling.maxTrackingDurationMs (24 h by default) marks them UNKNOWN; polling.unsupportedProviderStrategy "unknown" settles them at the first poll.',
  ],
};
