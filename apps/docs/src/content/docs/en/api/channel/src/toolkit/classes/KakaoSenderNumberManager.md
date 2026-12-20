---
editUrl: false
next: false
prev: false
title: "KakaoSenderNumberManager"
---

Defined in: [packages/channel/src/toolkit/kakao/sender-number.ts:13](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/sender-number.ts#L13)

Manages sender numbers for Kakao channels. State is kept in memory and lost on restart: this is a reference implementation for tests, demos and admin tooling, not a production store.

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

## Constructors

### Constructor

> **new KakaoSenderNumberManager**(): `KakaoSenderNumberManager`

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Returns

`KakaoSenderNumberManager`

## Methods

### addSenderNumber()

> **addSenderNumber**(`channelId`, `request`): `Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)\>

Defined in: [packages/channel/src/toolkit/kakao/sender-number.ts:16](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/sender-number.ts#L16)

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

#### Returns

`Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)\>

***

### blockSenderNumber()

> **blockSenderNumber**(`senderNumberId`, `reason`): `Promise`\<`void`\>

Defined in: [packages/channel/src/toolkit/kakao/sender-number.ts:182](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/sender-number.ts#L182)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### senderNumberId

`string`

##### reason

`string`

#### Returns

`Promise`\<`void`\>

***

### deleteSenderNumber()

> **deleteSenderNumber**(`senderNumberId`): `Promise`\<`boolean`\>

Defined in: [packages/channel/src/toolkit/kakao/sender-number.ts:160](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/sender-number.ts#L160)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### senderNumberId

`string`

#### Returns

`Promise`\<`boolean`\>

***

### getSenderNumber()

> **getSenderNumber**(`senderNumberId`): `Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/) \| `null`\>

Defined in: [packages/channel/src/toolkit/kakao/sender-number.ts:69](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/sender-number.ts#L69)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### senderNumberId

`string`

#### Returns

`Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/) \| `null`\>

***

### listSenderNumbers()

> **listSenderNumbers**(`filters?`): `Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)[]\>

Defined in: [packages/channel/src/toolkit/kakao/sender-number.ts:73](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/sender-number.ts#L73)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### filters?

###### category?

[`SenderNumberCategory`](/en/api/channel/src/toolkit/enumerations/sendernumbercategory/)

###### channelId?

`string`

###### status?

[`SenderNumberStatus`](/en/api/channel/src/toolkit/enumerations/sendernumberstatus/)

###### verified?

`boolean`

#### Returns

`Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)[]\>

***

### unblockSenderNumber()

> **unblockSenderNumber**(`senderNumberId`): `Promise`\<`void`\>

Defined in: [packages/channel/src/toolkit/kakao/sender-number.ts:199](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/sender-number.ts#L199)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### senderNumberId

`string`

#### Returns

`Promise`\<`void`\>

***

### updateSenderNumber()

> **updateSenderNumber**(`senderNumberId`, `updates`): `Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)\>

Defined in: [packages/channel/src/toolkit/kakao/sender-number.ts:113](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/sender-number.ts#L113)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### senderNumberId

`string`

##### updates

`Partial`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)\>

#### Returns

`Promise`\<[`SenderNumber`](/en/api/channel/src/toolkit/interfaces/sendernumber/)\>

***

### validateSenderNumberForSending()

> **validateSenderNumberForSending**(`senderNumberId`): `Promise`\<\{ `errors`: `string`[]; `isValid`: `boolean`; \}\>

Defined in: [packages/channel/src/toolkit/kakao/sender-number.ts:216](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/kakao/sender-number.ts#L216)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### senderNumberId

`string`

#### Returns

`Promise`\<\{ `errors`: `string`[]; `isValid`: `boolean`; \}\>
