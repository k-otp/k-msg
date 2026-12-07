---
editUrl: false
next: false
prev: false
title: "IdempotencyState"
---

> **IdempotencyState** = `"in_progress"` \| `"succeeded"` \| `"outcome_unknown"`

Defined in: [packages/messaging/src/idempotency/types.ts:11](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/idempotency/types.ts#L11)

Where a keyed send stands:
- `in_progress`: claimed; the provider call has not settled.
- `succeeded`: the provider accepted it; `result` is what a replay returns.
- `outcome_unknown`: the provider call failed in a way that does not prove
  the message was not sent (a timeout, a 5xx, a response without a code);
  `error` keeps what it failed with.
