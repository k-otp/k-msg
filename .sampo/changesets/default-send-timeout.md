---
npm/@k-msg/messaging: minor
npm/k-msg: minor
---

`KMsg` now bounds every provider call with a timeout, 30 seconds by default. **Behavior change:** a send whose provider does not answer within 30 seconds now fails with `NETWORK_TIMEOUT` instead of waiting indefinitely, and providers always receive a request context with a `signal`, even when you pass no second argument (a test asserting `provider.send` was called with the options alone needs `timeoutMs: 0` or a looser assertion).

- **Config:** `KMsgConfig.timeoutMs` (also `KMsgBuilder.withTimeout`) sets it; `0` or `Infinity` disables it. Other values must be a number of milliseconds up to 2147483647, or the constructor throws.
- **Per call:** the second argument of `send()` and `sendOrThrow()` is now `KMsgSendRequest`, which extends `ProviderRequestContext` (`signal`, `fetch`) with `timeoutMs`. It overrides the config for that call and is not passed to the provider. A batch shares it, but the timeout applies to each provider call (each message), not to the whole batch.
- **Signals:** the provider gets a signal that aborts when the caller's `signal` aborts or the timeout passes (`AbortSignal.any`, with a fallback where it is missing). A timeout fails with `NETWORK_TIMEOUT` (`details.timeoutMs`, retryable); a caller abort keeps `REQUEST_ABORTED`. `KMsg` tells them apart by which signal fired. A SOLAPI `REQUEST_ABORTED` with `details.requestSent: true` stays as it is.
- **Providers that ignore the signal:** `KMsg` stops waiting for them at the timeout (or when the caller aborts, while a timeout is set), and their later result is dropped. The request may still complete and deliver the message.
- **Idempotency:** a timed-out send is an unknown outcome, so with the default `onUnknownOutcome: "hold"` its key is held and a retry with the same key is not sent again.
- The job queue processor calls providers directly and does not apply the timeout; `BulkSender` sends through `KMsg` and does.
- `k-msg` re-exports the `KMsgSendRequest` type.
- The README now states that `InMemoryIdempotencyStore` is process-local and loses its keys on restart, and points to the `IdempotencyStore` contract tests for shared stores.
