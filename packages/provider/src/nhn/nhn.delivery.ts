import {
  type DeliveryFallbackResult,
  type DeliveryStatus,
  type DeliveryStatusQuery,
  type DeliveryStatusResult,
  fail,
  KMsgError,
  KMsgErrorCode,
  ok,
  type ProviderRequestContext,
  type Result,
  resolveFailedPrimaryDeliveryStatus,
} from "@k-msg/core";
import { safeParseJson, toRecordOrFallback } from "../shared/http-json.js";
import {
  fetchWithProviderContext,
  toProviderTransportError,
} from "../shared/provider-transport.js";
import { isObjectRecord } from "../shared/type-guards.js";
import { canSendNhnAlimTalk, canSendNhnSms } from "./nhn.capabilities.js";
import { buildNhnApiError, parseRetryAfterMs } from "./nhn.error.js";
import {
  normalizeNhnCode,
  parseNhnDateTime,
  parseNhnProviderMessageId,
} from "./nhn.helpers.js";
import type {
  NhnApiHeader,
  NormalizedNhnConfig,
} from "./nhn.internal.types.js";

function mapSmsMsgStatus(msgStatus: string): DeliveryStatus {
  switch (msgStatus) {
    case "3":
      return "DELIVERED";
    case "1":
    case "2":
    case "7":
      return "PENDING";
    case "4":
      return "CANCELLED";
    case "0":
    case "5":
    case "6":
      return "FAILED";
    default:
      return "UNKNOWN";
  }
}

function parseAlimTalkFallback(
  message: Record<string, unknown>,
): DeliveryFallbackResult | undefined {
  const resendStatus =
    typeof message.resendStatus === "string"
      ? message.resendStatus.trim().toUpperCase()
      : "";
  if (resendStatus !== "RSC04" && resendStatus !== "RSC05") {
    return undefined;
  }

  const resendResultCode = normalizeNhnCode(message.resendResultCode);
  const resendStatusName =
    typeof message.resendStatusName === "string" &&
    message.resendStatusName.trim().length > 0
      ? message.resendStatusName.trim()
      : undefined;

  return {
    status: resendStatus === "RSC04" ? "DELIVERED" : "FAILED",
    statusCode: resendResultCode || resendStatus,
    ...(resendStatusName ? { statusMessage: resendStatusName } : {}),
  };
}

export async function getNhnDeliveryStatus(params: {
  providerId: string;
  config: NormalizedNhnConfig;
  query: DeliveryStatusQuery;
  context?: ProviderRequestContext;
}): Promise<Result<DeliveryStatusResult | null, KMsgError>> {
  const { providerId, config, query, context } = params;

  const parsedId = parseNhnProviderMessageId(query.providerMessageId);
  if (!parsedId) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "providerMessageId must be a valid NHN Cloud requestId or requestId:recipientSeq",
        { providerId, field: "providerMessageId" },
      ),
    );
  }

  if (query.type === "ALIMTALK") {
    return getNhnAlimTalkDeliveryStatus({
      providerId,
      config,
      query,
      requestId: parsedId.requestId,
      recipientSeq: parsedId.recipientSeq,
      context,
    });
  }

  if (query.type === "SMS" || query.type === "LMS" || query.type === "MMS") {
    return getNhnSmsDeliveryStatus({
      providerId,
      config,
      query,
      requestId: parsedId.requestId,
      recipientSeq: parsedId.recipientSeq,
      context,
    });
  }

  return fail(
    new KMsgError(
      KMsgErrorCode.INVALID_REQUEST,
      `Unsupported message type for NHN Cloud delivery status: ${query.type}`,
      { providerId, type: query.type },
    ),
  );
}

async function getNhnSmsDeliveryStatus(params: {
  providerId: string;
  config: NormalizedNhnConfig;
  query: DeliveryStatusQuery;
  requestId: string;
  recipientSeq: number;
  context?: ProviderRequestContext;
}): Promise<Result<DeliveryStatusResult | null, KMsgError>> {
  const { providerId, config, query, requestId, recipientSeq, context } =
    params;

  if (!canSendNhnSms(config) || !config.smsAppKey || !config.smsSecretKey) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "NHN Cloud SMS credentials (smsAppKey, smsSecretKey) are required for SMS/LMS/MMS delivery status",
        { providerId, type: query.type },
      ),
    );
  }

  const endpointPath = query.type === "SMS" ? "sender/sms" : "sender/mms";
  const url = `${config.smsBaseUrl}/sms/v3.0/appKeys/${encodeURIComponent(config.smsAppKey)}/${endpointPath}/${encodeURIComponent(requestId)}?recipientSeq=${recipientSeq}`;

  try {
    const response = await fetchWithProviderContext(
      context,
      url,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json;charset=UTF-8",
          "X-Secret-Key": config.smsSecretKey,
        },
      },
      providerId,
    );

    if (response.status === 404) {
      return ok(null);
    }

    const parsed = safeParseJson(await response.text());
    const root = toRecordOrFallback(parsed, {});
    const header = (
      isObjectRecord(root.header) ? root.header : {}
    ) as NhnApiHeader;
    const body = isObjectRecord(root.body) ? root.body : {};
    const data = isObjectRecord(body.data) ? body.data : undefined;

    const headerOk =
      header.isSuccessful === true &&
      (header.resultCode === undefined ||
        header.resultCode === 0 ||
        header.resultCode === "0");

    if (!response.ok || !headerOk) {
      return fail(
        buildNhnApiError({
          product: "sms",
          providerId,
          fallbackMessage: "NHN Cloud SMS delivery status lookup failed",
          httpStatus: response.status,
          resultCode: header.resultCode,
          resultMessage: header.resultMessage,
          retryAfterMs: parseRetryAfterMs(response),
        }),
      );
    }

    if (!data || Object.keys(data).length === 0) {
      return ok(null);
    }

    const msgStatus = normalizeNhnCode(data.msgStatus);
    const status = mapSmsMsgStatus(msgStatus);
    const statusCode =
      normalizeNhnCode(data.resultCode) || msgStatus || undefined;
    const statusMessage =
      (typeof data.resultCodeName === "string" &&
      data.resultCodeName.trim().length > 0
        ? data.resultCodeName.trim()
        : undefined) ??
      (typeof data.msgStatusName === "string" &&
      data.msgStatusName.trim().length > 0
        ? data.msgStatusName.trim()
        : undefined);

    const sentAt = parseNhnDateTime(data.requestDate);
    const resultDate = parseNhnDateTime(data.resultDate);

    return ok({
      providerId,
      providerMessageId: query.providerMessageId,
      status,
      ...(statusCode ? { statusCode } : {}),
      ...(statusMessage ? { statusMessage } : {}),
      ...(sentAt ? { sentAt } : {}),
      ...(status === "DELIVERED" && resultDate
        ? { deliveredAt: resultDate }
        : {}),
      ...(status === "FAILED" && resultDate ? { failedAt: resultDate } : {}),
      raw: parsed,
    });
  } catch (error) {
    return fail(toProviderTransportError(error, context?.signal, providerId));
  }
}

