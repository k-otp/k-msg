# NHN Cloud Notification Provider

Provider adapter for [NHN Cloud Notification](https://www.nhncloud.com/kr/service/notification):

- **SMS API v3.0** (`SMS`, `LMS`, `MMS`): https://docs.nhncloud.com/en/Notification/SMS/en/api-guide/
- **KakaoTalk Bizmessage API v2.3** (`ALIMTALK`): https://docs.nhncloud.com/ko/Notification/KakaoTalk%20Bizmessage/ko/alimtalk-api-guide/

> FriendTalk was sunset on 2025-12-31 and is not supported.

## Configuration

NHN Cloud issues separate `AppKey` and `X-Secret-Key` credentials for the SMS product and the KakaoTalk Bizmessage product. You can configure either pair alone (SMS-only or AlimTalk-only) or both together; `provider.supportedTypes` reflects the configured products.

```ts
import { NhnProvider } from "@k-msg/provider/nhn";

const provider = new NhnProvider({
  smsAppKey: process.env.NHN_SMS_APP_KEY,
  smsSecretKey: process.env.NHN_SMS_SECRET_KEY,
  alimtalkAppKey: process.env.NHN_ALIMTALK_APP_KEY,
  alimtalkSecretKey: process.env.NHN_ALIMTALK_SECRET_KEY,
  defaultFrom: "01000000000",
  senderKey: process.env.NHN_SENDER_KEY,
});
```

## Usage (Recommended: with KMsg)

```ts
import { KMsg } from "@k-msg/messaging";
import { NhnProvider } from "@k-msg/provider/nhn";

const kmsg = new KMsg({
  providers: [
    new NhnProvider({
      smsAppKey: process.env.NHN_SMS_APP_KEY,
      smsSecretKey: process.env.NHN_SMS_SECRET_KEY,
      alimtalkAppKey: process.env.NHN_ALIMTALK_APP_KEY,
      alimtalkSecretKey: process.env.NHN_ALIMTALK_SECRET_KEY,
      defaultFrom: "01000000000",
      senderKey: process.env.NHN_SENDER_KEY,
    }),
  ],
  routing: { defaultProviderId: "nhn" },
});

const sms = await kmsg.send({
  to: "01012345678",
  text: "Hello from NHN Cloud",
});
if (sms.isFailure) throw sms.error;

const alimtalk = await kmsg.send({
  type: "ALIMTALK",
  to: "01012345678",
  templateId: "YOUR_TEMPLATE_CODE",
  variables: { name: "Jane" },
  failover: {
    enabled: true,
    fallbackChannel: "sms",
    fallbackContent: "Fallback SMS content",
  },
});
if (alimtalk.isFailure) throw alimtalk.error;
```

## Type-Specific Notes

- **International sends**: SMS can be sent abroad with `options.country`. NHN Cloud does not send LMS/MMS internationally, so international LMS/MMS recipients fail with `INVALID_REQUEST` before any request (including the MMS image upload).
- **SMS / LMS**: NHN Cloud encodes SMS/LMS/MMS payloads in EUC-KR. Standard limits are 90 bytes for SMS body, 40 bytes for LMS/MMS title, and 2,000 bytes for LMS/MMS body. Emojis and other 4-byte Unicode characters are rejected with `INVALID_REQUEST` before sending.
- **MMS**: Pass JPEG (`.jpg` / `.jpeg`, up to 300 KB) image bytes or a `Blob` via `options.media.image` (uploaded via `attachfile/binaryUpload`), or supply pre-uploaded IDs via `providerOptions.attachFileIdList`.
- **ALIMTALK**: `variables` map directly to NHN Cloud's `templateParameter` object (`#{name}` keys). `failover` maps natively to `resendParameter`: `failover.enabled: false` sends `isResend: false`, `enabled: true` or omitted `enabled` with fallback fields sends `isResend: true`, and omitted `enabled` without fallback fields leaves NHN Cloud's console default in place. When `idempotencyKey` is provided, it is sent as `X-NC-API-IDEMPOTENCY-KEY` (NHN Cloud rejects duplicate keys for 10 minutes).
- **Delivery Status**: `send()` encodes `providerMessageId` as `${requestId}:${recipientSeq}`. `getDeliveryStatus()` queries `GET /sender/sms/{requestId}?recipientSeq=...`, `GET /sender/mms/{requestId}?recipientSeq=...`, or `GET /messages/{requestId}/{recipientSeq}`, and maps AlimTalk fallback states (`RSC04` / `RSC05`) to `DeliveryStatusResult.fallback`.

## Error Mapping

NHN Cloud may return HTTP `200` with `header.isSuccessful === false` or a non-zero per-recipient `resultCode`. Both cases are detected and mapped to `KMsgErrorCode` (`AUTHENTICATION_FAILED`, `INVALID_REQUEST`, `TEMPLATE_NOT_FOUND`, `INSUFFICIENT_BALANCE`, `RATE_LIMIT_EXCEEDED`, `NETWORK_ERROR`, or `PROVIDER_ERROR`) with phone numbers redacted from error text.
