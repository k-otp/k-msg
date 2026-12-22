import type { MessageType } from "@k-msg/core";

function isSet(value: unknown): boolean {
  return typeof value === "string"
    ? value.trim().length > 0
    : value !== undefined && value !== null;
}

export function canSendNhnSms(config: {
  smsAppKey?: unknown;
  smsSecretKey?: unknown;
}): boolean {
  return isSet(config.smsAppKey) && isSet(config.smsSecretKey);
}

export function canSendNhnAlimTalk(config: {
  alimtalkAppKey?: unknown;
  alimtalkSecretKey?: unknown;
}): boolean {
  return isSet(config.alimtalkAppKey) && isSet(config.alimtalkSecretKey);
}

/**
 * Resolves the message types an NHN Cloud configuration can send.
 * SMS, LMS, and MMS require `smsAppKey` and `smsSecretKey`;
 * ALIMTALK requires `alimtalkAppKey` and `alimtalkSecretKey`.
 */
export function resolveNhnMessageTypes(config: {
  smsAppKey?: unknown;
  smsSecretKey?: unknown;
  alimtalkAppKey?: unknown;
  alimtalkSecretKey?: unknown;
}): MessageType[] {
  const types: MessageType[] = [];
  if (canSendNhnAlimTalk(config)) {
    types.push("ALIMTALK");
  }
  if (canSendNhnSms(config)) {
    types.push("SMS", "LMS", "MMS");
  }
  return types;
}
