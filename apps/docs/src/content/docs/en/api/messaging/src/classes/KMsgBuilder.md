---
editUrl: false
next: false
prev: false
title: "KMsgBuilder"
---

Defined in: [packages/messaging/src/k-msg.ts:1586](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1586)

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

Defined in: [packages/messaging/src/k-msg.ts:1601](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1601)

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

Defined in: [packages/messaging/src/k-msg.ts:1620](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1620)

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

Defined in: [packages/messaging/src/k-msg.ts:1718](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1718)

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

Defined in: [packages/messaging/src/k-msg.ts:1659](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1659)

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

Defined in: [packages/messaging/src/k-msg.ts:1678](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1678)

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

Defined in: [packages/messaging/src/k-msg.ts:1700](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1700)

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

Defined in: [packages/messaging/src/k-msg.ts:1689](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1689)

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

Defined in: [packages/messaging/src/k-msg.ts:1640](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L1640)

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
