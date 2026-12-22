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
import {
  readSendCountry,
  resolveRecipient,
  resolveSender,
} from "../shared/phone.js";
import {
  fetchWithProviderContext,
  toProviderTransportError,
} from "../shared/provider-transport.js";
import { isObjectRecord } from "../shared/type-guards.js";
import { canSendNhnSms } from "./nhn.capabilities.js";
import {
  NHN_LMS_MAX_BYTES,
  NHN_LMS_TITLE_MAX_BYTES,
  NHN_SMS_MAX_BYTES,
} from "./nhn.constants.js";
import { buildNhnApiError, parseRetryAfterMs } from "./nhn.error.js";
import {
  buildNhnLmsTitle,
  countEucKrBytes,
  formatNhnProviderMessageId,
  formatNhnRequestDate,
  hasUnsupportedEucKrCharacters,
  normalizeNhnCode,
} from "./nhn.helpers.js";
import { resolveNhnImageInput, uploadNhnMmsImage } from "./nhn.image.js";
import type {
  NhnApiHeader,
  NhnSmsMessageType,
  NormalizedNhnConfig,
} from "./nhn.internal.types.js";

function readAttachFileIdList(
  providerOptions: Record<string, unknown> | undefined,
): number[] {
  const raw = providerOptions?.attachFileIdList;
  if (!Array.isArray(raw)) return [];
  const ids: number[] = [];
  for (const item of raw) {
    const num = Number(item);
    if (Number.isFinite(num)) ids.push(num);
  }
  return ids;
}

