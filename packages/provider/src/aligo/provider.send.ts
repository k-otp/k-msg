import {
  type KakaoChannel,
  type KakaoChannelCategories,
  type KakaoChannelProvider,
  type KMsgError,
  type MessageType,
  type Provider,
  type ProviderHealthStatus,
  type ProviderRequestContext,
  type ProviderTransportCapabilities,
  type Result,
  readRuntimeEnv,
  type SendOptions,
  type SendResult,
  type TemplateContext,
} from "@k-msg/core";
import { getProviderOnboardingSpec } from "../onboarding/specs.js";
import { TemplateContentCache } from "../shared/template-content-cache.js";
import type { AligoRuntimeContext } from "./aligo.internal.types.js";
import {
  addKakaoChannel,
  listKakaoChannelCategories,
  listKakaoChannels,
  requestKakaoChannelAuth,
} from "./aligo.kakao.js";
import { sendWithAligo } from "./aligo.send.js";
import { aligoTemplateContentKey } from "./aligo.template-content.js";
import type { AligoConfig } from "./types/aligo.js";

export function resolveDefaultAligoConfig(): AligoConfig {
  return {
    apiKey: readRuntimeEnv("ALIGO_API_KEY") || "",
    userId: readRuntimeEnv("ALIGO_USER_ID") || "",
    senderKey: readRuntimeEnv("ALIGO_SENDER_KEY") || "",
    sender: readRuntimeEnv("ALIGO_SENDER") || "",
    friendtalkEndpoint: readRuntimeEnv("ALIGO_FRIENDTALK_ENDPOINT"),
    testMode: readRuntimeEnv("NODE_ENV") !== "production",
    debug: readRuntimeEnv("NODE_ENV") === "development",
  };
}

export class AligoSendProvider implements Provider, KakaoChannelProvider {
  readonly id = "aligo";
  readonly name = "Aligo Smart SMS";
  readonly supportedTypes: readonly MessageType[] = [
    "ALIMTALK",
    "FRIENDTALK",
    "SMS",
    "LMS",
    "MMS",
  ];
  readonly transportCapabilities = {
    abortSignal: "supported",
    injectableFetch: "supported",
  } as const satisfies ProviderTransportCapabilities;

  protected readonly config: AligoConfig;
  protected readonly smsHost: string;
  protected readonly alimtalkHost: string;
  /** Template bodies used to render AlimTalk messages. */
  protected readonly templateContents = new TemplateContentCache();

  getOnboardingSpec() {
    const spec = getProviderOnboardingSpec(this.id);
    if (!spec) {
      throw new Error(`Onboarding spec missing for provider: ${this.id}`);
    }
    return spec;
  }

  constructor(config: AligoConfig) {
    if (!config || typeof config !== "object") {
      throw new Error("AligoProvider requires a config object");
    }
    if (!config.apiKey || config.apiKey.length === 0) {
      throw new Error("AligoProvider requires `apiKey`");
    }
    if (!config.userId || config.userId.length === 0) {
      throw new Error("AligoProvider requires `userId`");
    }

    this.config = config;
    this.smsHost = config.smsBaseUrl || "https://apis.aligo.in";
    this.alimtalkHost = config.alimtalkBaseUrl || "https://kakaoapi.aligo.in";
  }

  protected getRuntimeContext(
    requestContext?: ProviderRequestContext,
  ): AligoRuntimeContext {
    return {
      providerId: this.id,
      config: this.config,
      smsHost: this.smsHost,
      alimtalkHost: this.alimtalkHost,
      requestContext,
      templateContents: this.templateContents,
    };
  }

  /** Drops a kept template body, e.g. after the template changed. */
  protected forgetTemplateContent(code: string, ctx?: TemplateContext): void {
    const senderKey =
      (typeof ctx?.kakaoChannelSenderKey === "string" &&
      ctx.kakaoChannelSenderKey.trim().length > 0
        ? ctx.kakaoChannelSenderKey.trim()
        : this.config.senderKey) || "";
    this.templateContents.delete(aligoTemplateContentKey(senderKey, code));
  }

  async healthCheck(): Promise<ProviderHealthStatus> {
    const start = Date.now();
    const issues: string[] = [];

    try {
      if (!this.config.apiKey) issues.push("Missing apiKey");
      if (!this.config.userId) issues.push("Missing userId");
      if (!this.config.sender) {
        issues.push("Missing sender (default from)");
      }

      try {
        new URL(this.smsHost);
      } catch {
        issues.push("Invalid smsBaseUrl");
      }

      try {
        new URL(this.alimtalkHost);
      } catch {
        issues.push("Invalid alimtalkBaseUrl");
      }

      return {
        healthy: issues.length === 0,
        issues,
        latencyMs: Date.now() - start,
        data: {
          provider: this.id,
          smsBaseUrl: this.smsHost,
          alimtalkBaseUrl: this.alimtalkHost,
        },
      };
    } catch (error) {
      issues.push(error instanceof Error ? error.message : String(error));
      return { healthy: false, issues, latencyMs: Date.now() - start };
    }
  }

  async send(
    options: SendOptions,
    context?: ProviderRequestContext,
  ): Promise<Result<SendResult, KMsgError>> {
    const messageId = options.messageId || crypto.randomUUID();
    const normalized = { ...options, messageId } as SendOptions;
    return sendWithAligo(this.getRuntimeContext(context), normalized);
  }

  async listKakaoChannels(params?: {
    plusId?: string;
    senderKey?: string;
  }): Promise<Result<KakaoChannel[], KMsgError>> {
    return listKakaoChannels(this.getRuntimeContext(), params);
  }

  async listKakaoChannelCategories(): Promise<
    Result<KakaoChannelCategories, KMsgError>
  > {
    return listKakaoChannelCategories(this.getRuntimeContext());
  }

  async requestKakaoChannelAuth(params: {
    plusId: string;
    phoneNumber: string;
  }): Promise<Result<void, KMsgError>> {
    return requestKakaoChannelAuth(this.getRuntimeContext(), params);
  }

  async addKakaoChannel(params: {
    plusId: string;
    authNum: string;
    phoneNumber: string;
    categoryCode: string;
  }): Promise<Result<KakaoChannel, KMsgError>> {
    return addKakaoChannel(this.getRuntimeContext(), params);
  }
}

export const createAligoSendProvider = (config: AligoConfig) =>
  new AligoSendProvider(config);

export const createDefaultAligoSendProvider = () => {
  const config = resolveDefaultAligoConfig();

  if (!config.apiKey || !config.userId) {
    throw new Error("ALIGO_API_KEY and ALIGO_USER_ID are required");
  }

  return new AligoSendProvider(config);
};

// biome-ignore lint/complexity/noStaticOnlyClass: kept as a factory for convenience
export class AligoSendProviderFactory {
  static create(config: AligoConfig): AligoSendProvider {
    return new AligoSendProvider(config);
  }

  static createDefault(): AligoSendProvider {
    return createDefaultAligoSendProvider();
  }
}
