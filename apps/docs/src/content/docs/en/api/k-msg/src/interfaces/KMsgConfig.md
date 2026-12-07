---
editUrl: false
next: false
prev: false
title: "KMsgConfig"
---

Defined in: [packages/messaging/src/k-msg.ts:162](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L162)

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

Defined in: [packages/messaging/src/k-msg.ts:177](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L177)

Optional defaults applied to outgoing messages.

***

### hooks?

> `optional` **hooks?**: [`KMsgHooks`](/en/api/messaging/src/interfaces/kmsghooks/)

Defined in: [packages/messaging/src/k-msg.ts:183](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L183)

Optional lifecycle hooks for send operations.
Hooks are called at various stages: before send, on success, on error, and on completion.

***

### idempotency?

> `optional` **idempotency?**: [`KMsgIdempotencyConfig`](/en/api/messaging/src/interfaces/kmsgidempotencyconfig/)

Defined in: [packages/messaging/src/k-msg.ts:208](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L208)

Makes sends with an `idempotencyKey` idempotent. A second send with the
same key within `ttlMs` (24 hours by default) returns the first send's
result, with an `IDEMPOTENT_REPLAY` warning, and nothing is sent. It fails
with `IDEMPOTENCY_CONFLICT` while the first send is in flight, when the
request differs, or, with `onUnknownOutcome: "hold"` (the default), after
the first send ended without proof that it was not sent. A key whose send
was refused (an invalid request, authentication, balance, template or
rate limit) is freed. Answers from the store fire no hooks: nothing is
sent. Use a store shared by every instance that sends.

***

### persistence?

> `optional` **persistence?**: `object`

Defined in: [packages/messaging/src/k-msg.ts:192](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L192)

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

Defined in: [packages/messaging/src/k-msg.ts:167](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L167)

Array of provider instances to use for sending messages.
At least one provider is required.

***

### routing?

> `optional` **routing?**: [`KMsgRoutingConfig`](/en/api/k-msg/src/interfaces/kmsgroutingconfig/)

Defined in: [packages/messaging/src/k-msg.ts:172](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L172)

Optional routing configuration for provider selection.
