---
editUrl: false
next: false
prev: false
title: "BusinessVerifier"
---

Defined in: [packages/channel/src/toolkit/verification/business.verify.ts:122](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/verification/business.verify.ts#L122)

Scores business verification requests from local format checks; it calls no business registry or OCR service. State is kept in memory and lost on restart: this is a reference implementation for tests, demos and admin tooling, not a production store.

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

## Extends

- `EventEmitter`

## Constructors

### Constructor

> **new BusinessVerifier**(`options?`): `BusinessVerifier`

Defined in: [packages/channel/src/toolkit/verification/business.verify.ts:138](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/verification/business.verify.ts#L138)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### options?

`Partial`\<[`BusinessVerifierOptions`](/en/api/channel/src/toolkit/interfaces/businessverifieroptions/)\> = `{}`

#### Returns

`BusinessVerifier`

#### Overrides

`EventEmitter.constructor`

## Methods

### addDocument()

> **addDocument**(`requestId`, `document`): `Promise`\<[`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/)\>

Defined in: [packages/channel/src/toolkit/verification/business.verify.ts:268](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/verification/business.verify.ts#L268)

Update verification request with additional documents

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### requestId

`string`

##### document

[`VerificationDocument`](/en/api/channel/src/toolkit/interfaces/verificationdocument/)

#### Returns

`Promise`\<[`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/)\>

***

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

### approveVerification()

> **approveVerification**(`requestId`, `reviewerId`, `notes?`): `Promise`\<[`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/)\>

Defined in: [packages/channel/src/toolkit/verification/business.verify.ts:203](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/verification/business.verify.ts#L203)

Manually approve verification

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### requestId

`string`

##### reviewerId

`string`

##### notes?

`string`

#### Returns

`Promise`\<[`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/)\>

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

### getVerificationByChannelId()

> **getVerificationByChannelId**(`channelId`): [`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/) \| `null`

Defined in: [packages/channel/src/toolkit/verification/business.verify.ts:191](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/verification/business.verify.ts#L191)

Get verification request by channel ID

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

#### Returns

[`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/) \| `null`

***

### getVerificationRequest()

> **getVerificationRequest**(`requestId`): [`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/) \| `null`

Defined in: [packages/channel/src/toolkit/verification/business.verify.ts:184](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/verification/business.verify.ts#L184)

Get verification request by ID

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### requestId

`string`

#### Returns

[`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/) \| `null`

***

### getVerificationStats()

> **getVerificationStats**(): `object`

Defined in: [packages/channel/src/toolkit/verification/business.verify.ts:336](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/verification/business.verify.ts#L336)

Get verification statistics

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Returns

`object`

##### autoApprovalRate

> **autoApprovalRate**: `number`

##### averageProcessingTime

> **averageProcessingTime**: `number`

##### byStatus

> **byStatus**: `Record`\<`string`, `number`\>

##### total

> **total**: `number`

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

### listVerificationRequests()

> **listVerificationRequests**(`filters?`): [`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/)[]

Defined in: [packages/channel/src/toolkit/verification/business.verify.ts:303](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/verification/business.verify.ts#L303)

List verification requests with filters

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### filters?

###### channelId?

`string`

###### status?

[`VerificationStatus`](/en/api/channel/src/toolkit/enumerations/verificationstatus/)

###### submittedAfter?

`Date`

###### submittedBefore?

`Date`

#### Returns

[`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/)[]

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

### rejectVerification()

> **rejectVerification**(`requestId`, `reviewerId`, `reason`): `Promise`\<[`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/)\>

Defined in: [packages/channel/src/toolkit/verification/business.verify.ts:234](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/verification/business.verify.ts#L234)

Manually reject verification

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### requestId

`string`

##### reviewerId

`string`

##### reason

`string`

#### Returns

`Promise`\<[`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/)\>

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

### submitVerification()

> **submitVerification**(`channelId`, `businessInfo`, `documents`): `Promise`\<[`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/)\>

Defined in: [packages/channel/src/toolkit/verification/business.verify.ts:147](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/verification/business.verify.ts#L147)

Submit business verification request

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### channelId

`string`

##### businessInfo

[`BusinessInfo`](/en/api/channel/src/toolkit/interfaces/businessinfo/)

##### documents

[`VerificationDocument`](/en/api/channel/src/toolkit/interfaces/verificationdocument/)[]

#### Returns

`Promise`\<[`VerificationRequest`](/en/api/channel/src/toolkit/interfaces/verificationrequest/)\>
