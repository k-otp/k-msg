---
npm/@k-msg/core: minor
npm/@k-msg/provider: minor
---

Delivery status lookups now report a provider's own fallback of the queried message. `DeliveryStatusResult` has an optional `fallback` (`status` `DELIVERED` or `FAILED`, the provider's `statusCode` and `statusMessage`), `DeliveryStatusQuery` takes an optional `fallbackGraceMs`, and `@k-msg/core` exports `resolveFailedPrimaryDeliveryStatus`, the rule every provider uses to settle a failed primary send by its fallback.

**Behavior change (pre-1.0 minor):** IWINV `getDeliveryStatus` for `ALIMTALK` reads `resendStatus`. A failed AlimTalk whose fallback SMS/LMS was delivered is now `DELIVERED` (with `deliveredAt`) instead of `FAILED`; `statusCode` keeps the AlimTalk code, such as `3019`. A failed fallback stays `FAILED`. Pass `fallbackGraceMs` to keep a failed AlimTalk `PENDING` while its fallback has not reported. SOLAPI sends its fallback as a separate message and does not fill `fallback`.
