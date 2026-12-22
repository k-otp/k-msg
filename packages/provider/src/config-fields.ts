export type ProviderConfigFieldType =
  | "string"
  | "number"
  | "boolean"
  | "stringRecord";

export interface ProviderConfigFieldSpec {
  type: ProviderConfigFieldType;
  required?: boolean;
  description?: string;
  defaultValue?: string;
}

export type ProviderConfigFieldMap = Record<string, ProviderConfigFieldSpec>;

export const providerConfigFieldSpecs = {
  mock: {},
  aligo: {
    apiKey: {
      type: "string",
      required: true,
      description: "Aligo API key",
      defaultValue: "env:ALIGO_API_KEY",
    },
    userId: {
      type: "string",
      required: true,
      description: "Aligo user id",
      defaultValue: "env:ALIGO_USER_ID",
    },
    senderKey: {
      type: "string",
      description: "Default Kakao sender key",
      defaultValue: "env:ALIGO_SENDER_KEY",
    },
    sender: {
      type: "string",
      description: "Default SMS/LMS sender number",
      defaultValue: "env:ALIGO_SENDER",
    },
    testMode: {
      type: "boolean",
      description: "Enable Aligo test mode",
    },
    debug: {
      type: "boolean",
      description: "Enable debug logging",
    },
    smsBaseUrl: {
      type: "string",
      description: "Override SMS API base URL",
    },
    alimtalkBaseUrl: {
      type: "string",
      description: "Override AlimTalk API base URL",
    },
    friendtalkEndpoint: {
      type: "string",
      description: "Override FriendTalk endpoint path",
    },
  },
  iwinv: {
    apiKey: {
      type: "string",
      description:
        "IWINV AlimTalk API key (AUTH header); omit for SMS/LMS/MMS-only use with smsApiKey and smsAuthKey",
      defaultValue: "env:IWINV_API_KEY",
    },
    smsApiKey: {
      type: "string",
      description: "IWINV SMS API key",
      defaultValue: "env:IWINV_SMS_API_KEY",
    },
    smsAuthKey: {
      type: "string",
      description: "IWINV SMS auth key",
      defaultValue: "env:IWINV_SMS_AUTH_KEY",
    },
    smsCompanyId: {
      type: "string",
      description: "IWINV SMS company id",
      defaultValue: "env:IWINV_SMS_COMPANY_ID",
    },
    senderNumber: {
      type: "string",
      description: "Default sender number",
      defaultValue: "env:IWINV_SENDER_NUMBER",
    },
    smsSenderNumber: {
      type: "string",
      description: "SMS/LMS sender number override",
    },
    rcsApiKey: {
      type: "string",
      description:
        "IWINV RCS send API key (AUTH header); enables RCS_TPL, e.g. env:IWINV_RCS_API_KEY",
    },
    rcsBrandId: {
      type: "string",
      description: "Default IWINV RCS brand id (BR....)",
    },
    rcsSenderNumber: {
      type: "string",
      description: "RCS sender number (callback) override",
    },
    sendEndpoint: {
      type: "string",
      description: "Override IWINV send endpoint path",
    },
    xForwardedFor: {
      type: "string",
      description: "X-Forwarded-For header override",
    },
    extraHeaders: {
      type: "stringRecord",
      description: "Additional HTTP headers",
    },
    ipRetryCount: {
      type: "number",
      description: "IP-restriction retry count",
    },
    ipRetryDelayMs: {
      type: "number",
      description: "IP-restriction retry delay in ms",
    },
    ipAlertWebhookUrl: {
      type: "string",
      description: "Webhook URL for IP restriction alerts",
    },
    debug: {
      type: "boolean",
      description: "Enable debug logging",
    },
  },
  nhn: {
    smsAppKey: {
      type: "string",
      description:
        "NHN Cloud SMS API v3.0 AppKey (required with smsSecretKey for SMS/LMS/MMS)",
      defaultValue: "env:NHN_SMS_APP_KEY",
    },
    smsSecretKey: {
      type: "string",
      description: "NHN Cloud SMS API v3.0 Secret Key (X-Secret-Key header)",
      defaultValue: "env:NHN_SMS_SECRET_KEY",
    },
    alimtalkAppKey: {
      type: "string",
      description:
        "NHN Cloud KakaoTalk Bizmessage API v2.3 AppKey (required with alimtalkSecretKey for ALIMTALK)",
      defaultValue: "env:NHN_ALIMTALK_APP_KEY",
    },
    alimtalkSecretKey: {
      type: "string",
      description:
        "NHN Cloud KakaoTalk Bizmessage API v2.3 Secret Key (X-Secret-Key header)",
      defaultValue: "env:NHN_ALIMTALK_SECRET_KEY",
    },
    defaultFrom: {
      type: "string",
      description: "Default registered sender phone number",
      defaultValue: "env:NHN_DEFAULT_FROM",
    },
    senderKey: {
      type: "string",
      description: "Default KakaoTalk Bizmessage sender key",
      defaultValue: "env:NHN_SENDER_KEY",
    },
    createUser: {
      type: "string",
      description: "Default createUser identifier for MMS attachment uploads",
    },
    smsBaseUrl: {
      type: "string",
      description: "Override NHN Cloud SMS API base URL",
    },
    alimtalkBaseUrl: {
      type: "string",
      description: "Override NHN Cloud KakaoTalk Bizmessage API base URL",
    },
    debug: {
      type: "boolean",
      description: "Enable debug logging",
    },
  },
  solapi: {
    apiKey: {
      type: "string",
      required: true,
      description: "SOLAPI API key",
      defaultValue: "env:SOLAPI_API_KEY",
    },
    apiSecret: {
      type: "string",
      required: true,
      description: "SOLAPI API secret",
      defaultValue: "env:SOLAPI_API_SECRET",
    },
    defaultFrom: {
      type: "string",
      description: "Default sender number",
      defaultValue: "env:SOLAPI_DEFAULT_FROM",
    },
    kakaoPfId: {
      type: "string",
      description: "Default Kakao PF ID",
      defaultValue: "env:SOLAPI_KAKAO_PF_ID",
    },
    rcsBrandId: {
      type: "string",
      description: "Default RCS brand id",
    },
    naverTalkId: {
      type: "string",
      description: "Default Naver Talk id",
    },
    appId: {
      type: "string",
      description: "SOLAPI app id",
    },
    defaultCountry: {
      type: "string",
      description: "Default country code",
    },
    baseUrl: {
      type: "string",
      description: "Override SOLAPI API base URL",
    },
    debug: {
      type: "boolean",
      description: "Enable debug logging",
    },
  },
} as const satisfies Record<string, ProviderConfigFieldMap>;

export type ProviderTypeWithConfig = keyof typeof providerConfigFieldSpecs;

/**
 * Key sets a provider config must contain one of in full, beyond the fields
 * marked `required`: an IWINV config needs the AlimTalk `apiKey`, both SMS
 * keys, or the RCS `rcsApiKey`.
 */
export const providerConfigKeyAlternatives: Partial<
  Record<ProviderTypeWithConfig, readonly (readonly string[])[]>
> = {
  iwinv: [["apiKey"], ["smsApiKey", "smsAuthKey"], ["rcsApiKey"]],
  nhn: [
    ["smsAppKey", "smsSecretKey"],
    ["alimtalkAppKey", "alimtalkSecretKey"],
  ],
};
