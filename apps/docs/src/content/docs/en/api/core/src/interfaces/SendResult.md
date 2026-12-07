---
editUrl: false
next: false
prev: false
title: "SendResult"
---

Defined in: [packages/core/src/types/message.ts:388](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/message.ts#L388)

Result of a message send operation.
Returned by Provider.send() and KMsg.send().

## Properties

### messageId

> **messageId**: `string`

Defined in: [packages/core/src/types/message.ts:392](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/message.ts#L392)

Correlation id (equals the request `messageId`).

***

### providerId

> **providerId**: `string`

Defined in: [packages/core/src/types/message.ts:396](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/message.ts#L396)

Identifier of the provider that handled this message.

***

### providerMessageId?

> `optional` **providerMessageId?**: `string`

Defined in: [packages/core/src/types/message.ts:400](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/message.ts#L400)

Provider-specific message identifier for tracking.

***

### raw?

> `optional` **raw?**: `unknown`

Defined in: [packages/core/src/types/message.ts:420](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/message.ts#L420)

Raw provider response for debugging (provider-specific shape).

***

### status

> **status**: [`MessageStatus`](/en/api/core/src/type-aliases/messagestatus/)

Defined in: [packages/core/src/types/message.ts:404](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/message.ts#L404)

Current delivery status of the message.

***

### to

> **to**: `string`

Defined in: [packages/core/src/types/message.ts:412](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/message.ts#L412)

Recipient phone number.

***

### type

> **type**: [`MessageType`](/en/api/core/src/type-aliases/messagetype/)

Defined in: [packages/core/src/types/message.ts:408](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/message.ts#L408)

The message type that was sent.

***

### warnings?

> `optional` **warnings?**: [`SendWarning`](/en/api/core/src/interfaces/sendwarning/)[]

Defined in: [packages/core/src/types/message.ts:416](https://github.com/k-otp/k-msg/blob/main/packages/core/src/types/message.ts#L416)

Non-fatal warnings (e.g., failover partially applied).
