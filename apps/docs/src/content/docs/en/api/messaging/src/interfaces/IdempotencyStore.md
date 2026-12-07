---
editUrl: false
next: false
prev: false
title: "IdempotencyStore"
---

Defined in: [packages/messaging/src/idempotency/types.ts:48](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L48)

Storage for idempotency records. `claim` must be atomic: of two concurrent
claims for one key, only one may succeed. A SQL store can implement it as
an insert that does nothing on conflict, replacing only an expired row; a KV
store needs a compare-and-set or a single-writer object (a Durable Object).

## Methods

### claim()

> **claim**(`record`, `now`): `Promise`\<[`IdempotencyRecord`](/en/api/messaging/src/interfaces/idempotencyrecord/) \| `undefined`\>

Defined in: [packages/messaging/src/idempotency/types.ts:53](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L53)

Inserts `record` unless a live record (expiresAt > now) holds its key.
Returns `undefined` when inserted, otherwise the live record.

#### Parameters

##### record

[`IdempotencyRecord`](/en/api/messaging/src/interfaces/idempotencyrecord/)

##### now

`number`

#### Returns

`Promise`\<[`IdempotencyRecord`](/en/api/messaging/src/interfaces/idempotencyrecord/) \| `undefined`\>

***

### release()

> **release**(`key`, `token`): `Promise`\<`void`\>

Defined in: [packages/messaging/src/idempotency/types.ts:64](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L64)

Deletes the record for `key` if it still carries `token`.

#### Parameters

##### key

`string`

##### token

`string`

#### Returns

`Promise`\<`void`\>

***

### settle()

> **settle**(`key`, `token`, `settlement`): `Promise`\<`void`\>

Defined in: [packages/messaging/src/idempotency/types.ts:58](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L58)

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
