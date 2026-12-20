---
editUrl: false
next: false
prev: false
title: "ChannelCRUD"
---

Defined in: [packages/channel/src/toolkit/management/crud.ts:92](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L92)

Creates, lists, updates and deletes channels and sender numbers, with an audit log. State is kept in memory and lost on restart: this is a reference implementation for tests, demos and admin tooling, not a production store.

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

## Extends

- `EventEmitter`

## Constructors

### Constructor

> **new ChannelCRUD**(`options?`): `ChannelCRUD`

Defined in: [packages/channel/src/toolkit/management/crud.ts:108](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L108)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### options?

`Partial`\<[`ChannelCRUDOptions`](/en/api/channel/src/toolkit/interfaces/channelcrudoptions/)\> = `{}`

#### Returns

`ChannelCRUD`

#### Overrides

`EventEmitter.constructor`

## Methods

### addListener()

> **addListener**(`eventName`, `listener`): `this`

Defined in: [packages/channel/src/toolkit/shared/event-emitter.ts:16](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/shared/event-emitter.ts#L16)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### eventName

`string`

##### listener

`Listener`

#### Returns

`this`

#### Inherited from

`EventEmitter.addListener`

***

### cleanup()

> **cleanup**(): `object`

Defined in: [packages/channel/src/toolkit/management/crud.ts:671](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L671)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Returns

`object`

##### deletedChannels

> **deletedChannels**: `number`

##### expiredAuditLogs

> **expiredAuditLogs**: `number`

***

### createChannel()

> **createChannel**(`request`, `userId?`): `Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)\>

Defined in: [packages/channel/src/toolkit/management/crud.ts:118](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L118)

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

##### userId?

`string`

#### Returns

`Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)\>

***

### createSenderNumber()

> **createSenderNumber**(`channelId`, `request`, `userId?`): `Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)\>

Defined in: [packages/channel/src/toolkit/management/crud.ts:334](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L334)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

##### request

###### businessInfo?

\{ `businessName`: `string`; `businessRegistrationNumber`: `string`; `contactEmail`: `string`; `contactPerson`: `string`; \} = `...`

###### businessInfo.businessName

`string` = `...`

###### businessInfo.businessRegistrationNumber

`string` = `...`

###### businessInfo.contactEmail

`string` = `...`

###### businessInfo.contactPerson

`string` = `...`

###### category

[`SenderNumberCategory`](/en/api/channel/src/toolkit/enumerations/sendernumbercategory/) = `...`

###### phoneNumber

`string` = `...`

##### userId?

`string`

#### Returns

`Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)\>

***

### deleteChannel()

> **deleteChannel**(`channelId`, `userId?`): `Promise`\<`boolean`\>

Defined in: [packages/channel/src/toolkit/management/crud.ts:223](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L223)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

##### userId?

`string`

#### Returns

`Promise`\<`boolean`\>

***

### deleteSenderNumber()

> **deleteSenderNumber**(`senderNumberId`, `userId?`): `Promise`\<`boolean`\>

Defined in: [packages/channel/src/toolkit/management/crud.ts:464](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L464)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### senderNumberId

`string`

##### userId?

`string`

#### Returns

`Promise`\<`boolean`\>

***

### destroy()

> **destroy**(): `void`

Defined in: [packages/channel/src/toolkit/management/crud.ts:703](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L703)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Returns

`void`

***

### emit()

> **emit**(`eventName`, ...`args`): `boolean`