async function getNhnAlimTalkDeliveryStatus(params: {
  providerId: string;
  config: NormalizedNhnConfig;
  query: DeliveryStatusQuery;
  requestId: string;
  recipientSeq: number;
  context?: ProviderRequestContext;
}): Promise<Result<DeliveryStatusResult | null, KMsgError>> {
  const { providerId, config, query, requestId, recipientSeq, context } =
    params;

  if (
    !canSendNhnAlimTalk(config) ||
    !config.alimtalkAppKey ||
    !config.alimtalkSecretKey
  ) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "NHN Cloud AlimTalk credentials (alimtalkAppKey, alimtalkSecretKey) are required for ALIMTALK delivery status",
        { providerId, type: "ALIMTALK" },
      ),
    );
  }

  const url = `${config.alimtalkBaseUrl}/alimtalk/v2.3/appkeys/${encodeURIComponent(config.alimtalkAppKey)}/messages/${encodeURIComponent(requestId)}/${recipientSeq}`;

  try {
    const response = await fetchWithProviderContext(
      context,
      url,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json;charset=UTF-8",
          "X-Secret-Key": config.alimtalkSecretKey,
        },
      },
      providerId,
    );

    if (response.status === 404) {
      return ok(null);
    }

    const parsed = safeParseJson(await response.text());
    const root = toRecordOrFallback(parsed, {});
    const header = (
      isObjectRecord(root.header) ? root.header : {}
    ) as NhnApiHeader;
    const message = isObjectRecord(root.message) ? root.message : undefined;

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
          fallbackMessage: "NHN Cloud ALIMTALK delivery status lookup failed",
          httpStatus: response.status,
          resultCode: header.resultCode,
          resultMessage: header.resultMessage,
          retryAfterMs: parseRetryAfterMs(response),
        }),
      );
    }

    if (!message || Object.keys(message).length === 0) {
      return ok(null);
    }

    const messageStatus =
      typeof message.messageStatus === "string"
        ? message.messageStatus.trim().toUpperCase()
        : "";
    const resultCode = normalizeNhnCode(message.resultCode);
    const resultCodeName =
      typeof message.resultCodeName === "string" &&
      message.resultCodeName.trim().length > 0
        ? message.resultCodeName.trim()
        : undefined;

    const sentAt = parseNhnDateTime(message.requestDate);
    const receiveDate = parseNhnDateTime(message.receiveDate);
    const fallback = parseAlimTalkFallback(message);

    const isSuccessResultCode =
      resultCode === "" ||
      resultCode === "1000" ||
      resultCode === "0000" ||
      resultCode === "MRC01";

    let status: DeliveryStatus;
    if (messageStatus === "CANCEL" || messageStatus === "CANCELLED") {
      status = "CANCELLED";
    } else if (messageStatus === "COMPLETED" && isSuccessResultCode) {
      status = "DELIVERED";
    } else if (
      messageStatus === "FAILED" ||
      (messageStatus === "COMPLETED" && !isSuccessResultCode)
    ) {
      status = resolveFailedPrimaryDeliveryStatus({
        fallback,
        failedAt: receiveDate ?? sentAt,
        graceMs: query.fallbackGraceMs,
      });
    } else if (messageStatus) {
      status = "PENDING";
    } else {
      status = "UNKNOWN";
    }

    const statusCode = resultCode || messageStatus || undefined;

    return ok({
      providerId,
      providerMessageId: query.providerMessageId,
      status,
      ...(statusCode ? { statusCode } : {}),
      ...(resultCodeName ? { statusMessage: resultCodeName } : {}),
      ...(sentAt ? { sentAt } : {}),
      ...(status === "DELIVERED" && receiveDate
        ? { deliveredAt: receiveDate }
        : {}),
      ...(status === "FAILED" && receiveDate ? { failedAt: receiveDate } : {}),
      ...(fallback ? { fallback } : {}),
      raw: parsed,
    });
  } catch (error) {
    return fail(toProviderTransportError(error, context?.signal, providerId));
  }
}
