---
editUrl: false
next: false
prev: false
title: "KakaoChannelManager"
---

Defined in: [packages/channel/src/toolkit/kakao/channel.ts:13](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/channel.ts#L13)

Manages Kakao channel records. State is kept in memory and lost on restart: this is a reference implementation for tests, demos and admin tooling, not a production store.

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

## Constructors

### Constructor

> **new KakaoChannelManager**(): `KakaoChannelManager`

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Returns

`KakaoChannelManager`

## Methods

### checkChannelHealth()

> **checkChannelHealth**(`channelId`): `Promise`\<\{ `isHealthy`: `boolean`; `issues`: `string`[]; `recommendations`: `string`[]; \}\>

Defined in: [packages/channel/src/toolkit/kakao/channel.ts:173](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/channel.ts#L173)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

#### Returns

`Promise`\<\{ `isHealthy`: `boolean`; `issues`: `string`[]; `recommendations`: `string`[]; \}\>

***

### createChannel()

> **createChannel**(`request`): `Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)\>

Defined in: [packages/channel/src/toolkit/kakao/channel.ts:16](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/channel.ts#L16)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### request

###### businessInfo?

\{ `category`: `string`; `contactEmail`: `string`; `contactPerson`: `string`; `contactPhone`: `string`; `name`: `string`; `registrationNumber`: `string`; \} = `...`

###### businessInfo.category

`string` = `...`

###### businessInfo.contactEmail

`string` = `...`

###### businessInfo.contactPerson

`string` = `...`

###### businessInfo.contactPhone

`string` = `...`

###### businessInfo.name

`string` = `...`

###### businessInfo.registrationNumber

`string` = `...`

###### kakaoInfo?

\{ `brandName`: `string`; `description?`: `string`; `logoUrl?`: `string`; `plusFriendId`: `string`; \} = `...`

###### kakaoInfo.brandName

`string` = `...`

###### kakaoInfo.description?

`string` = `...`

###### kakaoInfo.logoUrl?

`string` = `...`

###### kakaoInfo.plusFriendId

`string` = `...`

###### name

`string` = `...`

###### profileKey

`string` = `...`

###### provider

`string` = `...`

###### type

[`ChannelType`](/en/api/channel/src/toolkit/enumerations/channeltype/) = `...`

#### Returns

`Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)\>

***

### deleteChannel()

> **deleteChannel**(`channelId`): `Promise`\<`boolean`\>

Defined in: [packages/channel/src/toolkit/kakao/channel.ts:109](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/channel.ts#L109)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

#### Returns

`Promise`\<`boolean`\>

***

### getChannel()

> **getChannel**(`channelId`): `Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/) \| `null`\>

Defined in: [packages/channel/src/toolkit/kakao/channel.ts:82](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/channel.ts#L82)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

#### Returns

`Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/) \| `null`\>

***

### listChannels()

> **listChannels**(`filters?`): `Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)[]\>

Defined in: [packages/channel/src/toolkit/kakao/channel.ts:122](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/channel.ts#L122)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### filters?

###### status?

[`ChannelStatus`](/en/api/channel/src/toolkit/enumerations/channelstatus/)

###### type?

[`ChannelType`](/en/api/channel/src/toolkit/enumerations/channeltype/)

#### Returns

`Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)[]\>

***

### reactivateChannel()

> **reactivateChannel**(`channelId`): `Promise`\<`void`\>

Defined in: [packages/channel/src/toolkit/kakao/channel.ts:159](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/channel.ts#L159)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

#### Returns

`Promise`\<`void`\>

***

### suspendChannel()

> **suspendChannel**(`channelId`, `reason`): `Promise`\<`void`\>

Defined in: [packages/channel/src/toolkit/kakao/channel.ts:145](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/channel.ts#L145)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

##### reason

`string`

#### Returns

`Promise`\<`void`\>

***

### updateChannel()

> **updateChannel**(`channelId`, `updates`): `Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)\>

Defined in: [packages/channel/src/toolkit/kakao/channel.ts:86](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/channel.ts#L86)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

##### updates

`Partial`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)\>

#### Returns

`Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)\>
