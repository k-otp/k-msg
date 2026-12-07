---
npm/@k-msg/core: minor
npm/@k-msg/messaging: minor
---

`KMsg` sends can be made idempotent with an `idempotencyKey`.

- `@k-msg/core`:
  - `SendOptions` gain `idempotencyKey`.
  - `KMsgErrorCode` gains `IDEMPOTENCY_CONFLICT`, which is non-retryable by default. Its `details.reason` is `IN_PROGRESS`, `OUTCOME_UNKNOWN` or `KEY_REUSED`.
  - `SendWarningCode` gains `IDEMPOTENT_REPLAY`.
- `@k-msg/messaging`: `KMsgConfig.idempotency` (`{ store, ttlMs?, onUnknownOutcome? }`, also `KMsgBuilder.withIdempotency`) enables it. A second `send()` or `send([...])` with the same key within `ttlMs` (24 hours by default) behaves as follows:
  - **First send succeeded:** returns its result with an `IDEMPOTENT_REPLAY` warning. Nothing is sent and no hooks fire.
  - **First send still in flight:** fails with `IN_PROGRESS`.
  - **Different request under the same key:** fails with `KEY_REUSED`.
  - **First send was refused** (invalid request, authentication, balance, template, rate limit): sends again, because a refusal frees the key.
  - **First send failed without proof it was not sent:** fails with `OUTCOME_UNKNOWN` and the first `messageId`. With `onUnknownOutcome: "release"` it sends again instead.
- **Stores:** new exports `IdempotencyStore` (atomic `claim`, token-checked `settle`/`release`, JSON records with epoch-ms times) and `InMemoryIdempotencyStore` (single process, `maxEntries` bound).
  - A store that cannot claim fails the send with `UNKNOWN_ERROR` (`IDEMPOTENCY_STORE_UNAVAILABLE`) before anything is sent.
  - A store that cannot settle is logged, and the send result stands.
- Sends without a key, or a `KMsg` without a store, behave as before. A key on a typeless SMS input (`{ to, text }`) is kept through normalization.