Defined in: [packages/channel/src/toolkit/shared/event-emitter.ts:44](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/shared/event-emitter.ts#L44)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### eventName

`string`

##### args

...`any`[]

#### Returns

`boolean`

#### Inherited from

`EventEmitter.emit`

***

### eventNames()

> **eventNames**(): `string`[]

Defined in: [packages/channel/src/toolkit/shared/event-emitter.ts:71](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/shared/event-emitter.ts#L71)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Returns

`string`[]

#### Inherited from

`EventEmitter.eventNames`

***

### getAuditLogs()

> **getAuditLogs**(`entityType?`, `entityId?`, `limit?`): [`AuditLogEntry`](/en/api/channel/src/toolkit/interfaces/auditlogentry/)[]

Defined in: [packages/channel/src/toolkit/management/crud.ts:598](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L598)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### entityType?

`"senderNumber"` \| `"channel"`

##### entityId?

`string`

##### limit?

`number` = `100`

#### Returns

[`AuditLogEntry`](/en/api/channel/src/toolkit/interfaces/auditlogentry/)[]

***

### getChannel()

> **getChannel**(`channelId`, `userId?`): `Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/) \| `null`\>

Defined in: [packages/channel/src/toolkit/management/crud.ts:164](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L164)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

##### userId?

`string`

#### Returns

`Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/) \| `null`\>

***

### getSenderNumber()

> **getSenderNumber**(`senderNumberId`, `userId?`): `Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/) \| `null`\>

Defined in: [packages/channel/src/toolkit/management/crud.ts:389](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L389)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### senderNumberId

`string`

##### userId?

`string`

#### Returns

`Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/) \| `null`\>

***

### getStatistics()

> **getStatistics**(): `object`

Defined in: [packages/channel/src/toolkit/management/crud.ts:617](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L617)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Returns

`object`

##### channels

> **channels**: `object`

###### channels.byProvider

> **byProvider**: `Record`\<`string`, `number`\>

###### channels.byStatus

> **byStatus**: `Record`\<`string`, `number`\>

###### channels.byType

> **byType**: `Record`\<`string`, `number`\>

###### channels.total

> **total**: `number`

##### senderNumbers

> **senderNumbers**: `object`

###### senderNumbers.byCategory

> **byCategory**: `Record`\<`string`, `number`\>

###### senderNumbers.byStatus

> **byStatus**: `Record`\<`string`, `number`\>

###### senderNumbers.total

> **total**: `number`

***

### listChannels()

> **listChannels**(`filters?`, `pagination?`): `Promise`\<[`PaginatedResult`](/en/api/channel/src/toolkit/interfaces/paginatedresult/)\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)\>\>

Defined in: [packages/channel/src/toolkit/management/crud.ts:252](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L252)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### filters?

###### createdAfter?

`Date` = `...`

###### createdBefore?

`Date` = `...`

###### provider?

`string` = `...`

###### status?

