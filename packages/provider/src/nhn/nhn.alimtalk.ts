import {
  fail,
  KMsgError,
  KMsgErrorCode,
  ok,
  type ProviderRequestContext,
  type Result,
  type SendOptions,
  type SendResult,
} from "@k-msg/core";
import { safeParseJson, toRecordOrFallback } from "../shared/http-json.js";
import { resolveRecipient, resolveSender } from "../shared/phone.js";
import {
  fetchWithProviderContext,
  toProviderTransportError,
} from "../shared/provider-transport.js";
import { isObjectRecord } from "../shared/type-guards.js";
import { canSendNhnAlimTalk } from "./nhn.capabilities.js";
import { buildNhnApiError, parseRetryAfterMs } from "./nhn.error.js";
import {
  formatNhnProviderMessageId,
  formatNhnRequestDate,
} from "./nhn.helpers.js";
import type {
  NhnApiHeader,
  NormalizedNhnConfig,
} from "./nhn.internal.types.js";

function toTemplateParameter(
  variables: Record<string, unknown> | undefined,
): Record<string, string> | undefined {
  if (!variables || !isObjectRecord(variables)) return undefined;
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(variables)) {
    if (value === undefined || value === null) continue;
    out[key] = String(value);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeIdempotencyKey(value: string | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = value.replace(/[\r\n]+/g, "").trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

export async function sendNhnAlimTalk(params: {
  providerId: string;
  config: NormalizedNhnConfig;
  options: Extract<SendOptions, { type: "ALIMTALK" }>;
  context?: ProviderRequestContext;
}): Promise<Result<SendResult, KMsgError>> {
  const { providerId, config, options, context } = params;
  const messageId = options.messageId || crypto.randomUUID();

  if (
    !canSendNhnAlimTalk(config) ||
    !config.alimtalkAppKey ||
    !config.alimtalkSecretKey
  ) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "NHN Cloud AlimTalk credentials (alimtalkAppKey, alimtalkSecretKey) are required for ALIMTALK",
        { providerId, type: "ALIMTALK" },
      ),
    );
  }

  const recipientResult = resolveRecipient(options, providerId, {
    domesticOnly: true,
  });
  if (recipientResult.isFailure) return fail(recipientResult.error);
  const to = recipientResult.value;

  const providerOptions = isObjectRecord(options.providerOptions)
    ? options.providerOptions
    : undefined;

  const senderKey =
    (typeof options.kakao?.profileId === "string" &&
    options.kakao.profileId.trim().length > 0
      ? options.kakao.profileId.trim()
      : undefined) ??
    (typeof providerOptions?.senderKey === "string" &&
    providerOptions.senderKey.trim().length > 0
      ? providerOptions.senderKey.trim()
      : undefined) ??
    config.senderKey;

  if (!senderKey) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "senderKey is required for NHN Cloud ALIMTALK (set options.kakao.profileId, providerOptions.senderKey, or config.senderKey)",
        { providerId, field: "senderKey" },
      ),
    );
  }

  const templateCode =
    typeof options.templateId === "string" ? options.templateId.trim() : "";
  if (!templateCode) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "templateId is required for NHN Cloud ALIMTALK",
        { providerId, field: "templateId" },
      ),
    );
  }

  const recipientEntry: Record<string, unknown> = {
    recipientNo: to,
  };

  const templateParameter = toTemplateParameter(options.variables);
  if (templateParameter) {
    recipientEntry.templateParameter = templateParameter;
  }

  const failover = options.failover;
  // "enabled" is optional: only an explicit false turns the native fallback
  // off. When it is omitted, send the fallback fields if any were given and
  // otherwise leave NHN Cloud's console default (isResend omitted) in place.
  const hasFailoverFields =
    failover !== undefined &&
    (failover.fallbackChannel !== undefined ||
      (typeof failover.fallbackTitle === "string" &&
        failover.fallbackTitle.trim().length > 0) ||
      (typeof failover.fallbackContent === "string" &&
        failover.fallbackContent.trim().length > 0));

  if (failover !== undefined) {
    if (
      failover.enabled === true ||
      (failover.enabled === undefined && hasFailoverFields)
    ) {
      const resendParameter: Record<string, unknown> = {
        isResend: true,
      };

      if (failover.fallbackChannel === "sms") {
        resendParameter.resendType = "SMS";
      } else if (failover.fallbackChannel === "lms") {
        resendParameter.resendType = "LMS";
      }

      if (
        typeof failover.fallbackTitle === "string" &&
        failover.fallbackTitle.trim().length > 0
      ) {
        resendParameter.resendTitle = failover.fallbackTitle.trim();
      }

      if (
        typeof failover.fallbackContent === "string" &&
        failover.fallbackContent.trim().length > 0
      ) {
        resendParameter.resendContent = failover.fallbackContent;
      }

      const rawFallbackSender = options.from ?? config.defaultFrom;
      if (rawFallbackSender !== undefined) {
        const senderResult = resolveSender(rawFallbackSender, providerId);
        if (senderResult.isFailure) return fail(senderResult.error);
        resendParameter.resendSendNo = senderResult.value;
      }

      recipientEntry.resendParameter = resendParameter;
    } else if (failover.enabled === false) {
      recipientEntry.resendParameter = { isResend: false };
    }
  }

  if (Array.isArray(providerOptions?.buttons)) {
    recipientEntry.buttons = providerOptions.buttons;
  }
  if (Array.isArray(providerOptions?.quickReplies)) {
    recipientEntry.quickReplies = providerOptions.quickReplies;
  }
  if (typeof providerOptions?.recipientGroupingKey === "string") {
    recipientEntry.recipientGroupingKey = providerOptions.recipientGroupingKey;
  }

  const scheduledAt = options.options?.scheduledAt;
  const payload: Record<string, unknown> = {
    senderKey,
    templateCode,
    recipientList: [recipientEntry],
    ...(scheduledAt instanceof Date && !Number.isNaN(scheduledAt.getTime())
      ? { requestDate: formatNhnRequestDate(scheduledAt) }
      : {}),
    ...(typeof providerOptions?.senderGroupingKey === "string"
      ? { senderGroupingKey: providerOptions.senderGroupingKey }
      : {}),
    ...(typeof providerOptions?.createUser === "string"
      ? { createUser: providerOptions.createUser }
      : {}),
    ...(typeof providerOptions?.statsId === "string"
      ? { statsId: providerOptions.statsId }
      : {}),
  };

  const headers: Record<string, string> = {
    "Content-Type": "application/json;charset=UTF-8",
    "X-Secret-Key": config.alimtalkSecretKey,
  };

  const idempotencyKey = sanitizeIdempotencyKey(options.idempotencyKey);
  if (idempotencyKey) {
    headers["X-NC-API-IDEMPOTENCY-KEY"] = idempotencyKey;
  }

  const url = `${config.alimtalkBaseUrl}/alimtalk/v2.3/appkeys/${encodeURIComponent(config.alimtalkAppKey)}/messages`;

  try {
    const response = await fetchWithProviderContext(
      context,
      url,
      {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      },
      providerId,
    );

    const parsed = safeParseJson(await response.text());
    const root = toRecordOrFallback(parsed, {});
    const header = (
      isObjectRecord(root.header) ? root.header : {}
    ) as NhnApiHeader;
    const message = isObjectRecord(root.message) ? root.message : {};

    const headerOk =
      header.isSuccessful === true &&
      (header.resultCode === undefined ||
        header.resultCode === 0 ||
        header.resultCode === "0");

    if (!response.ok || !headerOk) {
      return fail(
        buildNhnApiError({
          product: "alimtalk",
          providerId,
          fallbackMessage: "NHN Cloud ALIMTALK send failed",
          httpStatus: response.status,
          resultCode: header.resultCode,
          resultMessage: header.resultMessage,
          retryAfterMs: parseRetryAfterMs(response),
        }),
      );
    }

    const sendResults = Array.isArray(message.sendResults)
      ? message.sendResults
      : [];
    const firstResult = isObjectRecord(sendResults[0])
      ? sendResults[0]
      : undefined;

    if (!firstResult) {
      return fail(
        new KMsgError(
          KMsgErrorCode.PROVIDER_ERROR,
          "NHN Cloud ALIMTALK send returned no recipient result",
          {
            providerId,
            httpStatus: response.status,
            ...(typeof message.requestId === "string"
              ? { requestId: message.requestId }
              : {}),
          },
        ),
      );
    }

    if (
      firstResult &&
      firstResult.resultCode !== undefined &&
      firstResult.resultCode !== 0 &&
      firstResult.resultCode !== "0"
    ) {
      return fail(
        buildNhnApiError({
          product: "alimtalk",
          providerId,
          fallbackMessage: "NHN Cloud ALIMTALK recipient send failed",
          httpStatus: response.status,
          resultCode: firstResult.resultCode,
          resultMessage: firstResult.resultMessage,
          extraDetails: {
            ...(typeof message.requestId === "string"
              ? { requestId: message.requestId }
              : {}),
            ...(typeof firstResult.recipientSeq === "number"
              ? { recipientSeq: firstResult.recipientSeq }
              : {}),
          },
        }),
      );
    }

    const requestId =
      typeof message.requestId === "string" &&
      message.requestId.trim().length > 0
        ? message.requestId.trim()
        : undefined;
    const recipientSeq =
      typeof firstResult?.recipientSeq === "number" &&
      Number.isInteger(firstResult.recipientSeq) &&
      firstResult.recipientSeq >= 1
        ? firstResult.recipientSeq
        : 1;

    return ok({
      messageId,
      providerId,
      providerMessageId: requestId
        ? formatNhnProviderMessageId(requestId, recipientSeq)
        : undefined,
      status: scheduledAt ? "PENDING" : "SENT",
      type: "ALIMTALK",
      to,
      raw: parsed,
    });
  } catch (error) {
    return fail(toProviderTransportError(error, context?.signal, providerId));
  }
}
