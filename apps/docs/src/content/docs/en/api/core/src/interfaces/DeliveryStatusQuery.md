---
editUrl: false
next: false
prev: false
title: "DeliveryStatusQuery"
---

Defined in: [packages/core/src/types/delivery-status.ts:62](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L62)

## Properties

### fallbackGraceMs?

> `optional` **fallbackGraceMs?**: `number`

Defined in: [packages/core/src/types/delivery-status.ts:75](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L75)

For a message sent with a provider-side fallback (for example SMS after a
failed AlimTalk): how long after the primary send failed a missing
fallback result still reads as `PENDING` instead of `FAILED`, so a poller
does not settle a failure the fallback may still overturn. Omitted or `0`
reports the failure at once. See [resolveFailedPrimaryDeliveryStatus](/en/api/core/src/functions/resolvefailedprimarydeliverystatus/).

***

### providerMessageId

> **providerMessageId**: `string`

Defined in: [packages/core/src/types/delivery-status.ts:63](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L63)

***

### requestedAt

> **requestedAt**: `Date`

Defined in: [packages/core/src/types/delivery-status.ts:66](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L66)

***

### scheduledAt?

> `optional` **scheduledAt?**: `Date`

Defined in: [packages/core/src/types/delivery-status.ts:67](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L67)

***

### to

> **to**: `string`

Defined in: [packages/core/src/types/delivery-status.ts:65](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L65)

***

### type

> **type**: [`MessageType`](/en/api/core/src/type-aliases/messagetype/)

Defined in: [packages/core/src/types/delivery-status.ts:64](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L64)
