---
editUrl: false
next: false
prev: false
title: "InMemoryIdempotencyStore"
---

Defined in: [packages/messaging/src/idempotency/memory-store.ts:23](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/memory-store.ts#L23)

Idempotency store for one process. Records are lost on restart and are not
shared between instances; use a shared store when sends can come from more
than one process.

## Implements

- [`IdempotencyStore`](/en/api/messaging/src/interfaces/idempotencystore/)

## Constructors

### Constructor

> **new InMemoryIdempotencyStore**(`options?`): `InMemoryIdempotencyStore`

Defined in: [packages/messaging/src/idempotency/memory-store.ts:28](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/memory-store.ts#L28)

#### Parameters

##### options?

[`InMemoryIdempotencyStoreOptions`](/en/api/messaging/src/interfaces/inmemoryidempotencystoreoptions/) = `{}`

#### Returns

`InMemoryIdempotencyStore`

## Accessors

### size

#### Get Signature

> **get** **size**(): `number`

Defined in: [packages/messaging/src/idempotency/memory-store.ts:61](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/memory-store.ts#L61)

Number of records held, expired ones included until they are dropped.

##### Returns

`number`

## Methods

### claim()

> **claim**(`record`, `now`): `Promise`\<[`IdempotencyRecord`](/en/api/messaging/src/interfaces/idempotencyrecord/) \| `undefined`\>

Defined in: [packages/messaging/src/idempotency/memory-store.ts:33](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/memory-store.ts#L33)

Inserts `record` unless a live record (expiresAt > now) holds its key.
Returns `undefined` when inserted, otherwise the live record.

#### Parameters

##### record

[`IdempotencyRecord`](/en/api/messaging/src/interfaces/idempotencyrecord/)

##### now

`number`

#### Returns

`Promise`\<[`IdempotencyRecord`](/en/api/messaging/src/interfaces/idempotencyrecord/) \| `undefined`\>

#### Implementation of

[`IdempotencyStore`](/en/api/messaging/src/interfaces/idempotencystore/).[`claim`](/en/api/messaging/src/interfaces/idempotencystore/#claim)

***

### prune()

> **prune**(): `number`

Defined in: [packages/messaging/src/idempotency/memory-store.ts:78](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/memory-store.ts#L78)

Drops expired records.

#### Returns

`number`

***

### release()

> **release**(`key`, `token`): `Promise`\<`void`\>

Defined in: [packages/messaging/src/idempotency/memory-store.ts:56](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/memory-store.ts#L56)

Deletes the record for `key` if it still carries `token`.

#### Parameters

##### key

`string`

##### token

`string`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`IdempotencyStore`](/en/api/messaging/src/interfaces/idempotencystore/).[`release`](/en/api/messaging/src/interfaces/idempotencystore/#release)

***

### settle()

> **settle**(`key`, `token`, `settlement`): `Promise`\<`void`\>

Defined in: [packages/messaging/src/idempotency/memory-store.ts:46](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/memory-store.ts#L46)

Updates the record for `key` if it still carries `token`.

#### Parameters

##### key

`string`

##### token

`string`

##### settlement

[`IdempotencySettlement`](/en/api/messaging/src/type-aliases/idempotencysettlement/)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`IdempotencyStore`](/en/api/messaging/src/interfaces/idempotencystore/).[`settle`](/en/api/messaging/src/interfaces/idempotencystore/#settle)
