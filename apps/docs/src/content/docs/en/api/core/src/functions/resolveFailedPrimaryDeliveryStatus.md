---
editUrl: false
next: false
prev: false
title: "resolveFailedPrimaryDeliveryStatus"
---

> **resolveFailedPrimaryDeliveryStatus**(`params`): `"PENDING"` \| `"FAILED"` \| `"DELIVERED"`

Defined in: [packages/core/src/types/delivery-status.ts:97](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/delivery-status.ts#L97)

Status of a message whose primary send failed, settled by its fallback:
the fallback's own status once it reported one, otherwise `PENDING` until
`graceMs` after `failedAt` and `FAILED` after that (at once when `graceMs`
is 0, omitted, or `failedAt` is unknown). Providers use it so every adapter
reports a failed-then-fallback message the same way.

## Parameters

### params

#### failedAt?

`Date`

#### fallback?

[`DeliveryFallbackResult`](/en/api/core/src/interfaces/deliveryfallbackresult/)

#### graceMs?

`number`

#### now?

`Date`

## Returns

`"PENDING"` \| `"FAILED"` \| `"DELIVERED"`
