import { KMsgError, KMsgErrorCode } from "@k-msg/core";
import {
  sanitizeProviderMessage,
  sanitizeProviderText,
} from "../shared/redact.js";
import { normalizeNhnCode } from "./nhn.helpers.js";

/** Which NHN Cloud product answered; the two products reuse codes differently. */
export type NhnApiProduct = "sms" | "alimtalk";

const AUTH_MESSAGE_HINTS = [
  "unauthorized",
  "forbidden",
  "secret key",
  "secretkey",
  "appkey",
  "app key",
  "authentication",
];

const TEMPLATE_NOT_FOUND_HINTS = [
  "template not found",
  "not exist template",
  "template does not exist",
  "invalid template",
];

const BALANCE_HINTS = ["insufficient", "balance", "quota", "credit"];

const INVALID_REQUEST_HINTS = [
  "invalid",
  "required",
  "missing",
  "length",
  "byte",
  "sender",
  "recipient",
  "parameter",
];

// Codes below come from the NHN Cloud error-code pages:
// SMS: https://docs.nhncloud.com/en/Notification/SMS/en/error-code/
// AlimTalk: https://docs.nhncloud.com/en/Notification/KakaoTalk%20Bizmessage/en/error-code/

/** SMS API result codes for app key, member, project, or IP access problems. */
const SMS_AUTH_CODES = new Set([
  "-1000", // Invalid appKey.
  "-1001", // Service is not exist.
  "-1002", // Service is disabled.
  "-1003", // Not project member id.
  "-1004", // Not allow ip.
  "-1007", // MemberType is invalid.
  "-1008", // Service is blocked.
]);

/** SMS API result codes for missing templates (-2107, -2110). */
const SMS_TEMPLATE_NOT_FOUND_CODES = new Set(["-2107", "-2110"]);

/** SMS API result codes for server-side failures. */
const SMS_SERVER_ERROR_CODES = new Set([
  "-9999", // System error.
  "-2009", // Upload attach file error.
  "-2021", // System error. Failed insert queue.
]);

/**
 * KakaoTalk Bizmessage API result codes for app key or secret key problems.
 * -1002 (Invalid Sms appkey) and -1003 (Invalid Sms Sendno) are fallback
 * configuration errors, not authentication failures.
 */
const ALIMTALK_AUTH_CODES = new Set([
  "-1000", // Invalid appKey.
  "-1001", // Invalid secretKey.
  "-4004", // Not exist appkey.
  "-4005", // Appkey is disabled status.
]);

/** KakaoTalk Bizmessage API result code for a missing template. */
const ALIMTALK_TEMPLATE_NOT_FOUND_CODES = new Set([
  "-3003", // Template does not exist.
]);

/** KakaoTalk Bizmessage API result codes for server-side failures. */
const ALIMTALK_SERVER_ERROR_CODES = new Set([
  "-9999", // System error.
]);

export function parseRetryAfterMs(response: Response): number | undefined {
  const header = response.headers.get("retry-after");
  if (!header) return undefined;
  const trimmed = header.trim();
  if (!trimmed) return undefined;

  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.round(seconds * 1000);
  }

  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    return Math.max(0, dateMs - Date.now());
  }

  return undefined;
}

export function mapNhnErrorCode(params: {
  product: NhnApiProduct;
  httpStatus?: number;
  resultCode?: string;
  resultMessage?: string;
}): KMsgErrorCode {
  const { product, httpStatus, resultCode, resultMessage } = params;

  if (httpStatus === 429) {
    return KMsgErrorCode.RATE_LIMIT_EXCEEDED;
  }
  if (httpStatus !== undefined && httpStatus >= 500) {
    return KMsgErrorCode.NETWORK_ERROR;
  }
  if (httpStatus === 401 || httpStatus === 403) {
    return KMsgErrorCode.AUTHENTICATION_FAILED;
  }

  const code = (resultCode ?? "").trim();
  const numericCode = Number(code);
  const lowerMessage = (resultMessage ?? "").toLowerCase();
  const isSms = product === "sms";

  const authCodes = isSms ? SMS_AUTH_CODES : ALIMTALK_AUTH_CODES;
  const templateCodes = isSms
    ? SMS_TEMPLATE_NOT_FOUND_CODES
    : ALIMTALK_TEMPLATE_NOT_FOUND_CODES;
  const serverCodes = isSms
    ? SMS_SERVER_ERROR_CODES
    : ALIMTALK_SERVER_ERROR_CODES;

  // A documented code decides the mapping before any message heuristic.
  if (code.startsWith("-")) {
    if (authCodes.has(code)) {
      return KMsgErrorCode.AUTHENTICATION_FAILED;
    }
    if (templateCodes.has(code)) {
      return KMsgErrorCode.TEMPLATE_NOT_FOUND;
    }
    if (serverCodes.has(code)) {
      return KMsgErrorCode.PROVIDER_ERROR;
    }
    if (Number.isFinite(numericCode) && numericCode < 0) {
      return KMsgErrorCode.INVALID_REQUEST;
    }
  }

  if (AUTH_MESSAGE_HINTS.some((hint) => lowerMessage.includes(hint))) {
    return KMsgErrorCode.AUTHENTICATION_FAILED;
  }

  if (TEMPLATE_NOT_FOUND_HINTS.some((hint) => lowerMessage.includes(hint))) {
    return KMsgErrorCode.TEMPLATE_NOT_FOUND;
  }

  if (BALANCE_HINTS.some((hint) => lowerMessage.includes(hint))) {
    return KMsgErrorCode.INSUFFICIENT_BALANCE;
  }

  if (
    httpStatus === 400 ||
    INVALID_REQUEST_HINTS.some((hint) => lowerMessage.includes(hint))
  ) {
    return KMsgErrorCode.INVALID_REQUEST;
  }

  return KMsgErrorCode.PROVIDER_ERROR;
}

export function buildNhnApiError(params: {
  providerId: string;
  product: NhnApiProduct;
  fallbackMessage: string;
  httpStatus?: number;
  resultCode?: unknown;
  resultMessage?: unknown;
  retryAfterMs?: number;
  extraDetails?: Record<string, unknown>;
}): KMsgError {
  const providerErrorCode = normalizeNhnCode(params.resultCode) || undefined;
  const providerErrorText = sanitizeProviderText(params.resultMessage);
  const message = sanitizeProviderMessage(
    params.resultMessage,
    params.fallbackMessage,
  );
  const code = mapNhnErrorCode({
    product: params.product,
    httpStatus: params.httpStatus,
    resultCode: providerErrorCode,
    resultMessage: providerErrorText ?? message,
  });

  const formattedMessage = providerErrorCode
    ? `${message} (code: ${providerErrorCode})`
    : message;

  return new KMsgError(code, formattedMessage, {
    providerId: params.providerId,
    ...(providerErrorCode ? { providerErrorCode } : {}),
    ...(providerErrorText ? { providerErrorText } : {}),
    ...(params.httpStatus !== undefined
      ? { httpStatus: params.httpStatus }
      : {}),
    ...(params.retryAfterMs !== undefined
      ? { retryAfterMs: params.retryAfterMs }
      : {}),
    ...(params.extraDetails ?? {}),
  });
}