[`PENDING`](/en/api/channel/src/toolkit/enumerations/channelstatus/#pending) \| [`VERIFYING`](/en/api/channel/src/toolkit/enumerations/channelstatus/#verifying) \| [`ACTIVE`](/en/api/channel/src/toolkit/enumerations/channelstatus/#active) \| [`SUSPENDED`](/en/api/channel/src/toolkit/enumerations/channelstatus/#suspended) \| [`BLOCKED`](/en/api/channel/src/toolkit/enumerations/channelstatus/#blocked) \| [`DELETED`](/en/api/channel/src/toolkit/enumerations/channelstatus/#deleted) = `...`

###### type?

[`KAKAO_ALIMTALK`](/en/api/channel/src/toolkit/enumerations/channeltype/#kakao_alimtalk) \| [`KAKAO_FRIENDTALK`](/en/api/channel/src/toolkit/enumerations/channeltype/#kakao_friendtalk) \| [`SMS`](/en/api/channel/src/toolkit/enumerations/channeltype/#sms) \| [`LMS`](/en/api/channel/src/toolkit/enumerations/channeltype/#lms) \| [`MMS`](/en/api/channel/src/toolkit/enumerations/channeltype/#mms) = `...`

##### pagination?

[`PaginationOptions`](/en/api/channel/src/toolkit/interfaces/paginationoptions/) = `...`

#### Returns

`Promise`\<[`PaginatedResult`](/en/api/channel/src/toolkit/interfaces/paginatedresult/)\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)\>\>

***

### listenerCount()

> **listenerCount**(`eventName`): `number`

Defined in: [packages/channel/src/toolkit/shared/event-emitter.ts:67](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/shared/event-emitter.ts#L67)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### eventName

`string`

#### Returns

`number`

#### Inherited from

`EventEmitter.listenerCount`

***

### listSenderNumbers()

> **listSenderNumbers**(`filters?`, `pagination?`): `Promise`\<[`PaginatedResult`](/en/api/channel/src/toolkit/interfaces/paginatedresult/)\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)\>\>

Defined in: [packages/channel/src/toolkit/management/crud.ts:507](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L507)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### filters?

###### category?

[`BUSINESS`](/en/api/channel/src/toolkit/enumerations/sendernumbercategory/#business) \| [`PERSONAL`](/en/api/channel/src/toolkit/enumerations/sendernumbercategory/#personal) \| [`GOVERNMENT`](/en/api/channel/src/toolkit/enumerations/sendernumbercategory/#government) \| [`NON_PROFIT`](/en/api/channel/src/toolkit/enumerations/sendernumbercategory/#non_profit) = `...`

###### channelId?

`string` = `...`

###### status?

[`PENDING`](/en/api/channel/src/toolkit/enumerations/sendernumberstatus/#pending) \| [`VERIFYING`](/en/api/channel/src/toolkit/enumerations/sendernumberstatus/#verifying) \| [`VERIFIED`](/en/api/channel/src/toolkit/enumerations/sendernumberstatus/#verified) \| [`REJECTED`](/en/api/channel/src/toolkit/enumerations/sendernumberstatus/#rejected) \| [`BLOCKED`](/en/api/channel/src/toolkit/enumerations/sendernumberstatus/#blocked) = `...`

###### verified?

`boolean` = `...`

##### pagination?

[`PaginationOptions`](/en/api/channel/src/toolkit/interfaces/paginationoptions/) = `...`

#### Returns

`Promise`\<[`PaginatedResult`](/en/api/channel/src/toolkit/interfaces/paginatedresult/)\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)\>\>

***

### off()

> **off**(`eventName`, `listener`): `this`

Defined in: [packages/channel/src/toolkit/shared/event-emitter.ts:20](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/shared/event-emitter.ts#L20)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### eventName

`string`

##### listener

`Listener`

#### Returns

`this`

#### Inherited from

`EventEmitter.off`

***

### on()

> **on**(`eventName`, `listener`): `this`

Defined in: [packages/channel/src/toolkit/shared/event-emitter.ts:9](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/shared/event-emitter.ts#L9)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### eventName

`string`

##### listener

`Listener`

#### Returns

`this`

#### Inherited from

`EventEmitter.on`

***

### once()

> **once**(`eventName`, `listener`): `this`

Defined in: [packages/channel/src/toolkit/shared/event-emitter.ts:35](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/shared/event-emitter.ts#L35)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### eventName

`string`

##### listener

`Listener`

#### Returns

`this`

#### Inherited from

`EventEmitter.once`

***

### removeAllListeners()

> **removeAllListeners**(`eventName?`): `this`

Defined in: [packages/channel/src/toolkit/shared/event-emitter.ts:57](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/shared/event-emitter.ts#L57)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### eventName?

`string`

#### Returns

`this`

#### Inherited from

`EventEmitter.removeAllListeners`

***

### removeListener()

> **removeListener**(`eventName`, `listener`): `this`

Defined in: [packages/channel/src/toolkit/shared/event-emitter.ts:31](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/shared/event-emitter.ts#L31)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### eventName

`string`

##### listener

`Listener`

#### Returns

`this`

#### Inherited from

`EventEmitter.removeListener`

***

### updateChannel()

> **updateChannel**(`channelId`, `updates`, `userId?`): `Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)\>

Defined in: [packages/channel/src/toolkit/management/crud.ts:177](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L177)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

##### updates

`Partial`\<`Omit`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/), `"id"` \| `"createdAt"` \| `"updatedAt"`\>\>

##### userId?

`string`

#### Returns

`Promise`\<[`Channel`](/en/api/channel/src/toolkit/interfaces/channel/)\>

***

### updateSenderNumber()

> **updateSenderNumber**(`senderNumberId`, `updates`, `userId?`): `Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)\>

Defined in: [packages/channel/src/toolkit/management/crud.ts:402](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/crud.ts#L402)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### senderNumberId

`string`

##### updates

`Partial`\<`Omit`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/), `"id"` \| `"phoneNumber"` \| `"createdAt"` \| `"updatedAt"`\>\>

##### userId?

`string`

#### Returns

`Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)\>
