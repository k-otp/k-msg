---
editUrl: false
next: false
prev: false
title: "ChannelService"
---

Defined in: [packages/channel/src/toolkit/services/channel.service.ts:18](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/services/channel.service.ts#L18)

Stores channel configs and their sender numbers. State is kept in memory and lost on restart: this is a reference implementation for tests, demos and admin tooling, not a production store.

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

## Constructors

### Constructor

> **new ChannelService**(): `ChannelService`

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Returns

`ChannelService`

## Methods

### addSenderNumber()

> **addSenderNumber**(`channelId`, `phoneNumber`, `name?`): `Promise`\<`ServiceSenderNumber`\>

Defined in: [packages/channel/src/toolkit/services/channel.service.ts:80](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/services/channel.service.ts#L80)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

##### phoneNumber

`string`

##### name?

`string`

#### Returns

`Promise`\<`ServiceSenderNumber`\>

***

### createChannel()

> **createChannel**(`channel`): `Promise`\<[`ChannelConfig`](/en/api/channel/src/toolkit/interfaces/channelconfig/)\>

Defined in: [packages/channel/src/toolkit/services/channel.service.ts:22](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/services/channel.service.ts#L22)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channel

`Omit`\<[`ChannelConfig`](/en/api/channel/src/toolkit/interfaces/channelconfig/), `"id"` \| `"createdAt"` \| `"updatedAt"`\>

#### Returns

`Promise`\<[`ChannelConfig`](/en/api/channel/src/toolkit/interfaces/channelconfig/)\>

***

### deleteChannel()

> **deleteChannel**(`channelId`): `Promise`\<`void`\>

Defined in: [packages/channel/src/toolkit/services/channel.service.ts:69](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/services/channel.service.ts#L69)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

#### Returns

`Promise`\<`void`\>

***

### getChannel()

> **getChannel**(`channelId`): `Promise`\<[`ChannelConfig`](/en/api/channel/src/toolkit/interfaces/channelconfig/) \| `null`\>

Defined in: [packages/channel/src/toolkit/services/channel.service.ts:36](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/services/channel.service.ts#L36)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

#### Returns

`Promise`\<[`ChannelConfig`](/en/api/channel/src/toolkit/interfaces/channelconfig/) \| `null`\>

***

### getSenderNumbers()

> **getSenderNumbers**(`channelId?`): `Promise`\<`ServiceSenderNumber`[]\>

Defined in: [packages/channel/src/toolkit/services/channel.service.ts:101](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/services/channel.service.ts#L101)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId?

`string`

#### Returns

`Promise`\<`ServiceSenderNumber`[]\>

***

### listChannels()

> **listChannels**(`providerId?`): `Promise`\<[`ChannelConfig`](/en/api/channel/src/toolkit/interfaces/channelconfig/)[]\>

Defined in: [packages/channel/src/toolkit/services/channel.service.ts:40](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/services/channel.service.ts#L40)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### providerId?

`string`

#### Returns

`Promise`\<[`ChannelConfig`](/en/api/channel/src/toolkit/interfaces/channelconfig/)[]\>

***

### updateChannel()

> **updateChannel**(`channelId`, `updates`): `Promise`\<[`ChannelConfig`](/en/api/channel/src/toolkit/interfaces/channelconfig/)\>

Defined in: [packages/channel/src/toolkit/services/channel.service.ts:50](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/services/channel.service.ts#L50)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

##### updates

`Partial`\<[`ChannelConfig`](/en/api/channel/src/toolkit/interfaces/channelconfig/)\>

#### Returns

`Promise`\<[`ChannelConfig`](/en/api/channel/src/toolkit/interfaces/channelconfig/)\>
