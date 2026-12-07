---
editUrl: false
next: false
prev: false
title: "KMsgIdempotencyConfig"
---

Defined in: [packages/messaging/src/idempotency/types.ts:74](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L74)

## Properties

### onUnknownOutcome?

> `optional` **onUnknownOutcome?**: [`IdempotencyUnknownOutcomePolicy`](/en/api/messaging/src/type-aliases/idempotencyunknownoutcomepolicy/)

Defined in: [packages/messaging/src/idempotency/types.ts:79](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L79)

Defaults to `"hold"`.

***

### store

> **store**: [`IdempotencyStore`](/en/api/messaging/src/interfaces/idempotencystore/)

Defined in: [packages/messaging/src/idempotency/types.ts:75](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L75)

***

### ttlMs?

> `optional` **ttlMs?**: `number`

Defined in: [packages/messaging/src/idempotency/types.ts:77](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L77)

How long a key is remembered. Defaults to 24 hours.
