---
editUrl: false
next: false
prev: false
title: "DeliveryFallbackResult"
---

Defined in: [packages/core/src/types/delivery-status.ts:83](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L83)

Outcome of the provider's own fallback of the queried message, such as the
SMS a provider resends after an AlimTalk failed. Only the provider's
terminal fallback result is reported; a fallback still running is absent.

## Properties

### status

> **status**: `"FAILED"` \| `"DELIVERED"`

Defined in: [packages/core/src/types/delivery-status.ts:84](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L84)

***

### statusCode?

> `optional` **statusCode?**: `string`

Defined in: [packages/core/src/types/delivery-status.ts:86](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L86)

The provider's fallback result code, as reported.

***

### statusMessage?

> `optional` **statusMessage?**: `string`

Defined in: [packages/core/src/types/delivery-status.ts:87](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L87)
