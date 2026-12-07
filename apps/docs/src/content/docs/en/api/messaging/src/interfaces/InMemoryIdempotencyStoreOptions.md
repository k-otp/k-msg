---
editUrl: false
next: false
prev: false
title: "InMemoryIdempotencyStoreOptions"
---

Defined in: [packages/messaging/src/idempotency/memory-store.ts:7](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/memory-store.ts#L7)

## Properties

### maxEntries?

> `optional` **maxEntries?**: `number`

Defined in: [packages/messaging/src/idempotency/memory-store.ts:13](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/memory-store.ts#L13)

Records kept before expired ones are dropped and then the oldest settled
ones are evicted. In-progress records are never evicted. Defaults to
10,000.

***

### now?

> `optional` **now?**: () => `number`

Defined in: [packages/messaging/src/idempotency/memory-store.ts:15](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/memory-store.ts#L15)

Clock, for tests. Defaults to `Date.now`.

#### Returns

`number`
