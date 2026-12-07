---
editUrl: false
next: false
prev: false
title: "ErrorRetryPolicy"
---

Defined in: [packages/core/src/errors.ts:130](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L130)

## Properties

### classifyByMessage?

> `optional` **classifyByMessage?**: (`message`) => [`ProviderRetryHint`](/en/api/core/src/type-aliases/providerretryhint/) \| `undefined`

Defined in: [packages/core/src/errors.ts:138](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L138)

#### Parameters

##### message

`string`

#### Returns

[`ProviderRetryHint`](/en/api/core/src/type-aliases/providerretryhint/) \| `undefined`

***

### classifyByStatusCode?

> `optional` **classifyByStatusCode?**: (`status`) => [`ProviderRetryHint`](/en/api/core/src/type-aliases/providerretryhint/)

Defined in: [packages/core/src/errors.ts:137](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L137)

#### Parameters

##### status

`number`

#### Returns

[`ProviderRetryHint`](/en/api/core/src/type-aliases/providerretryhint/)

***

### fallback?

> `optional` **fallback?**: [`ProviderRetryHint`](/en/api/core/src/type-aliases/providerretryhint/)

Defined in: [packages/core/src/errors.ts:142](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L142)

Optional override for retry hint inference.

***

### nonRetryableCodes?

> `optional` **nonRetryableCodes?**: readonly [`KMsgErrorCode`](/en/api/core/src/enumerations/kmsgerrorcode/)[]

Defined in: [packages/core/src/errors.ts:132](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L132)

***

### nonRetryableStatuses?

> `optional` **nonRetryableStatuses?**: readonly `string`[]

Defined in: [packages/core/src/errors.ts:136](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L136)

Explicit non-retryable HTTP statuses; wins on conflicts.

***

### retryableCodes?

> `optional` **retryableCodes?**: readonly [`KMsgErrorCode`](/en/api/core/src/enumerations/kmsgerrorcode/)[]

Defined in: [packages/core/src/errors.ts:131](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L131)

***

### retryableStatuses?

> `optional` **retryableStatuses?**: readonly `string`[]

Defined in: [packages/core/src/errors.ts:134](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L134)

Explicit retryable HTTP statuses, normalized case-insensitively.

***

### retryAfterMs?

> `optional` **retryAfterMs?**: [`RetryAfterPolicy`](/en/api/core/src/interfaces/retryafterpolicy/) \| ((`error`) => `number` \| `undefined`)

Defined in: [packages/core/src/errors.ts:146](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L146)

Optional custom retry delay resolver or declarative mapping.
