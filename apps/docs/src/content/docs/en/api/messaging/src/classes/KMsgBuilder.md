---
editUrl: false
next: false
prev: false
title: "KMsgBuilder"
---

Defined in: [packages/messaging/src/k-msg.ts:1667](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1667)

Fluent builder for creating KMsg instances.

Provides a chainable API for configuring providers, routing, defaults, and hooks.
Call `build()` to create the final KMsg instance.

## Example

```ts
const kmsg = KMsg.builder()
  .addProvider(new SolapiProvider({ apiKey: '...', apiSecret: '...' }))
  .addProvider(new IWINVProvider({ apiKey: '...' }))
  .withRouting({ defaultProviderId: 'solapi', byType: { ALIMTALK: 'iwinv' } })
  .withDefaults({ sms: { autoLmsBytes: 90 } })
  .withHooks({ onSuccess: (ctx, result) => console.log('Sent:', result.messageId) })
  .build();
```

## Constructors

### Constructor

> **new KMsgBuilder**(): `KMsgBuilder`

#### Returns

`KMsgBuilder`

## Methods

### addProvider()

> **addProvider**(`provider`): `this`

Defined in: [packages/messaging/src/k-msg.ts:1682](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1682)

Adds a single provider to the builder.

#### Parameters

##### provider

[`Provider`](/en/api/core/src/interfaces/provider/)

The provider instance to add

#### Returns

`this`

this builder for method chaining

#### Example

```ts
builder.addProvider(new SolapiProvider({ apiKey: '...', apiSecret: '...' }))
```

***

### addProviders()

> **addProviders**(...`providers`): `this`

Defined in: [packages/messaging/src/k-msg.ts:1701](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1701)

Adds multiple providers to the builder.

#### Parameters

##### providers

...[`Provider`](/en/api/core/src/interfaces/provider/)[]

The provider instances to add

#### Returns

`this`

this builder for method chaining

#### Example

```ts
builder.addProviders(
  new SolapiProvider({ apiKey: '...', apiSecret: '...' }),
  new IWINVProvider({ apiKey: '...' })
)
```

***

### build()

> **build**(): [`KMsg`](/en/api/k-msg/src/classes/kmsg/)

Defined in: [packages/messaging/src/k-msg.ts:1811](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1811)

Builds and returns a new KMsg instance with the configured settings.

#### Returns

[`KMsg`](/en/api/k-msg/src/classes/kmsg/)

A new KMsg instance

#### Throws

Error if no providers have been added

#### Example

```ts
const kmsg = KMsg.builder()
  .addProvider(new SolapiProvider({ apiKey: '...' }))
  .build();
```

***

### withDefaults()

> **withDefaults**(`defaults`): `this`

Defined in: [packages/messaging/src/k-msg.ts:1740](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1740)

Sets the defaults configuration.

#### Parameters

##### defaults

[`KMsgDefaultsConfig`](/en/api/k-msg/src/interfaces/kmsgdefaultsconfig/)

Default values applied to outgoing messages

#### Returns

`this`

this builder for method chaining

#### Example

```ts
builder.withDefaults({
  sms: { autoLmsBytes: 90 },
  kakao: { profileId: 'my-profile' }
})
```

***

### withHooks()

> **withHooks**(`hooks`): `this`

Defined in: [packages/messaging/src/k-msg.ts:1759](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1759)

Sets the lifecycle hooks.

#### Parameters

##### hooks

[`KMsgHooks`](/en/api/messaging/src/interfaces/kmsghooks/)

Hook functions for send lifecycle events

#### Returns

`this`

this builder for method chaining

#### Example

```ts
builder.withHooks({
  onSuccess: (ctx, result) => console.log('Sent:', result.messageId),
  onError: (ctx, error) => console.error('Failed:', error.message)
})
```

***

### withIdempotency()

> **withIdempotency**(`idempotency`): `this`

Defined in: [packages/messaging/src/k-msg.ts:1781](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1781)

Sets the idempotency store for sends with an `idempotencyKey`.

#### Parameters

##### idempotency

[`KMsgIdempotencyConfig`](/en/api/messaging/src/interfaces/kmsgidempotencyconfig/) \| `undefined`

Store, TTL and unknown-outcome policy

#### Returns

`this`

this builder for method chaining

***

### withPersistence()

> **withPersistence**(`persistence`): `this`

Defined in: [packages/messaging/src/k-msg.ts:1770](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1770)

Sets the persistence configuration.

#### Parameters

##### persistence

\{ `repo`: [`MessageRepository`](/en/api/core/src/interfaces/messagerepository/); `strategy`: [`PersistenceStrategy`](/en/api/core/src/type-aliases/persistencestrategy/); \} \| `undefined`

Persistence strategy and repository

#### Returns

`this`

this builder for method chaining

***

### withRouting()

> **withRouting**(`routing`): `this`

Defined in: [packages/messaging/src/k-msg.ts:1721](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1721)

Sets the routing configuration.

#### Parameters

##### routing

[`KMsgRoutingConfig`](/en/api/k-msg/src/interfaces/kmsgroutingconfig/)

Routing configuration for provider selection

#### Returns

`this`

this builder for method chaining

#### Example

```ts
builder.withRouting({
  defaultProviderId: 'solapi',
  byType: { ALIMTALK: 'iwinv' },
  strategy: 'round_robin'
})
```

***

### withTimeout()

> **withTimeout**(`timeoutMs`): `this`

Defined in: [packages/messaging/src/k-msg.ts:1793](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1793)

Sets how long each provider call may take, in milliseconds; see
`KMsgConfig.timeoutMs`. `0` or `Infinity` disables the timeout.

#### Parameters

##### timeoutMs

`number`

Milliseconds per provider call (30 000 by default)

#### Returns

`this`

this builder for method chaining
