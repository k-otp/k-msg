/**
 * Configuration options for the NHN Cloud Notification provider.
 *
 * NHN Cloud exposes SMS and KakaoTalk Bizmessage (AlimTalk) as separate
 * products, each with its own AppKey and Secret Key. Configure either pair
 * alone for single-channel usage, or both pairs together for multi-channel
 * SMS/LMS/MMS + AlimTalk usage.
 */
export interface NhnConfig {
  /**
   * NHN Cloud SMS service AppKey (path parameter for SMS API v3.0).
   * Required together with `smsSecretKey` to enable SMS, LMS, and MMS.
   */
  smsAppKey?: string;
  /**
   * NHN Cloud SMS service Secret Key (`X-Secret-Key` header for SMS API v3.0).
   * Required together with `smsAppKey` to enable SMS, LMS, and MMS.
   */
  smsSecretKey?: string;
  /**
   * NHN Cloud KakaoTalk Bizmessage AppKey (path parameter for AlimTalk API v2.3).
   * Required together with `alimtalkSecretKey` to enable ALIMTALK.
   */
  alimtalkAppKey?: string;
  /**
   * NHN Cloud KakaoTalk Bizmessage Secret Key (`X-Secret-Key` header for AlimTalk API v2.3).
   * Required together with `alimtalkAppKey` to enable ALIMTALK.
   */
  alimtalkSecretKey?: string;
  /**
   * Default registered sender phone number used as `sendNo` for SMS/LMS/MMS
   * and `resendSendNo` for AlimTalk fallback when `options.from` is omitted.
   */
  defaultFrom?: string;
  /**
   * Default KakaoTalk Bizmessage sender key (40-character key registered in the
   * NHN Cloud console) used when `options.kakao.profileId` is omitted.
   */
  senderKey?: string;
  /**
   * Default `createUser` identifier sent when uploading MMS binary attachments.
   * @default "k-msg"
   */
  createUser?: string;
  /**
   * Override the NHN Cloud SMS API base URL.
   * @default "https://sms.api.nhncloudservice.com"
   */
  smsBaseUrl?: string;
  /**
   * Override the NHN Cloud KakaoTalk Bizmessage API base URL.
   * @default "https://kakaotalk-bizmessage.api.nhncloudservice.com"
   */
  alimtalkBaseUrl?: string;
  /**
   * Enable debug logging.
   */
  debug?: boolean;
}
