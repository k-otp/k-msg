---
npm/@k-msg/provider: minor
npm/@k-msg/cli: minor
---

Add the NHN Cloud Notification provider (`NhnProvider`, `@k-msg/provider/nhn`) supporting SMS, LMS, MMS (SMS API v3.0) and KakaoTalk AlimTalk (KakaoTalk Bizmessage API v2.3).

- **Separate product credentials:** configure `smsAppKey`/`smsSecretKey` for SMS/LMS/MMS, `alimtalkAppKey`/`alimtalkSecretKey` for AlimTalk, or both together; `supportedTypes` reflects the configured credentials.
- **AlimTalk:** maps `variables` directly to `templateParameter`, maps `failover` natively to `resendParameter`, and sends `X-NC-API-IDEMPOTENCY-KEY` when `idempotencyKey` is provided. Deprecated FriendTalk is omitted.
- **MMS & EUC-KR:** uploads JPEG attachments (up to 300 KB) via `attachfile/binaryUpload` and validates EUC-KR byte limits and unsupported 4-byte Unicode characters before sending.
- **Delivery status & errors:** implements `getDeliveryStatus()` via `requestId:recipientSeq` (including AlimTalk fallback status `RSC04`/`RSC05`), detects HTTP 200 error payloads (`header.isSuccessful === false` and non-zero per-recipient `resultCode`), and redacts phone numbers in error text.
- **CLI & onboarding:** registers `nhn` in config fields, onboarding spec, CLI provider registry, setup checklist, and generated config JSON schemas.
