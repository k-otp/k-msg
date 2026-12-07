---
editUrl: false
next: false
prev: false
title: "RetryAfterPolicy"
---

Defined in: [packages/core/src/errors.ts:111](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L111)

## Properties

### byCode?

> `optional` **byCode?**: `Readonly`\<`Record`\<`string`, `number`\>\>

Defined in: [packages/core/src/errors.ts:115](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L115)

Delays keyed by provider error code or canonical KMsgErrorCode.

***

### byStatus?

> `optional` **byStatus?**: `Readonly`\<`Record`\<`string`, `number`\>\>

Defined in: [packages/core/src/errors.ts:117](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L117)

Delays keyed by normalized HTTP status.

***

### defaultMs?

> `optional` **defaultMs?**: `number`

Defined in: [packages/core/src/errors.ts:113](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L113)

Fallback delay when no code or status mapping matches.
