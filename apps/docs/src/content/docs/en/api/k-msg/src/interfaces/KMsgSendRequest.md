---
editUrl: false
next: false
prev: false
title: "KMsgSendRequest"
---

Defined in: [packages/messaging/src/k-msg.ts:244](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L244)

Per-call options for `send()` and `sendOrThrow()`: the provider transport
options (`signal`, `fetch`) plus a `timeoutMs` that `KMsg` applies itself.
A batch shares them, and the timeout applies to each provider call in it.

## Extends

- [`ProviderRequestContext`](/en/api/core/src/interfaces/providerrequestcontext/)

## Properties

### fetch?

> `optional` **fetch?**: [`ProviderFetch`](/en/api/core/src/type-aliases/providerfetch/)

Defined in: [packages/core/src/provider.ts:41](https://github.com/k-otp/k-msg/blob/main/packages/core/src/provider.ts#L41)

Optional fetch implementation for this operation.

#### Inherited from

[`ProviderRequestContext`](/en/api/core/src/interfaces/providerrequestcontext/).[`fetch`](/en/api/core/src/interfaces/providerrequestcontext/#fetch)

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [packages/core/src/provider.ts:39](https://github.com/k-otp/k-msg/blob/main/packages/core/src/provider.ts#L39)

Abort signal for the underlying provider transport.

#### Inherited from

[`ProviderRequestContext`](/en/api/core/src/interfaces/providerrequestcontext/).[`signal`](/en/api/core/src/interfaces/providerrequestcontext/#signal)

***

### timeoutMs?

> `optional` **timeoutMs?**: `number`

Defined in: [packages/messaging/src/k-msg.ts:251](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L251)

Overrides `KMsgConfig.timeoutMs` for this call: how long, in
milliseconds, each provider call may take before it fails with
`NETWORK_TIMEOUT`. `0` or `Infinity` disables the timeout for this call.
`KMsg` uses it and does not pass it to the provider.
