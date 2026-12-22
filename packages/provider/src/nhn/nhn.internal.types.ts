export type NhnSmsMessageType = "SMS" | "LMS" | "MMS";

export interface NormalizedNhnConfig {
  smsAppKey?: string;
  smsSecretKey?: string;
  alimtalkAppKey?: string;
  alimtalkSecretKey?: string;
  defaultFrom?: string;
  senderKey?: string;
  createUser: string;
  smsBaseUrl: string;
  alimtalkBaseUrl: string;
  debug: boolean;
}

export interface NhnApiHeader {
  isSuccessful?: boolean;
  resultCode?: number | string;
  resultMessage?: string;
}

export type NhnImageInput =
  | {
      bytes: Uint8Array;
      filename?: string;
      contentType?: string;
    }
  | {
      blob: Blob;
      filename?: string;
      contentType?: string;
    };
