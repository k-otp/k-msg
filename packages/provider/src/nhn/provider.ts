import {
  type DeliveryStatusQuery,
  type DeliveryStatusResult,
  fail,
  KMsgError,
  KMsgErrorCode,
  type MessageType,
  type Provider,
  type ProviderHealthStatus,
  type ProviderOnboardingSpec,
  type ProviderRequestContext,
  type ProviderTransportCapabilities,
  type Result,
  type SendOptions,
  type SendResult,
} from "@k-msg/core";
import { nhnOnboardingSpec } from "../onboarding/nhn.js";
import { sendNhnAlimTalk } from "./nhn.alimtalk.js";
import {
  canSendNhnAlimTalk,
  canSendNhnSms,
  resolveNhnMessageTypes,
} from "./nhn.capabilities.js";
import {
  normalizeNhnConfig,
  resolveDefaultNhnConfig,
} from "./nhn.default-config.js";
import { getNhnDeliveryStatus } from "./nhn.delivery.js";
import type {
  NhnSmsMessageType,
  NormalizedNhnConfig,
} from "./nhn.internal.types.js";
import { sendNhnSms } from "./nhn.sms.js";
import type { NhnConfig } from "./types/nhn.js";

/**
 * NHN Cloud Notification provider supporting SMS/LMS/MMS (SMS API v3.0)
 * and KakaoTalk AlimTalk (KakaoTalk Bizmessage API v2.3).
 */
export class NhnProvider implements Provider {
  readonly id = "nhn";
  readonly name = "NHN Cloud Notification";
  readonly supportedTypes: readonly MessageType[];
  readonly transportCapabilities = {
    abortSignal: "supported",
    injectableFetch: "supported",
  } as const satisfies ProviderTransportCapabilities;

  private readonly config: NormalizedNhnConfig;

  constructor(config: NhnConfig) {
    if (!config || typeof config !== "object") {
      throw new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "NHN Cloud configuration object is required",
        { providerId: "nhn" },
      );
    }

    const normalized = normalizeNhnConfig(config);
    const types = resolveNhnMessageTypes(normalized);
    if (types.length === 0) {
      throw new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "NHN Cloud requires either (smsAppKey and smsSecretKey) or (alimtalkAppKey and alimtalkSecretKey)",
        { providerId: "nhn" },
      );
    }

    this.config = normalized;
    this.supportedTypes = types;
  }

  getOnboardingSpec(): ProviderOnboardingSpec {
    return nhnOnboardingSpec;
  }

  async healthCheck(): Promise<ProviderHealthStatus> {
    const start = Date.now();
    const issues: string[] = [];

    try {
      if (canSendNhnSms(this.config)) {
        try {
          new URL(this.config.smsBaseUrl);
        } catch {
          issues.push("Invalid smsBaseUrl");
        }
      }

      if (canSendNhnAlimTalk(this.config)) {
        try {
          new URL(this.config.alimtalkBaseUrl);
        } catch {
          issues.push("Invalid alimtalkBaseUrl");
        }
      }

      return {
        healthy: issues.length === 0,
        issues,
        latencyMs: Date.now() - start,
        data: {
          provider: this.id,
          supportedTypes: [...this.supportedTypes],
          smsBaseUrl: this.config.smsBaseUrl,
          alimtalkBaseUrl: this.config.alimtalkBaseUrl,
        },
      };
    } catch (error) {
      issues.push(error instanceof Error ? error.message : String(error));
      return {
        healthy: false,
        issues,
        latencyMs: Date.now() - start,
      };
    }
  }

  async send(
    options: SendOptions,
    context?: ProviderRequestContext,
  ): Promise<Result<SendResult, KMsgError>> {
    const messageId = options.messageId || crypto.randomUUID();
    const normalized = { ...options, messageId } as SendOptions;

    if (!this.supportedTypes.includes(normalized.type)) {
      return fail(
        new KMsgError(
          KMsgErrorCode.INVALID_REQUEST,
          `NHN Cloud provider is not configured to send ${normalized.type}`,
          { providerId: this.id, type: normalized.type },
        ),
      );
    }

    switch (normalized.type) {
      case "ALIMTALK":
        return sendNhnAlimTalk({
          providerId: this.id,
          config: this.config,
          options: normalized,
          context,
        });
      case "SMS":
      case "LMS":
      case "MMS":
        return sendNhnSms({
          providerId: this.id,
          config: this.config,
          options: normalized as Extract<
            SendOptions,
            { type: NhnSmsMessageType }
          >,
          context,
        });
      default:
        return fail(
          new KMsgError(
            KMsgErrorCode.INVALID_REQUEST,
            `Unsupported message type for NHN Cloud: ${normalized.type}`,
            { providerId: this.id, type: normalized.type },
          ),
        );
    }
  }

  async getDeliveryStatus(
    query: DeliveryStatusQuery,
    context?: ProviderRequestContext,
  ): Promise<Result<DeliveryStatusResult | null, KMsgError>> {
    return getNhnDeliveryStatus({
      providerId: this.id,
      config: this.config,
      query,
      context,
    });
  }
}

export const createNhnProvider = (config: NhnConfig): NhnProvider =>
  new NhnProvider(config);

export const createDefaultNhnProvider = (): NhnProvider =>
  new NhnProvider(resolveDefaultNhnConfig());

// biome-ignore lint/complexity/noStaticOnlyClass: matches existing provider factory exports
export class NhnProviderFactory {
  static create(config: NhnConfig): NhnProvider {
    return new NhnProvider(config);
  }

  static createDefault(): NhnProvider {
    return createDefaultNhnProvider();
  }
}

export function initializeNhn(): void {}
