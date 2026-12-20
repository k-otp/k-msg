---
editUrl: false
next: false
prev: false
title: "ChannelMetadata"
---

Defined in: [packages/channel/src/types/channel.types.ts:104](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/types/channel.types.ts#L104)

Part of the experimental `@k-msg/channel/toolkit` reference implementation.

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

## Properties

### businessInfo?

> `optional` **businessInfo?**: `object`

Defined in: [packages/channel/src/types/channel.types.ts:105](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/types/channel.types.ts#L105)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### category

> **category**: `string`

#### contactEmail

> **contactEmail**: `string`

#### contactPerson

> **contactPerson**: `string`

#### contactPhone

> **contactPhone**: `string`

#### name

> **name**: `string`

#### registrationNumber

> **registrationNumber**: `string`

***

### features

> **features**: `object`

Defined in: [packages/channel/src/types/channel.types.ts:124](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/types/channel.types.ts#L124)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### maxButtonCount

> **maxButtonCount**: `number`

#### supportsBulkSending

> **supportsBulkSending**: `boolean`

#### supportsButtons

> **supportsButtons**: `boolean`

#### supportsScheduling

> **supportsScheduling**: `boolean`

***

### kakaoInfo?

> `optional` **kakaoInfo?**: `object`

Defined in: [packages/channel/src/types/channel.types.ts:113](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/types/channel.types.ts#L113)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### brandName

> **brandName**: `string`

#### description?

> `optional` **description?**: `string`

#### logoUrl?

> `optional` **logoUrl?**: `string`

#### plusFriendId

> **plusFriendId**: `string`

***

### limits

> **limits**: `object`

Defined in: [packages/channel/src/types/channel.types.ts:119](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/types/channel.types.ts#L119)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### dailyMessageLimit

> **dailyMessageLimit**: `number`

#### monthlyMessageLimit

> **monthlyMessageLimit**: `number`

#### rateLimit

> **rateLimit**: `number`
