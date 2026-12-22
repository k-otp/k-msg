import type { ProviderOnboardingSpec } from "@k-msg/core";

/**
 * NHN Cloud Notification onboarding spec. Kept in its own module so subpath
 * entry points load it without pulling in every provider's spec.
 */
export const nhnOnboardingSpec: ProviderOnboardingSpec = {
  providerId: "nhn",
  providerName: "NHN Cloud Notification",
  channelOnboarding: "manual",
  templateLifecycleApi: "unavailable",
  plusIdPolicy: "optional",
  plusIdInference: "unsupported",
  liveTestSupport: "supported",
  checks: [
    {
      id: "nhn_sms_sender_registered",
      title: "SMS sender number is registered in NHN Cloud console",
      description:
        "Register and approve your sending phone number under Notification > SMS in the NHN Cloud console before sending SMS, LMS, or MMS.",
      kind: "manual",
      severity: "blocker",
      scopes: ["doctor"],
      messageTypes: ["SMS", "LMS", "MMS"],
    },
    {
      id: "nhn_channel_registered_in_console",
      title:
        "KakaoTalk channel and senderKey are registered in NHN Cloud console",
      description:
        "Register your KakaoTalk channel under Notification > KakaoTalk Bizmessage in the NHN Cloud console and obtain its 40-character senderKey.",
      kind: "manual",
      severity: "blocker",
      scopes: ["doctor", "preflight"],
      messageTypes: ["ALIMTALK"],
    },
    {
      id: "nhn_alimtalk_config_required",
      title: "NHN Cloud AlimTalk credentials are configured",
      description:
        "AlimTalk requires alimtalkAppKey and alimtalkSecretKey (plus senderKey or options.kakao.profileId).",
      kind: "config",
      severity: "blocker",
      scopes: ["preflight"],
      configKeys: ["alimtalkAppKey", "alimtalkSecretKey"],
    },
  ],
  notes: [
    "NHN Cloud separates SMS (v3.0) and KakaoTalk Bizmessage (v2.3) into independent services with their own AppKey and Secret Key pairs.",
    "Configure smsAppKey/smsSecretKey for SMS/LMS/MMS, alimtalkAppKey/alimtalkSecretKey for ALIMTALK, or both together.",
    "AlimTalk variables are passed directly via templateParameter without fetching template bodies.",
    "AlimTalk supports native SMS/LMS fallback through resendParameter and optional duplicate protection via X-NC-API-IDEMPOTENCY-KEY when idempotencyKey is set.",
    "FriendTalk was sunset on 2025-12-31 and is intentionally omitted.",
  ],
};
