---
editUrl: false
next: false
prev: false
title: "SenderNumberFiltersSchema"
---

> `const` **SenderNumberFiltersSchema**: `ZodMiniObject`\<\{ `category`: `ZodMiniOptional`\<`ZodMiniEnum`\<*typeof* [`SenderNumberCategory`](/en/api/channel/src/toolkit/enumerations/sendernumbercategory/)\>\>; `channelId`: `ZodMiniOptional`\<`ZodMiniString`\<`string`\>\>; `status`: `ZodMiniOptional`\<`ZodMiniEnum`\<*typeof* [`SenderNumberStatus`](/en/api/channel/src/toolkit/enumerations/sendernumberstatus/)\>\>; `verified`: `ZodMiniOptional`\<`ZodMiniBoolean`\<`boolean`\>\>; \}, `$strip`\>

Defined in: [packages/channel/src/types/channel.types.ts:249](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/types/channel.types.ts#L249)

Part of the experimental `@k-msg/channel/toolkit` reference implementation.

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::
