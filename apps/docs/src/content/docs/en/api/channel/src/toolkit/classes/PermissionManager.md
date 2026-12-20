---
editUrl: false
next: false
prev: false
title: "PermissionManager"
---

Defined in: [packages/channel/src/toolkit/management/permissions.ts:151](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L151)

Checks role-based permissions on channel resources. State is kept in memory and lost on restart: this is a reference implementation for tests, demos and admin tooling, not a production store.

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

## Extends

- `EventEmitter`

## Constructors

### Constructor

> **new PermissionManager**(): `PermissionManager`

Defined in: [packages/channel/src/toolkit/management/permissions.ts:160](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L160)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Returns

`PermissionManager`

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

### assignRoleToUser()

> **assignRoleToUser**(`userId`, `roleId`): `Promise`\<`void`\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:311](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L311)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### userId

`string`

##### roleId

`string`

#### Returns

`Promise`\<`void`\>

***

### checkPermission()

> **checkPermission**(`check`): `Promise`\<[`PermissionResult`](/en/api/channel/src/toolkit/interfaces/permissionresult/)\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:363](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L363)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### check

[`PermissionCheck`](/en/api/channel/src/toolkit/interfaces/permissioncheck/)

#### Returns

`Promise`\<[`PermissionResult`](/en/api/channel/src/toolkit/interfaces/permissionresult/)\>

***

### createRole()

> **createRole**(`roleData`): `Promise`\<[`Role`](/en/api/channel/src/toolkit/interfaces/role/)\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:237](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L237)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### roleData

`Omit`\<[`Role`](/en/api/channel/src/toolkit/interfaces/role/), `"id"` \| `"createdAt"` \| `"updatedAt"`\>

#### Returns

`Promise`\<[`Role`](/en/api/channel/src/toolkit/interfaces/role/)\>

***

### createUser()

> **createUser**(`userData`): `Promise`\<[`User`](/en/api/channel/src/toolkit/interfaces/user/)\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:166](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L166)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### userData

`Omit`\<[`User`](/en/api/channel/src/toolkit/interfaces/user/), `"id"` \| `"createdAt"` \| `"updatedAt"`\>

#### Returns

`Promise`\<[`User`](/en/api/channel/src/toolkit/interfaces/user/)\>

***

### deleteRole()

> **deleteRole**(`roleId`): `Promise`\<`boolean`\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:285](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L285)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### roleId

`string`

#### Returns

`Promise`\<`boolean`\>

***

### deleteUser()

> **deleteUser**(`userId`): `Promise`\<`boolean`\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:222](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L222)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### userId

`string`

#### Returns

`Promise`\<`boolean`\>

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

### getRole()

> **getRole**(`roleId`): `Promise`\<[`Role`](/en/api/channel/src/toolkit/interfaces/role/) \| `null`\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:255](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L255)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### roleId

`string`

#### Returns

`Promise`\<[`Role`](/en/api/channel/src/toolkit/interfaces/role/) \| `null`\>

***

### getUser()

> **getUser**(`userId`): `Promise`\<[`User`](/en/api/channel/src/toolkit/interfaces/user/) \| `null`\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:188](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L188)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### userId

`string`

#### Returns

`Promise`\<[`User`](/en/api/channel/src/toolkit/interfaces/user/) \| `null`\>

***

### getUserPermissions()

> **getUserPermissions**(`userId`): `Promise`\<[`Permission`](/en/api/channel/src/toolkit/interfaces/permission/)[]\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:418](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L418)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### userId

`string`

#### Returns

`Promise`\<[`Permission`](/en/api/channel/src/toolkit/interfaces/permission/)[]\>

***

### getUserRoles()

> **getUserRoles**(`userId`): `Promise`\<[`Role`](/en/api/channel/src/toolkit/interfaces/role/)[]\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:439](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L439)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### userId

`string`

#### Returns

`Promise`\<[`Role`](/en/api/channel/src/toolkit/interfaces/role/)[]\>

***

### hasPermission()

> **hasPermission**(`userId`, `resource`, `action`, `resourceId?`, `context?`): `Promise`\<`boolean`\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:379](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L379)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### userId

`string`

##### resource

[`ResourceType`](/en/api/channel/src/toolkit/enumerations/resourcetype/)

##### action

[`ActionType`](/en/api/channel/src/toolkit/enumerations/actiontype/)

##### resourceId?

`string`

##### context?

[`AccessContext`](/en/api/channel/src/toolkit/interfaces/accesscontext/)

#### Returns

`Promise`\<`boolean`\>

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

### listRoles()

> **listRoles**(): [`Role`](/en/api/channel/src/toolkit/interfaces/role/)[]

Defined in: [packages/channel/src/toolkit/management/permissions.ts:458](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L458)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Returns

[`Role`](/en/api/channel/src/toolkit/interfaces/role/)[]

***

### listUsers()

> **listUsers**(`filters?`): [`User`](/en/api/channel/src/toolkit/interfaces/user/)[]

Defined in: [packages/channel/src/toolkit/management/permissions.ts:444](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L444)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### filters?

###### isActive?

`boolean`

###### roleId?

`string`

#### Returns

[`User`](/en/api/channel/src/toolkit/interfaces/user/)[]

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

### removeRoleFromUser()

> **removeRoleFromUser**(`userId`, `roleId`): `Promise`\<`void`\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:339](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L339)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### userId

`string`

##### roleId

`string`

#### Returns

`Promise`\<`void`\>

***

### requirePermission()

> **requirePermission**(`userId`, `resource`, `action`, `resourceId?`, `context?`): `Promise`\<`void`\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:397](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L397)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### userId

`string`

##### resource

[`ResourceType`](/en/api/channel/src/toolkit/enumerations/resourcetype/)

##### action

[`ActionType`](/en/api/channel/src/toolkit/enumerations/actiontype/)

##### resourceId?

`string`

##### context?

[`AccessContext`](/en/api/channel/src/toolkit/interfaces/accesscontext/)

#### Returns

`Promise`\<`void`\>

***

### updateRole()

> **updateRole**(`roleId`, `updates`): `Promise`\<[`Role`](/en/api/channel/src/toolkit/interfaces/role/)\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:259](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L259)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### roleId

`string`

##### updates

`Partial`\<[`Role`](/en/api/channel/src/toolkit/interfaces/role/)\>

#### Returns

`Promise`\<[`Role`](/en/api/channel/src/toolkit/interfaces/role/)\>

***

### updateUser()

> **updateUser**(`userId`, `updates`): `Promise`\<[`User`](/en/api/channel/src/toolkit/interfaces/user/)\>

Defined in: [packages/channel/src/toolkit/management/permissions.ts:192](https://github.com/k-otp/k-msg/blob/main/packages/channel/src/toolkit/management/permissions.ts#L192)

:::caution[Experimental]
This API should not be used in production and may be trimmed from a public release.
:::

#### Parameters

##### userId

`string`

##### updates

`Partial`\<[`User`](/en/api/channel/src/toolkit/interfaces/user/)\>

#### Returns

`Promise`\<[`User`](/en/api/channel/src/toolkit/interfaces/user/)\>
