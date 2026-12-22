import {
  fail,
  KMsgError,
  KMsgErrorCode,
  ok,
  type ProviderRequestContext,
  type Result,
} from "@k-msg/core";
import { toBase64 } from "../shared/base64.js";
import { safeParseJson, toRecordOrFallback } from "../shared/http-json.js";
import {
  fetchWithProviderContext,
  toProviderTransportError,
} from "../shared/provider-transport.js";
import { isObjectRecord } from "../shared/type-guards.js";
import {
  NHN_MMS_MAX_FILE_BYTES,
  NHN_MMS_MAX_FILENAME_LENGTH,
} from "./nhn.constants.js";
import { buildNhnApiError, parseRetryAfterMs } from "./nhn.error.js";
import type {
  NhnApiHeader,
  NhnImageInput,
  NormalizedNhnConfig,
} from "./nhn.internal.types.js";

function getExtension(filename: string): string {
  const safe = filename.split(/[?#]/, 1)[0] ?? filename;
  const lastDot = safe.lastIndexOf(".");
  if (lastDot <= 0 || lastDot === safe.length - 1) return "";
  return safe.slice(lastDot).toLowerCase();
}

function normalizeJpegFilename(
  filename: string | undefined,
  contentType: string | undefined,
): string | undefined {
  const baseName = (filename?.trim() || "attachment.jpg").replace(
    /[\\/]/g,
    "_",
  );
  const ext = getExtension(baseName);
  const isJpegContentType =
    !contentType ||
    contentType.toLowerCase() === "image/jpeg" ||
    contentType.toLowerCase() === "image/jpg";

  if (ext === ".jpg" || ext === ".jpeg") {
    return baseName.length <= NHN_MMS_MAX_FILENAME_LENGTH
      ? baseName
      : `${baseName.slice(0, NHN_MMS_MAX_FILENAME_LENGTH - ext.length)}${ext}`;
  }

  if (ext === "" && isJpegContentType) {
    const withExt = `${baseName}.jpg`;
    return withExt.length <= NHN_MMS_MAX_FILENAME_LENGTH
      ? withExt
      : `${baseName.slice(0, NHN_MMS_MAX_FILENAME_LENGTH - 4)}.jpg`;
  }

  return undefined;
}

export function resolveNhnImageInput(
  options: unknown,
  providerId: string,
): Result<NhnImageInput | undefined, KMsgError> {
  const record = isObjectRecord(options) ? options : {};
  const media = isObjectRecord(record.media) ? record.media : undefined;
  const image = isObjectRecord(media?.image) ? media.image : undefined;

  if (image) {
    if (image.bytes instanceof Uint8Array) {
      return ok({
        bytes: image.bytes,
        filename:
          typeof image.filename === "string" ? image.filename : undefined,
        contentType:
          typeof image.contentType === "string" ? image.contentType : undefined,
      });
    }
    if (image.blob instanceof Blob) {
      return ok({
        blob: image.blob,
        filename:
          typeof image.filename === "string" ? image.filename : undefined,
        contentType:
          typeof image.contentType === "string" ? image.contentType : undefined,
      });
    }
    if (typeof image.ref === "string" && image.ref.trim().length > 0) {
      return fail(
        new KMsgError(
          KMsgErrorCode.INVALID_REQUEST,
          "NHN Cloud MMS requires bytes or blob in options.media.image (or pre-uploaded IDs in providerOptions.attachFileIdList)",
          { providerId, field: "media.image.ref" },
        ),
      );
    }
  }

  if (
    typeof record.imageUrl === "string" &&
    record.imageUrl.trim().length > 0
  ) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "NHN Cloud MMS requires bytes or blob in options.media.image (or pre-uploaded IDs in providerOptions.attachFileIdList)",
        { providerId, field: "imageUrl" },
      ),
    );
  }

  return ok(undefined);
}

export async function uploadNhnMmsImage(params: {
  providerId: string;
  config: NormalizedNhnConfig;
  image: NhnImageInput;
  context?: ProviderRequestContext;
}): Promise<Result<number, KMsgError>> {
  const { providerId, config, image, context } = params;

  if (!config.smsAppKey || !config.smsSecretKey) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "NHN Cloud SMS credentials (smsAppKey, smsSecretKey) are required to upload MMS attachments",
        { providerId },
      ),
    );
  }

  const bytes =
    "bytes" in image
      ? image.bytes
      : new Uint8Array(await image.blob.arrayBuffer());
  const contentType =
    image.contentType || ("blob" in image ? image.blob.type : undefined);

  if (bytes.byteLength === 0) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "NHN Cloud MMS image attachment must not be empty",
        { providerId, field: "media.image" },
      ),
    );
  }

  if (bytes.byteLength > NHN_MMS_MAX_FILE_BYTES) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        `NHN Cloud MMS image attachment must be at most ${NHN_MMS_MAX_FILE_BYTES} bytes (300 KB)`,
        {
          providerId,
          field: "media.image",
          size: bytes.byteLength,
          maxSize: NHN_MMS_MAX_FILE_BYTES,
        },
      ),
    );
  }

  const fileName = normalizeJpegFilename(image.filename, contentType);
  if (!fileName) {
    return fail(
      new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "NHN Cloud MMS attachments only support JPEG (.jpg or .jpeg) images",
        { providerId, field: "media.image" },
      ),
    );
  }

  const url = `${config.smsBaseUrl}/sms/v3.0/appKeys/${encodeURIComponent(config.smsAppKey)}/attachfile/binaryUpload`;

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
        body: JSON.stringify({
          fileName,
          createUser: config.createUser.slice(0, 100),
          fileBody: toBase64(bytes),
        }),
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
          fallbackMessage: "NHN Cloud MMS attachment upload failed",
          httpStatus: response.status,
          resultCode: header.resultCode,
          resultMessage: header.resultMessage,
          retryAfterMs: parseRetryAfterMs(response),
        }),
      );
    }

    const fileId = Number(data.fileId);
    if (!Number.isFinite(fileId)) {
      return fail(
        new KMsgError(
          KMsgErrorCode.PROVIDER_ERROR,
          "NHN Cloud MMS attachment upload returned no valid fileId",
          { providerId, httpStatus: response.status },
        ),
      );
    }

    return ok(fileId);
  } catch (error) {
    return fail(toProviderTransportError(error, context?.signal, providerId));
  }
}
