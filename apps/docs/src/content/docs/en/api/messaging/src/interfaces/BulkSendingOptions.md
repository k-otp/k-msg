---
editUrl: false
next: false
prev: false
title: "BulkSendingOptions"
---

Defined in: [packages/messaging/src/types/message.runtime.ts:85](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.runtime.ts#L85)

## Extends

- [`SendingOptions`](/en/api/messaging/src/type-aliases/sendingoptions/)

## Properties

### batchDelay?

> `optional` **batchDelay?**: `number`

Defined in: [packages/messaging/src/types/message.runtime.ts:89](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.runtime.ts#L89)

***

### batchSize?

> `optional` **batchSize?**: `number`

Defined in: [packages/messaging/src/types/message.runtime.ts:88](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.runtime.ts#L88)

***

### deduplication?

> `optional` **deduplication?**: `object`

Defined in: [packages/messaging/src/types/message.schema.ts:49](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.schema.ts#L49)

#### enabled

> **enabled**: `boolean`

#### window

> **window**: `number`

#### Inherited from

`SendingOptions.deduplication`

***

### failover?

> `optional` **failover?**: `object`

Defined in: [packages/messaging/src/types/message.schema.ts:41](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.schema.ts#L41)

#### enabled

> **enabled**: `boolean`

#### fallbackChannel?

> `optional` **fallbackChannel?**: `"sms"` \| `"lms"`

#### fallbackContent?

> `optional` **fallbackContent?**: `string`

#### fallbackTitle?

> `optional` **fallbackTitle?**: `string`

#### Inherited from

`SendingOptions.failover`

***

### from?

> `optional` **from?**: `string`

Defined in: [packages/messaging/src/types/message.runtime.ts:86](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.runtime.ts#L86)

***

### maxConcurrency?

> `optional` **maxConcurrency?**: `number`

Defined in: [packages/messaging/src/types/message.runtime.ts:90](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.runtime.ts#L90)

***

### priority?

> `optional` **priority?**: `"high"` \| `"low"` \| `"normal"`

Defined in: [packages/messaging/src/types/message.schema.ts:39](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.schema.ts#L39)

#### Inherited from

`SendingOptions.priority`

***

### retryOptions?

> `optional` **retryOptions?**: `Partial`\<[`RetryOptions`](/en/api/core/src/interfaces/retryoptions/)\>

Defined in: [packages/messaging/src/types/message.runtime.ts:91](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.runtime.ts#L91)

***

### senderNumber?

> `optional` **senderNumber?**: `string`

Defined in: [packages/messaging/src/types/message.runtime.ts:87](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.runtime.ts#L87)

***

### tracking?

> `optional` **tracking?**: `object`

Defined in: [packages/messaging/src/types/message.schema.ts:55](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.schema.ts#L55)

#### enabled

> **enabled**: `boolean`

#### webhookUrl?

> `optional` **webhookUrl?**: `string`

#### Inherited from

`SendingOptions.tracking`

***

### ttl?

> `optional` **ttl?**: `number`

Defined in: [packages/messaging/src/types/message.schema.ts:40](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.schema.ts#L40)

#### Inherited from

`SendingOptions.ttl`
