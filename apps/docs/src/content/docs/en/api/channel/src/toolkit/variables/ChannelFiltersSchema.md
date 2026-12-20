---
editUrl: false
next: false
prev: false
title: "ChannelFiltersSchema"
---

> `const` **ChannelFiltersSchema**: `ZodMiniObject`\<\{ `createdAfter`: `ZodMiniOptional`\<`ZodMiniDate`\<`Date`\>\>; `createdBefore`: `ZodMiniOptional`\<`ZodMiniDate`\<`Date`\>\>; `provider`: `ZodMiniOptional`\<`ZodMiniString`\<`string`\>\>; `status`: `ZodMiniOptional`\<`ZodMiniEnum`\<*typeof* [`ChannelStatus`](/en/api/channel/src/toolkit/enumerations/channelstatus/)\>\>; `type`: `ZodMiniOptional`\<`ZodMiniEnum`\<*typeof* [`ChannelType`](/en/api/channel/src/toolkit/enumerations/channeltype/)\>\>; \}, `$strip`\>

Defined in: [packages/channel/src/types/channel.types.ts:236](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/types/channel.types.ts#L236)

Part of the experimental `@k-msg/channel/toolkit` reference implementation.

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::
