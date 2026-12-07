---
editUrl: false
next: false
prev: false
title: "IdempotencyRecord"
---

Defined in: [packages/messaging/src/idempotency/types.ts:18](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L18)

One keyed send, as an idempotency store keeps it. Times are epoch
milliseconds and every field is JSON-serializable, so a record fits a KV
value or a SQL row as is.

## Properties

### createdAt

> **createdAt**: `number`

Defined in: [packages/messaging/src/idempotency/types.ts:31](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L31)

***

### error?

> `optional` **error?**: `object`

Defined in: [packages/messaging/src/idempotency/types.ts:30](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L30)

Set when `state` is `outcome_unknown`.

#### code

> **code**: `string`

#### message

> **message**: `string`

***

### expiresAt

> **expiresAt**: `number`

Defined in: [packages/messaging/src/idempotency/types.ts:33](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L33)

The record is ignored, and may be dropped, from this time on.

***

### fingerprint

> **fingerprint**: `string`

Defined in: [packages/messaging/src/idempotency/types.ts:23](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L23)

SHA-256 of the request, to tell a retry from a different request.

***

### key

> **key**: `string`

Defined in: [packages/messaging/src/idempotency/types.ts:19](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L19)

***

### messageId

> **messageId**: `string`

Defined in: [packages/messaging/src/idempotency/types.ts:26](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L26)

The `messageId` of the first send, for delivery-status lookups.

***

### result?

> `optional` **result?**: `Omit`\<[`SendResult`](/en/api/core/src/interfaces/sendresult/), `"raw"`\>

Defined in: [packages/messaging/src/idempotency/types.ts:28](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L28)

Set when `state` is `succeeded`; `raw` is left out.

***

### state

> **state**: [`IdempotencyState`](/en/api/messaging/src/type-aliases/idempotencystate/)

Defined in: [packages/messaging/src/idempotency/types.ts:24](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L24)

***

### token

> **token**: `string`

Defined in: [packages/messaging/src/idempotency/types.ts:21](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L21)

Identifies the claim; settle and release act only on a matching token.
