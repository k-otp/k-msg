---
editUrl: false
next: false
prev: false
title: "SenderNumberCreateRequestSchema"
---

> `const` **SenderNumberCreateRequestSchema**: `ZodMiniObject`\<\{ `businessInfo`: `ZodMiniOptional`\<`ZodMiniObject`\<\{ `businessName`: `ZodMiniString`\<`string`\>; `businessRegistrationNumber`: `ZodMiniString`\<`string`\>; `contactEmail`: `ZodMiniEmail`; `contactPerson`: `ZodMiniString`\<`string`\>; \}, `$strip`\>\>; `category`: `ZodMiniEnum`\<*typeof* [`SenderNumberCategory`](/en/api/channel/src/toolkit/enumerations/sendernumbercategory/)\>; `phoneNumber`: `ZodMiniString`\<`string`\>; \}, `$strip`\>

Defined in: [packages/channel/src/types/channel.types.ts:225](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/types/channel.types.ts#L225)

Part of the experimental `@k-msg/channel/toolkit` reference implementation.

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::
