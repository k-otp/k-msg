import { readRuntimeEnv } from "@k-msg/core";
import {
  NHN_ALIMTALK_BASE_URL,
  NHN_DEFAULT_CREATE_USER,
  NHN_SMS_BASE_URL,
} from "./nhn.constants.js";
import type { NormalizedNhnConfig } from "./nhn.internal.types.js";
import type { NhnConfig } from "./types/nhn.js";

function trimOptional(value: string | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

export function normalizeNhnConfig(config: NhnConfig): NormalizedNhnConfig {
  return {
    smsAppKey: trimOptional(config.smsAppKey),
    smsSecretKey: trimOptional(config.smsSecretKey),
    alimtalkAppKey: trimOptional(config.alimtalkAppKey),
    alimtalkSecretKey: trimOptional(config.alimtalkSecretKey),
    defaultFrom: trimOptional(config.defaultFrom),
    senderKey: trimOptional(config.senderKey),
    createUser: trimOptional(config.createUser) ?? NHN_DEFAULT_CREATE_USER,
    smsBaseUrl: stripTrailingSlash(
      trimOptional(config.smsBaseUrl) ?? NHN_SMS_BASE_URL,
    ),
    alimtalkBaseUrl: stripTrailingSlash(
      trimOptional(config.alimtalkBaseUrl) ?? NHN_ALIMTALK_BASE_URL,
    ),
    debug: config.debug === true,
  };
}

export function resolveDefaultNhnConfig(): NhnConfig {
  return {
    smsAppKey: readRuntimeEnv("NHN_SMS_APP_KEY"),
    smsSecretKey: readRuntimeEnv("NHN_SMS_SECRET_KEY"),
    alimtalkAppKey: readRuntimeEnv("NHN_ALIMTALK_APP_KEY"),
    alimtalkSecretKey: readRuntimeEnv("NHN_ALIMTALK_SECRET_KEY"),
    defaultFrom: readRuntimeEnv("NHN_DEFAULT_FROM"),
    senderKey: readRuntimeEnv("NHN_SENDER_KEY"),
    smsBaseUrl: readRuntimeEnv("NHN_SMS_BASE_URL"),
    alimtalkBaseUrl: readRuntimeEnv("NHN_ALIMTALK_BASE_URL"),
    debug: readRuntimeEnv("NODE_ENV") === "development",
  };
}
