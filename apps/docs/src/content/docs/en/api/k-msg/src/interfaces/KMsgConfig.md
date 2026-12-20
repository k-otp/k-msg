---
editUrl: false
next: false
prev: false
title: "KMsgConfig"
---

Defined in: [packages/messaging/src/k-msg.ts:171](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L171)

Configuration object for initializing a KMsg instance.

## Example

```ts
const config: KMsgConfig = {
  providers: [
    new SolapiProvider({
      apiKey: process.env.SOLAPI_API_KEY!,
      apiSecret: process.env.SOLAPI_API_SECRET!,
      defaultFrom: '01000000000',
    }),
  ],
  routing: {
    defaultProviderId: 'solapi',
  },
  defaults: {
    sms: { autoLmsBytes: 90 },
  },
};
```

## Properties

### defaults?

> `optional` **defaults?**: [`KMsgDefaultsConfig`](/en/api/k-msg/src/interfaces/kmsgdefaultsconfig/)

Defined in: [packages/messaging/src/k-msg.ts:186](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L186)

Optional defaults applied to outgoing messages.

***

### hooks?

> `optional` **hooks?**: [`KMsgHooks`](/en/api/messaging/src/interfaces/kmsghooks/)

Defined in: [packages/messaging/src/k-msg.ts:192](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L192)

Optional lifecycle hooks for send operations.
Hooks are called at various stages: before send, on success, on error, and on completion.

***

### idempotency?

> `optional` **idempotency?**: [`KMsgIdempotencyConfig`](/en/api/messaging/src/interfaces/kmsgidempotencyconfig/)

Defined in: [packages/messaging/src/k-msg.ts:218](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L218)

Makes sends with an `idempotencyKey` idempotent. A second send with the
same key within `ttlMs` (24 hours by default) returns the first send's
result, with an `IDEMPOTENT_REPLAY` warning, and nothing is sent. It fails
with `IDEMPOTENCY_CONFLICT` while the first send is in flight, when the
request differs, or, with `onUnknownOutcome: "hold"` (the default), after
the first send ended without proof that it was not sent. A key whose send
was refused (an invalid request, authentication, balance, template or
rate limit) is freed. Answers from the store fire no hooks: nothing is
sent. Use a store shared by every instance that sends:
`InMemoryIdempotencyStore` is process-local and loses its keys on restart.

***

### persistence?

> `optional` **persistence?**: `object`

Defined in: [packages/messaging/src/k-msg.ts:201](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L201)

Optional persistence configuration for message storage.
- `none`: No persistence (default)
- `log`: Fire-and-forget async logging
- `queue`: Queue for async processing
- `full`: Full persistence with status updates

#### repo

> **repo**: [`MessageRepository`](/en/api/core/src/interfaces/messagerepository/)

#### strategy

> **strategy**: [`PersistenceStrategy`](/en/api/core/src/type-aliases/persistencestrategy/)

***

### providers

> **providers**: [`Provider`](/en/api/core/src/interfaces/provider/)[]

Defined in: [packages/messaging/src/k-msg.ts:176](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L176)

Array of provider instances to use for sending messages.
At least one provider is required.

***

### routing?

> `optional` **routing?**: [`KMsgRoutingConfig`](/en/api/k-msg/src/interfaces/kmsgroutingconfig/)

Defined in: [packages/messaging/src/k-msg.ts:181](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L181)

Optional routing configuration for provider selection.

***

### timeoutMs?

> `optional` **timeoutMs?**: `number`

Defined in: [packages/messaging/src/k-msg.ts:236](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L236)

How long, in milliseconds, each provider call may take before the send
fails with `NETWORK_TIMEOUT`. Defaults to 30 000 (30 seconds); `0` or
`Infinity` disables it. Override it per call with the `timeoutMs` of
`send()`'s second argument.

It applies to each provider call, so in a batch to each message, not to
the whole batch; hooks and persistence are not counted. `KMsg` passes the
provider a signal that aborts at the timeout (combined with the caller's
`signal`), and stops waiting for a provider that ignores it. A timed-out
request may still have reached the provider and be delivered, so with
idempotency its key is held as an unknown outcome. The job queue
processor calls providers directly and does not apply it.

#### Default

```ts
30000
```