export async function sendNhnSms(params: {
  providerId: string;
  config: NormalizedNhnConfig;
  options: Extract<SendOptions, { type: NhnSmsMessageType }>;
  context?: ProviderRequestContext;
}): Promise<Result<SendResult, KMsgError>> {
  const { providerId, config, options, context } = params;
  const messageId = options.messageId || crypto.randomUUID();

  if (!canSendNhnSms(config) || !config.smsAppKey || !config.smsSecretKey) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "NHN Cloud SMS credentials (smsAppKey, smsSecretKey) are required for SMS/LMS/MMS",
        { providerId, type: options.type },
      ),
    );
  }

  // NHN Cloud sends SMS abroad, but rejects LMS/MMS to international numbers
  // (-2024). Reject those before any request, including the MMS image upload.
  const recipientResult = resolveRecipient(options, providerId, {
    domesticOnly: options.type !== "SMS",
  });
  if (recipientResult.isFailure) return fail(recipientResult.error);
  const to = recipientResult.value;

  const senderResult = resolveSender(
    options.from ?? config.defaultFrom,
    providerId,
  );
  if (senderResult.isFailure) return fail(senderResult.error);
  const from = senderResult.value;

  const text = typeof options.text === "string" ? options.text : "";
  if (text.trim().length === 0) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        `text is required for ${options.type}`,
        { providerId, field: "text" },
      ),
    );
  }

  if (hasUnsupportedEucKrCharacters(text)) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "NHN Cloud SMS/LMS/MMS uses EUC-KR encoding and does not support emoji or 4-byte Unicode characters",
        { providerId, field: "text" },
      ),
    );
  }

  const bodyBytes = countEucKrBytes(text);
  const isShortSms = options.type === "SMS";

  if (isShortSms && bodyBytes > NHN_SMS_MAX_BYTES) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        `SMS text exceeds NHN Cloud's ${NHN_SMS_MAX_BYTES}-byte EUC-KR limit (got ${bodyBytes} bytes); use type "LMS" instead`,
        {
          providerId,
          field: "text",
          bytes: bodyBytes,
          maxBytes: NHN_SMS_MAX_BYTES,
        },
      ),
    );
  }

  if (!isShortSms && bodyBytes > NHN_LMS_MAX_BYTES) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        `${options.type} text exceeds NHN Cloud's ${NHN_LMS_MAX_BYTES}-byte EUC-KR limit (got ${bodyBytes} bytes)`,
        {
          providerId,
          field: "text",
          bytes: bodyBytes,
          maxBytes: NHN_LMS_MAX_BYTES,
        },
      ),
    );
  }

  const rawSubject =
    "subject" in options && typeof options.subject === "string"
      ? options.subject
      : undefined;

  if (!isShortSms && rawSubject) {
    if (hasUnsupportedEucKrCharacters(rawSubject)) {
      return fail(
        new KMsgError(
          KMsgErrorCode.INVALID_REQUEST,
          "NHN Cloud LMS/MMS title uses EUC-KR encoding and does not support emoji or 4-byte Unicode characters",
          { providerId, field: "subject" },
        ),
      );
    }
    const subjectBytes = countEucKrBytes(rawSubject.trim());
    if (subjectBytes > NHN_LMS_TITLE_MAX_BYTES) {
      return fail(
        new KMsgError(
          KMsgErrorCode.INVALID_REQUEST,
          `${options.type} subject exceeds NHN Cloud's ${NHN_LMS_TITLE_MAX_BYTES}-byte EUC-KR limit (got ${subjectBytes} bytes)`,
          {
            providerId,
            field: "subject",
            bytes: subjectBytes,
            maxBytes: NHN_LMS_TITLE_MAX_BYTES,
          },
        ),
      );
    }
  }

  const providerOptions = isObjectRecord(options.providerOptions)
    ? options.providerOptions
    : undefined;

  const attachFileIdList = readAttachFileIdList(providerOptions);

  if (options.type === "MMS") {
    const imageInputResult = resolveNhnImageInput(options, providerId);
    if (imageInputResult.isFailure) return fail(imageInputResult.error);

    if (imageInputResult.value) {
      const uploaded = await uploadNhnMmsImage({
        providerId,
        config,
        image: imageInputResult.value,
        context,
      });
      if (uploaded.isFailure) return fail(uploaded.error);
      attachFileIdList.push(uploaded.value);
    }

    if (attachFileIdList.length === 0) {
      return fail(
        new KMsgError(
          KMsgErrorCode.INVALID_REQUEST,
          "MMS requires an image in options.media.image or pre-uploaded IDs in providerOptions.attachFileIdList",
          { providerId, field: "media.image" },
        ),
      );
    }
  }

  const country = readSendCountry(options);
  const countryCode = country ? country.replace(/[^0-9]/g, "") : undefined;
  const recipientEntry: Record<string, unknown> = {
    recipientNo: to,
    ...(countryCode && countryCode !== "82" ? { countryCode } : {}),
  };

  if (typeof providerOptions?.recipientGroupingKey === "string") {
    recipientEntry.recipientGroupingKey = providerOptions.recipientGroupingKey;
  }

  const scheduledAt = options.options?.scheduledAt;
  const payload: Record<string, unknown> = {
    body: text,
    sendNo: from,
    recipientList: [recipientEntry],
    ...(scheduledAt instanceof Date && !Number.isNaN(scheduledAt.getTime())
      ? { requestDate: formatNhnRequestDate(scheduledAt) }
      : {}),
    ...(typeof providerOptions?.senderGroupingKey === "string"
      ? { senderGroupingKey: providerOptions.senderGroupingKey }
      : {}),
    ...(typeof providerOptions?.userId === "string"
      ? { userId: providerOptions.userId }
      : {}),
    ...(typeof providerOptions?.statsId === "string"
      ? { statsId: providerOptions.statsId }
      : {}),
  };

  if (!isShortSms) {
    payload.title = buildNhnLmsTitle(text, rawSubject);
    if (attachFileIdList.length > 0) {
      payload.attachFileIdList = attachFileIdList;
    }
  }

  const endpointPath = isShortSms ? "sender/sms" : "sender/mms";
  const url = `${config.smsBaseUrl}/sms/v3.0/appKeys/${encodeURIComponent(config.smsAppKey)}/${endpointPath}`;

  try {
    const response = await fetchWithProviderContext(
      context,
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json;charset=UTF-8",
          "X-Secret-Key": config.smsSecretKey,
        },
        body: JSON.stringify(payload),
      },
      providerId,
    );

    const parsed = safeParseJson(await response.text());
    const root = toRecordOrFallback(parsed, {});
    const header = (
      isObjectRecord(root.header) ? root.header : {}
    ) as NhnApiHeader;
    const body = isObjectRecord(root.body) ? root.body : {};
    const data = isObjectRecord(body.data) ? body.data : {};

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
          fallbackMessage: `NHN Cloud ${options.type} send failed`,
          httpStatus: response.status,
          resultCode: header.resultCode,
          resultMessage: header.resultMessage,
          retryAfterMs: parseRetryAfterMs(response),
        }),
      );
    }

    const sendResultList = Array.isArray(data.sendResultList)
      ? data.sendResultList
      : [];
    const firstResult = isObjectRecord(sendResultList[0])
      ? sendResultList[0]
      : undefined;
    const requestStatusCode = normalizeNhnCode(data.statusCode);

    // statusCode: 1 = requested, 2 = request completed, 3 = request failed.
    if (!firstResult || requestStatusCode === "3") {
      return fail(
        new KMsgError(
          KMsgErrorCode.PROVIDER_ERROR,
          !firstResult
            ? `NHN Cloud ${options.type} send returned no recipient result`
            : `NHN Cloud ${options.type} send request failed (statusCode 3)`,
          {
            providerId,
            httpStatus: response.status,
            ...(requestStatusCode ? { requestStatusCode } : {}),
            ...(typeof data.requestId === "string"
              ? { requestId: data.requestId }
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
          product: "sms",
          providerId,
          fallbackMessage: `NHN Cloud ${options.type} recipient send failed`,
          httpStatus: response.status,
          resultCode: firstResult.resultCode,
          resultMessage: firstResult.resultMessage,
          extraDetails: {
            ...(typeof data.requestId === "string"
              ? { requestId: data.requestId }
              : {}),
            ...(typeof firstResult.recipientSeq === "number"
              ? { recipientSeq: firstResult.recipientSeq }
              : {}),
          },
        }),
      );
    }

    const requestId =
      typeof data.requestId === "string" && data.requestId.trim().length > 0
        ? data.requestId.trim()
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
      type: options.type,
      to,
      raw: parsed,
    });
  } catch (error) {
    return fail(toProviderTransportError(error, context?.signal, providerId));
  }
}
