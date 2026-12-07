---
editUrl: false
next: false
prev: false
title: "DeliveryStatusResult"
---

Defined in: [packages/core/src/types/delivery-status.ts:117](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L117)

## Properties

### deliveredAt?

> `optional` **deliveredAt?**: `Date`

Defined in: [packages/core/src/types/delivery-status.ts:124](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L124)

***

### failedAt?

> `optional` **failedAt?**: `Date`

Defined in: [packages/core/src/types/delivery-status.ts:125](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L125)

***

### fallback?

> `optional` **fallback?**: [`DeliveryFallbackResult`](/en/api/core/src/interfaces/deliveryfallbackresult/)

Defined in: [packages/core/src/types/delivery-status.ts:131](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L131)

The provider's own fallback of this message, when it reported one. `status`
already accounts for it (see [resolveFailedPrimaryDeliveryStatus](/en/api/core/src/functions/resolvefailedprimarydeliverystatus/))
while `statusCode` keeps the primary send's code.

***

### providerId

> **providerId**: `string`

Defined in: [packages/core/src/types/delivery-status.ts:118](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L118)

***

### providerMessageId

> **providerMessageId**: `string`

Defined in: [packages/core/src/types/delivery-status.ts:119](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L119)

***

### raw?

> `optional` **raw?**: `unknown`

Defined in: [packages/core/src/types/delivery-status.ts:132](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L132)

***

### sentAt?

> `optional` **sentAt?**: `Date`

Defined in: [packages/core/src/types/delivery-status.ts:123](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L123)

***

### status

> **status**: [`DeliveryStatus`](/en/api/core/src/type-aliases/deliverystatus/)

Defined in: [packages/core/src/types/delivery-status.ts:120](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L120)

***

### statusCode?

> `optional` **statusCode?**: `string`

Defined in: [packages/core/src/types/delivery-status.ts:121](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L121)

***

### statusMessage?

> `optional` **statusMessage?**: `string`

Defined in: [packages/core/src/types/delivery-status.ts:122](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L122)
