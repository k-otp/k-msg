import { toKst } from "../shared/kst.js";
import { NHN_LMS_TITLE_MAX_BYTES } from "./nhn.constants.js";

const SURROGATE_PAIR_REGEX = /[\uD800-\uDFFF]/;

const pad = (value: number): string => String(value).padStart(2, "0");

/**
 * Counts SMS/LMS bytes under EUC-KR sizing rules: one byte per ASCII code
 * point and two bytes for any non-ASCII code unit.
 */
export function countEucKrBytes(text: string): number {
  let bytes = 0;
  for (let index = 0; index < text.length; index += 1) {
    bytes += text.charCodeAt(index) <= 0x7f ? 1 : 2;
  }
  return bytes;
}

/**
 * Returns true when `text` contains UTF-16 surrogate pairs (such as emojis),
 * which EUC-KR SMS/LMS/MMS encoding does not support.
 */
export function hasUnsupportedEucKrCharacters(text: string): boolean {
  return SURROGATE_PAIR_REGEX.test(text);
}

/**
 * Truncates `text` so its estimated EUC-KR byte length is at most `maxBytes`.
 */
export function truncateEucKrBytes(text: string, maxBytes: number): string {
  let bytes = 0;
  let end = 0;
  for (let index = 0; index < text.length; index += 1) {
    const charBytes = text.charCodeAt(index) <= 0x7f ? 1 : 2;
    if (bytes + charBytes > maxBytes) break;
    bytes += charBytes;
    end = index + 1;
  }
  return text.slice(0, end);
}

/**
 * Builds a non-empty LMS/MMS title fitting within NHN Cloud's 40-byte EUC-KR
 * limit. Uses `subject` when provided, otherwise derives a prefix from `body`.
 */
export function buildNhnLmsTitle(body: string, subject?: string): string {
  const source =
    typeof subject === "string" && subject.trim().length > 0
      ? subject.trim()
      : body.replace(/\s+/g, " ").trim();
  const truncated = truncateEucKrBytes(source, NHN_LMS_TITLE_MAX_BYTES).trim();
  return truncated.length > 0 ? truncated : "Notification";
}

/**
 * Formats a `Date` as `yyyy-MM-dd HH:mm` in KST, the format NHN Cloud
 * expects for `requestDate` on SMS v3.0 and AlimTalk v2.3 requests.
 */
export function formatNhnRequestDate(date: Date): string {
  const kst = toKst(date);
  return `${kst.year}-${pad(kst.month)}-${pad(kst.day)} ${pad(kst.hour)}:${pad(kst.minute)}`;
}

/**
 * Parses NHN Cloud KST datetime strings such as `2026-12-22 10:06:30` or
 * `2026-12-22 10:06:30.0` into a `Date`.
 */
export function parseNhnDateTime(value: unknown): Date | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  const normalized = trimmed.replace(/\.\d+$/, "");
  const match = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
    normalized,
  );
  if (!match) return undefined;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] !== undefined ? Number(match[6]) : 0;

  const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
  const date = new Date(
    Date.UTC(year, month - 1, day, hour, minute, second) - KST_OFFSET_MS,
  );
  if (Number.isNaN(date.getTime())) return undefined;

  const roundTrip = toKst(date);
  if (
    roundTrip.year !== year ||
    roundTrip.month !== month ||
    roundTrip.day !== day ||
    roundTrip.hour !== hour ||
    roundTrip.minute !== minute ||
    roundTrip.second !== second
  ) {
    return undefined;
  }

  return date;
}

/**
 * Encodes an NHN Cloud `requestId` and `recipientSeq` into a single
 * `providerMessageId` string (`${requestId}:${recipientSeq}`).
 */
export function formatNhnProviderMessageId(
  requestId: string,
  recipientSeq: number,
): string {
  return `${requestId}:${recipientSeq}`;
}

/**
 * Parses a `providerMessageId` back into `{ requestId, recipientSeq }`.
 * When no `:recipientSeq` suffix is present, `recipientSeq` defaults to `1`.
 */
export function parseNhnProviderMessageId(
  providerMessageId: string,
): { requestId: string; recipientSeq: number } | undefined {
  const trimmed = providerMessageId.trim();
  if (!trimmed) return undefined;

  const lastColon = trimmed.lastIndexOf(":");
  if (lastColon === -1) {
    return { requestId: trimmed, recipientSeq: 1 };
  }

  const requestId = trimmed.slice(0, lastColon).trim();
  const seqRaw = trimmed.slice(lastColon + 1).trim();
  if (!requestId || !/^[1-9]\d*$/.test(seqRaw)) {
    return undefined;
  }

  const recipientSeq = Number(seqRaw);
  if (!Number.isSafeInteger(recipientSeq) || recipientSeq < 1) {
    return undefined;
  }

  return { requestId, recipientSeq };
}

export function normalizeNhnCode(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value === "string") {
    return value.trim();
  }
  return "";
}
