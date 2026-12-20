import { KMsgError, KMsgErrorCode, type Template } from "@k-msg/core";
import { utf8ToBase64 } from "../shared/base64.js";
import type { NormalizedIwinvConfig } from "./iwinv.internal.types.js";

export function getSendEndpoint(config: NormalizedIwinvConfig): string {
  const raw = config.sendEndpoint || "/api/v2/send/";
  return raw.startsWith("/") ? raw : `/${raw}`;
}

/**
 * Returns an error for an AlimTalk operation on a provider configured without
 * the AlimTalk `apiKey` (SMS-only use), before any request is made.
 */
export function requireAlimTalkApiKey(
  config: NormalizedIwinvConfig,
  providerId: string,
): KMsgError | undefined {
  if (typeof config.apiKey === "string" && config.apiKey.length > 0) {
    return undefined;
  }
  return new KMsgError(
    KMsgErrorCode.INVALID_REQUEST,
    "IWINV AlimTalk operations require `apiKey` (the AlimTalk API key)",
    { providerId },
  );
}

export function getAlimTalkHeaders(
  config: NormalizedIwinvConfig,
): Record<string, string> {
  const auth = utf8ToBase64(config.apiKey ?? "");
  const base: Record<string, string> = {
    AUTH: auth,
    "Content-Type": "application/json;charset=UTF-8",
  };

  if (
    typeof config.xForwardedFor === "string" &&
    config.xForwardedFor.length > 0
  ) {
    base["X-Forwarded-For"] = config.xForwardedFor;
  }

  if (config.extraHeaders && typeof config.extraHeaders === "object") {
    return { ...base, ...config.extraHeaders };
  }

  return base;
}

export function mapIwinvCodeToKMsgErrorCode(code: number): KMsgErrorCode {
  switch (code) {
    case 201:
    case 206:
    case 401:
    case 403:
      return KMsgErrorCode.AUTHENTICATION_FAILED;
    case 429:
      return KMsgErrorCode.RATE_LIMIT_EXCEEDED;
    case 519:
      return KMsgErrorCode.INSUFFICIENT_BALANCE;
    case 404:
    case 501:
      return KMsgErrorCode.TEMPLATE_NOT_FOUND;
    case 502:
    case 503:
    case 504:
    case 505:
    case 506:
    case 507:
    case 508:
    case 509:
    case 510:
    case 511:
    case 512:
    case 513:
    case 514:
    case 515:
    case 516:
    case 517:
    case 540:
      return KMsgErrorCode.INVALID_REQUEST;
    case 518:
      return KMsgErrorCode.PROVIDER_ERROR;
    default:
      if (code >= 500) return KMsgErrorCode.PROVIDER_ERROR;
      return KMsgErrorCode.INVALID_REQUEST;
  }
}

/**
 * Maps an AlimTalk send failure to a normalized code. The HTTP status decides
 * first: a rate limit (`429`) or a server failure (5xx) stays retryable
 * whatever `code` the body holds. Otherwise IWINV's code classifies it, or the
 * HTTP status when the body carried no code. A 2xx answer without a numeric
 * code is `PROVIDER_ERROR`: IWINV may have accepted the send, so it is not
 * reported as a refusal.
 */
export function mapAlimTalkSendErrorCode(
  code: number | undefined,
  httpStatus: number,
): KMsgErrorCode {
  if (httpStatus === 429) return KMsgErrorCode.RATE_LIMIT_EXCEEDED;
  if (httpStatus >= 500) return KMsgErrorCode.PROVIDER_ERROR;
  if (code === undefined) {
    return httpStatus >= 200 && httpStatus < 300
      ? KMsgErrorCode.PROVIDER_ERROR
      : mapIwinvCodeToKMsgErrorCode(httpStatus);
  }
  return mapIwinvCodeToKMsgErrorCode(code);
}

export function normalizeIwinvCode(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) return undefined;
    const num = Number(trimmed);
    if (Number.isFinite(num)) return num;
  }
  return undefined;
}

export function toIwinvTemplateStatus(
  value: string | undefined,
): "Y" | "I" | "R" | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toUpperCase();
  if (!normalized) return undefined;

  switch (normalized) {
    case "Y":
    case "APPROVED":
      return "Y";
    case "I":
    case "INSPECTION":
      return "I";
    case "R":
    case "REJECTED":
      return "R";
    case "PENDING":
      return "I";
    default:
      return undefined;
  }
}

export function mapIwinvTemplateStatus(value: unknown): Template["status"] {
  const normalized =
    typeof value === "string" ? value.trim().toUpperCase() : "";
  switch (normalized) {
    case "Y":
      return "APPROVED";
    case "I":
      return "INSPECTION";
    case "R":
      return "REJECTED";
    default:
      return "PENDING";
  }
}
