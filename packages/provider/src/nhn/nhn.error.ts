import { KMsgError, KMsgErrorCode } from "@k-msg/core";
import {
  sanitizeProviderMessage,
  sanitizeProviderText,
} from "../shared/redact.js";
import { normalizeNhnCode } from "./nhn.helpers.js";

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
  httpStatus?: number;
  resultCode?: string;
  resultMessage?: string;
}): KMsgErrorCode {
  const { httpStatus, resultCode, resultMessage } = params;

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

  if (
    code === "-1001" ||
    code === "-1002" ||
    code === "-1003" ||
    code === "-2000" ||
    code === "-2001" ||
    code === "-2002" ||
    AUTH_MESSAGE_HINTS.some((hint) => lowerMessage.includes(hint))
  ) {
    return KMsgErrorCode.AUTHENTICATION_FAILED;
  }

  if (
    code === "-2025" ||
    TEMPLATE_NOT_FOUND_HINTS.some((hint) => lowerMessage.includes(hint))
  ) {
    return KMsgErrorCode.TEMPLATE_NOT_FOUND;
  }

  if (BALANCE_HINTS.some((hint) => lowerMessage.includes(hint))) {
    return KMsgErrorCode.INSUFFICIENT_BALANCE;
  }

  if (
    httpStatus === 400 ||
    (Number.isFinite(numericCode) &&
      numericCode <= -1000 &&
      numericCode > -2000) ||
    INVALID_REQUEST_HINTS.some((hint) => lowerMessage.includes(hint))
  ) {
    return KMsgErrorCode.INVALID_REQUEST;
  }

  if (httpStatus !== undefined && httpStatus >= 400) {
    return KMsgErrorCode.PROVIDER_ERROR;
  }

  return KMsgErrorCode.PROVIDER_ERROR;
}

export function buildNhnApiError(params: {
  providerId: string;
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
