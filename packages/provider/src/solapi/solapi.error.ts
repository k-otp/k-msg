import { KMsgError, KMsgErrorCode } from "@k-msg/core";
import {
  ApiKeyError,
  BadRequestError,
  ClientError,
  DefaultError,
  MessageNotReceivedError,
  NetworkError,
  ServerError,
} from "solapi";
import {
  sanitizeProviderMessage,
  sanitizeProviderText,
} from "../shared/redact.js";
import { redactProviderData } from "../shared/redact-data.js";
import { isObjectRecord } from "../shared/type-guards.js";

// SOLAPI's error text and its lists of failed messages echo the numbers a send
// went to and from, so everything taken from a SOLAPI error is redacted
// before it goes on a KMsgError, which applications log and serialize.
function messageOf(error: Error, fallback = "SOLAPI request failed"): string {
  return sanitizeProviderMessage(error.message, fallback);
}

function redactedList(value: unknown): unknown[] | undefined {
  return Array.isArray(value)
    ? (redactProviderData(value) as unknown[])
    : undefined;
}

function redactedString(value: unknown): string | undefined {
  return sanitizeProviderText(value);
}

export function mapSolapiError(error: unknown, providerId: string): KMsgError {
  if (error instanceof KMsgError) return error;

  const record = isObjectRecord(error) ? error : {};

  if (error instanceof ApiKeyError) {
    return new KMsgError(
      KMsgErrorCode.AUTHENTICATION_FAILED,
      messageOf(error),
      {
        providerId,
      },
    );
  }

  if (error instanceof BadRequestError) {
    return new KMsgError(KMsgErrorCode.INVALID_REQUEST, messageOf(error), {
      providerId,
      validationErrors: redactedList(record.validationErrors),
    });
  }

  if (error instanceof MessageNotReceivedError) {
    return new KMsgError(KMsgErrorCode.PROVIDER_ERROR, messageOf(error), {
      providerId,
      failedMessageList: redactedList(record.failedMessageList),
      totalCount:
        typeof record.totalCount === "number" ? record.totalCount : undefined,
    });
  }

  if (error instanceof NetworkError) {
    return new KMsgError(KMsgErrorCode.NETWORK_ERROR, messageOf(error), {
      providerId,
      url: redactedString(record.url),
      method: typeof record.method === "string" ? record.method : undefined,
      isRetryable:
        typeof record.isRetryable === "boolean" ? record.isRetryable : true,
    });
  }

  if (error instanceof ClientError) {
    const httpStatus =
      typeof record.httpStatus === "number" ? record.httpStatus : undefined;
    const isInvalidRequest =
      typeof httpStatus === "number" && httpStatus >= 400 && httpStatus < 500;

    return new KMsgError(
      isInvalidRequest
        ? KMsgErrorCode.INVALID_REQUEST
        : KMsgErrorCode.PROVIDER_ERROR,
      messageOf(error),
      {
        providerId,
        httpStatus,
        errorCode: redactedString(record.errorCode),
        errorMessage: redactedString(record.errorMessage),
        url: redactedString(record.url),
      },
    );
  }

  if (error instanceof ServerError) {
    return new KMsgError(KMsgErrorCode.PROVIDER_ERROR, messageOf(error), {
      providerId,
      httpStatus:
        typeof record.httpStatus === "number" ? record.httpStatus : undefined,
    });
  }

  if (error instanceof DefaultError) {
    return new KMsgError(KMsgErrorCode.PROVIDER_ERROR, messageOf(error), {
      providerId,
      errorCode: redactedString(record.errorCode),
      errorMessage: redactedString(record.errorMessage),
    });
  }

  return new KMsgError(
    KMsgErrorCode.UNKNOWN_ERROR,
    sanitizeProviderMessage(
      error instanceof Error ? error.message : String(error),
      "Unknown SOLAPI error",
    ),
    { providerId },
  );
}
