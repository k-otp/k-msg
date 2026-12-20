---
title: "@k-msg/messaging"
description: "Generated from `packages/messaging/README.md`"
---
High-level messaging facade for `k-msg`.

This package provides `KMsg`, which normalizes user input, routes to a provider, and returns a `Result`.

## Installation

```bash
npm install @k-msg/messaging @k-msg/core @k-msg/provider
# or
bun add @k-msg/messaging @k-msg/core @k-msg/provider
```

The Quick Start below uses SOLAPI, whose SDK is an optional peer dependency of `@k-msg/provider`. If you use SOLAPI, also install `solapi`:

```bash
npm install solapi
# or
bun add solapi
```

## Runtime Adapters

`@k-msg/messaging` root export is runtime-neutral.

- Bun runtime adapters: `@k-msg/messaging/adapters/bun`
  - `BunSqlDeliveryTrackingStore`, `SqliteDeliveryTrackingStore`, `SQLiteJobQueue`
- Node runtime adapters: `@k-msg/messaging/adapters/node`
  - `DeliveryTracker`, `JobProcessor`, `MessageJobProcessor`, `MessageRetryHandler`
- Cloudflare runtime adapters: `@k-msg/messaging/adapters/cloudflare`
  - SQL adapters for Hyperdrive/Postgres/MySQL and D1 (driver-injected)
  - Drizzle-wrapped SQL client/store factories
  - SQL/Drizzle schema generators
  - Object-storage adapters for KV/R2/DO-backed tracking/queue

## Migration (Breaking)

| Old import (removed from root)                                                              | New import                                                                                           |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `BunSqlDeliveryTrackingStore`                                                               | `@k-msg/messaging/adapters/bun`                                                                      |
| `SqliteDeliveryTrackingStore`                                                               | `@k-msg/messaging/adapters/bun`                                                                      |
| `SQLiteJobQueue`                                                                            | `@k-msg/messaging/adapters/bun`                                                                      |
| `JobProcessor` / `MessageJobProcessor`                                                      | `@k-msg/messaging/adapters/node`                                                                     |
| `MessageRetryHandler`                                                                       | `@k-msg/messaging/adapters/node`                                                                     |
| `createDeliveryTrackingHooks` / `DeliveryTrackingService` / `InMemoryDeliveryTrackingStore` | `@k-msg/messaging/tracking`                                                                          |
| `BulkMessageSender`                                                                         | `@k-msg/messaging/sender`                                                                            |
| `Job` / `JobQueue` / `JobStatus`                                                            | `@k-msg/messaging/queue`                                                                             |
| `VariableReplacer` / `VariableUtils` / `defaultVariableReplacer`                            | `@k-msg/template` (`TemplatePersonalizer` / `TemplateVariableUtils` / `defaultTemplatePersonalizer`) |

`JobProcessor` and `MessageJobProcessor` now require explicit `jobQueue` injection.

### Message queue delivery safety (breaking)

`MessageJobProcessor` saves each recipient's progress before it sends, so a retry, a restart or a stale worker never sends to a recipient that already has a result. It does not promise exactly-once delivery.

Before you upgrade:

- **Drain the queue first.** Jobs that an earlier version created carry no receipts. If one is still pending or processing when the new processor takes it, every recipient of that job is sent again. Stop producers, let the old workers finish (or fail) the pending and processing jobs, then deploy.
- Use a queue that can checkpoint. `SQLiteJobQueue`, `HyperdriveJobQueue` (D1, Postgres, MySQL; a Postgres Hyperdrive must have its query cache disabled) and the Durable Object queue can. A custom `JobQueue` still compiles, because `checkpoint` is optional, but `MessageJobProcessor` throws at construction without `checkpoint(jobId, data, attempt)`. It must replace the job's `data` atomically with the check that the job is still processing that attempt, reject with `JobCheckpointLostError` (from `@k-msg/messaging/queue`) otherwise, and with `leaseMs`, renew the lease. A queue that also honors `JobSettleOptions.attempt` in `complete()` and `fail()` keeps a stale worker from settling the job of the one that took it over. KV queues and R2 queues are not supported: two isolates can both pass an R2 read-then-write check, and KV may read old values.

What changes:

- **Recipients are sent one at a time.** `concurrency` limits jobs, not recipients. Split large lists over several jobs and workers.
- **Only `RATE_LIMIT_EXCEEDED` retries**, and only for the recipients that were rate limited. Every other failure, such as `INVALID_REQUEST`, authentication, insufficient balance or a provider 5xx, is final for that recipient and is not retried, because a retry could send twice. A transport error or an unfinished receipt is an unknown outcome (`OUTCOME_UNKNOWN`) that you reconcile with the provider. Never delete receipts to force a retry.
- **`job.error` and `job:failed` are a summary**: the number of failed recipients and the position and error code of the first one, for example `1 recipient(s) failed or have an unknown outcome (first: recipient 3, INVALID_REQUEST); ...`. They never hold a phone number or provider text. The receipts in `getJob(id).data` hold the per-recipient detail.
- **A job is limited in size.** Every checkpoint rewrites the job row, so the work grows with the square of the recipient count, and the row must fit the database (D1: 2 MB). `maxRecipientsPerJob` (default 1000) and `maxJobBytes` (default 1,000,000, with room for the receipts) make `queueMessage()`, `queueBulkMessages()` and `scheduleMessage()` throw `MessageJobTooLargeError` for a larger job. A job of 1,000 recipients writes about 95 MB in total and its row stays near 130 KB. Raise the limits only for a database that takes larger rows.
- **`__kmsgDelivery` is reserved.** The receipts live under that key of the queued request. A request that carries it is refused, and receipts that another job wrote are ignored, so untrusted input cannot mark a recipient as sent. Keep the field across restarts and retries.
- **Leases are renewed by every checkpoint**, so with `leaseMs` a job only has to outlast one send, not the whole list.
- A `providerOptions.requestId` or `correlationId` you set is passed to the provider as it is and wins over the job id. The handle that tells one recipient's send from another is the `messageId` the provider receives, which stays the same across retries of that recipient.

`MessageRetryHandler` is an application-level retry orchestrator for provider gaps. You must supply an `execute(attempt, item)` callback that performs the real resend logic, and the handler will only manage retry timing, policy, and queue state.

```ts
import { MessageRetryHandler } from "@k-msg/messaging/adapters/node";

const retryHandler = new MessageRetryHandler({
  policy: {
    maxAttempts: 3,
    backoffMultiplier: 2,
    initialDelay: 5000,
    maxDelay: 300000,
    jitter: true,
    retryableStatuses: ["FAILED"],
    retryableErrorCodes: ["NETWORK_TIMEOUT"],
  },
  checkInterval: 1000,
  maxQueueSize: 1000,
  execute: async (attempt) => {
    return await resendMessage(attempt.messageId);
  },
});
```

## Quick Start

```ts
import { KMsg } from "@k-msg/messaging";
import { SolapiProvider } from "@k-msg/provider/solapi";

const kmsg = new KMsg({
  providers: [
    new SolapiProvider({
      apiKey: process.env.SOLAPI_API_KEY!,
      apiSecret: process.env.SOLAPI_API_SECRET!,
      defaultFrom: "01000000000",
    }),
  ],
  defaults: {
    sms: { autoLmsBytes: 90 },
  },
});

// Default SMS (type omitted). If the content is long, it can auto-upgrade to LMS.
await kmsg.send({ to: "01012345678", text: "hello" });

// Explicit typed send
await kmsg.send({
  type: "ALIMTALK",
  to: "01012345678",
  templateId: "AUTH_OTP",
  variables: { code: "123456" },
});
```

### SMS or LMS

When `type` is omitted, `KMsg` sends text longer than `defaults.sms.autoLmsBytes` (90 bytes by default) as LMS, counting one byte for each ASCII character and two for any other, such as Hangul. `estimateSmsBytes()` counts the same way, for example to check input before sending it:

```ts
import { estimateSmsBytes } from "@k-msg/messaging";

if (estimateSmsBytes(text) > 2_000) {
  // Longer than an LMS usually allows.
}
```

## Phone Numbers

`send()` normalizes `to` and, when it is set, `from` before it picks a provider, so every provider gets the same number. It removes spaces, hyphens, dots and parentheses, converts full-width digits, and turns the Korean international form into the domestic one: `+82 10-1234-5678`, `82-10-1234-5678` and `+82 010 1234 5678` all become `01012345678`. A blank `from` is dropped so the provider's configured sender applies.

Accepted numbers, after normalization:

| Format          | Pattern                                    | `to` | `from` |
| --------------- | ------------------------------------------ | ---- | ------ |
| Mobile          | `01[016789]` + 7–8 digits                  | yes  | yes    |
| Seoul landline  | `02` + 7–8 digits                          | yes  | yes    |
| Other landline  | `0[3-6][1-5]` + 7–8 digits                 | yes  | yes    |
| Representative  | `15XX`/`16XX`/`18XX` + 4 digits (8 digits) | no   | yes    |
| Internet phone  | `070` + 7–8 digits                         | no   | yes    |
| Personal number | `050X` + 7–8 digits                        | no   | yes    |

A `FAX` recipient follows the `from` column, since fax numbers are often 050X or 070 numbers.

Any other number fails `send()` with `KMsgError` `INVALID_REQUEST` before a provider is called. `details.field` is `"to"` or `"from"` and `details.reason` is one of `EMPTY`, `INVALID_CHARACTERS`, `INVALID_FORMAT`, `SENDER_ONLY_NUMBER` (a representative, 070 or 050X number as `to`) or `UNSUPPORTED_COUNTRY`; the message never contains the number. The failure is reported like a send no provider can take: `onBeforeSend` runs, then `onError` and `onFinal`. In a batch only that item fails.

International numbers: a `+` number with a country code other than 82 fails with `UNSUPPORTED_COUNTRY`. SOLAPI can send abroad: set `options.country` (for example `"1"`) on a typed send, and `to` is then checked only for 4–14 digits and sent as the national number (`+1 415-555-0100` with `country: "1"` becomes `4155550100`). IWINV and Aligo send only to Korean numbers and refuse such a send with `UNSUPPORTED_COUNTRY` before any request. A SOLAPI `defaultCountry` other than 82 is not visible to `KMsg`; set `options.country` on each send instead.

`normalizePhoneNumber()` from `@k-msg/core` applies the same rules, for example to check input in a form:

```ts
import { normalizePhoneNumber } from "@k-msg/core";

normalizePhoneNumber("+82 10-1234-5678");
// { ok: true, value: "01012345678", type: "mobile", country: "82" }
normalizePhoneNumber("1588-1234", { kind: "sender" });
// { ok: true, value: "15881234", type: "representative", country: "82" }
normalizePhoneNumber("1588-1234");
// { ok: false, reason: "SENDER_ONLY_NUMBER", message: "..." }
```

## Routing

```ts
import { KMsg } from "@k-msg/messaging";
import { IWINVProvider } from "@k-msg/provider";
import { SolapiProvider } from "@k-msg/provider/solapi";

const kmsg = new KMsg({
  providers: [
    new IWINVProvider({
      apiKey: process.env.IWINV_API_KEY!,
      baseUrl: "https://alimtalk.bizservice.iwinv.kr",
      smsApiKey: process.env.IWINV_SMS_API_KEY,
      smsAuthKey: process.env.IWINV_SMS_AUTH_KEY,
    }),
    new SolapiProvider({
      apiKey: process.env.SOLAPI_API_KEY!,
      apiSecret: process.env.SOLAPI_API_SECRET!,
      defaultFrom: "01000000000",
      kakaoPfId: process.env.SOLAPI_KAKAO_PF_ID,
      rcsBrandId: process.env.SOLAPI_RCS_BRAND_ID,
    }),
  ],
  routing: {
    defaultProviderId: "solapi",
    byType: {
      ALIMTALK: "iwinv",
      SMS: ["solapi"],
    },
    strategy: "first",
  },
});
```

To try routing without provider credentials, give each `MockProvider` its own id:

```ts
import { KMsg } from "@k-msg/messaging";
import { MockProvider } from "@k-msg/provider";

const kmsg = new KMsg({
  providers: [
    new MockProvider({ id: "kakao" }),
    new MockProvider({ id: "sms" }),
  ],
  routing: { byType: { ALIMTALK: "kakao", SMS: "sms", LMS: "sms" } },
});

const result = await kmsg.send({ to: "01012345678", text: "hello" });
// result.value.providerId === "sms"
```

`KMsgConfig`, `KMsgRoutingConfig`, `KMsgDefaultsConfig`, and `RoutingStrategy` are exported for typing configuration built outside the constructor.

## Bulk Sending

Pass an array to `send()`. Messages are grouped by provider and sent in chunks of up to 50, or the provider's batch limit if it is lower, and each message gets its own `Result`.

```ts
const batch = await kmsg.send([
  { to: "01011112222", text: "hello 1" },
  { to: "01033334444", text: "hello 2" },
]);

for (const result of batch.results) {
  if (result.isFailure) console.error(result.error.code, result.error.message);
}
```

## Timeouts and Cancellation

Each provider call is limited to 30 seconds by default. Change it with `timeoutMs` in the config, or for one call in the second argument of `send()` and `sendOrThrow()`; `0` or `Infinity` turns it off.

```ts
const kmsg = new KMsg({ providers: [provider], timeoutMs: 10_000 });

const result = await kmsg.send(
  { to: "01012345678", text: "hello" },
  { timeoutMs: 5_000 }, // this call only
);
if (result.isFailure && result.error.code === "NETWORK_TIMEOUT") {
  // The provider may still deliver it: check its status before resending.
}
```

The second argument also takes an `AbortSignal` and a `fetch` implementation, which are passed to the provider. `KMsg` gives the provider a signal that aborts when your signal aborts or the timeout passes. A timeout fails the send with `NETWORK_TIMEOUT` (`details.timeoutMs`), which is retryable; your own abort fails it with `REQUEST_ABORTED`. KMsg goes by which of the two fired. SOLAPI is the exception: once its SDK has sent the request, an abort or timeout is `REQUEST_ABORTED` with `details.requestSent: true`, because the SDK may still send the message.

- The timeout applies to each provider call: in a batch, to each message, not to the whole batch. A batch shares the options. Hooks and persistence are not counted.
- A timed-out request may still have reached the provider and be delivered. With [idempotency](#idempotent-sends), its key is held as an unknown outcome (with the default `onUnknownOutcome: "hold"`), so a retry with the same key is not sent again.
- Providers declare what they honor in `provider.transportCapabilities` (`abortSignal`, `injectableFetch`). If a provider ignores the signal, `KMsg` stops waiting for it at the timeout (or when your signal aborts, while a timeout is set) and drops its later result. The request keeps running and may still deliver the message.
- The job queue processor (`JobProcessor`) calls providers directly, so `KMsg`'s timeout does not apply to it. `BulkSender` sends through `KMsg` and gets it.

## Idempotent Sends

Give a send an `idempotencyKey` and configure a store, and retrying it cannot
send the message twice:

```ts
import { InMemoryIdempotencyStore, KMsg } from "@k-msg/messaging";

const kmsg = new KMsg({
  providers: [provider],
  idempotency: { store: new InMemoryIdempotencyStore() }, // ttlMs: 24h default
});

const result = await kmsg.send({
  to: "01012345678",
  text: "[K-OTP] 인증번호 123456",
  idempotencyKey: `otp:${requestId}`,
});
```

A second send with the same key within `ttlMs`:

| First send                                                                                                                | Second send                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| succeeded                                                                                                                 | returns the first result (same `messageId`), with an `IDEMPOTENT_REPLAY` warning; nothing is sent and no hooks fire                                                                          |
| still in flight                                                                                                           | fails with `IDEMPOTENCY_CONFLICT`, `details.reason: "IN_PROGRESS"`                                                                                                                           |
| refused (`INVALID_REQUEST`, `AUTHENTICATION_FAILED`, `INSUFFICIENT_BALANCE`, `TEMPLATE_NOT_FOUND`, `RATE_LIMIT_EXCEEDED`) | is sent: a refusal frees the key                                                                                                                                                             |
| failed without proof it was not sent (`PROVIDER_ERROR`, network errors, timeouts)                                         | fails with `IDEMPOTENCY_CONFLICT`, `details.reason: "OUTCOME_UNKNOWN"` and the first `messageId`, so you can check its delivery status. `onUnknownOutcome: "release"` sends it again instead |
| a different request (other text, recipient, template, ...)                                                                | fails with `IDEMPOTENCY_CONFLICT`, `details.reason: "KEY_REUSED"`                                                                                                                            |

Without a store the key is ignored. Keys apply to `send()` and `send([...])`;
the job queue processor sends without them.

`InMemoryIdempotencyStore` is process-local: its keys are lost when the
process restarts and are not shared with other processes or instances, so a
retry that reaches another instance, or comes after a restart, is sent again.
It suits tests and a single long-running process. When several instances send,
or keys must survive a restart, implement `IdempotencyStore` on shared storage
(no persistent store ships yet): `claim` must be atomic (an insert that does
nothing on conflict and replaces only an expired row, or a single-writer object
such as a Durable Object), and records are plain JSON with epoch-millisecond
times. Check your store against the contract tests in
[`idempotency-store-contract.ts`](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/test-utils/idempotency-store-contract.ts)
(`describeIdempotencyStoreContract`). A store that cannot claim fails the send with
`UNKNOWN_ERROR` (`details.reason: "IDEMPOTENCY_STORE_UNAVAILABLE"`) before
anything is sent; a store that cannot settle is logged and the send result
stands.

## ALIMTALK Fallback Text

`failover.fallbackContent` and `failover.fallbackTitle` take the same `#{variable}` placeholders as SMS text, filled in from the message's `variables`. When `fallbackChannel` is omitted, `KMsg` sets it from the filled-in text: `lms` if it is longer than `defaults.sms.autoLmsBytes`, otherwise `sms`.

```ts
await kmsg.send({
  type: "ALIMTALK",
  to: "01012345678",
  templateId: "ORDER_SHIPPED",
  variables: { name: "Kim", orderId: "A-1024" },
  failover: {
    enabled: true,
    fallbackTitle: "Order shipped",
    // Sent as "Kim, order A-1024 has shipped." if the AlimTalk fails.
    fallbackContent: "#{name}, order #{orderId} has shipped.",
  },
});
```

## Delivery Tracking (PULL)

After a message is accepted by a provider (including scheduled sends), you can **poll provider status APIs** to
reconcile delivery state and update your internal records.

`DeliveryTrackingService` is storage-backed and supports:

- In-memory store (runtime-neutral default)
- SQLite/Bun.SQL via `@k-msg/messaging/adapters/bun`
- Cloudflare SQL/KV/R2/DO via `@k-msg/messaging/adapters/cloudflare`

```ts
import {
  createDeliveryTrackingHooks,
  DeliveryTrackingService,
  InMemoryDeliveryTrackingStore,
} from "@k-msg/messaging/tracking";
import { KMsg } from "@k-msg/messaging";
import { SolapiProvider } from "@k-msg/provider/solapi";

const providers = [
  new SolapiProvider({
    apiKey: process.env.SOLAPI_API_KEY!,
    apiSecret: process.env.SOLAPI_API_SECRET!,
  }),
];

const tracking = new DeliveryTrackingService({
  providers,
  store: new InMemoryDeliveryTrackingStore(),
});

const kmsg = new KMsg({
  providers,
  hooks: createDeliveryTrackingHooks(tracking),
});

// On successful send, providerMessageId is recorded into the tracking store.
await kmsg.send({ to: "01012345678", text: "hello" });

// Run as a cron/worker loop
tracking.start();
// or single pass (manual/cron)
await tracking.runOnce();
```

`runOnce()` stores every update it can. If the store rejects one record's update (for example, a value its column cannot hold), the rest of the batch is still stored, the rejected record is checked again after its next backoff delay, and `runOnce()` then rejects with an `AggregateError` listing the failures.

To react when a status changes, for example to notify a webhook, pass `onStatusChange`. It receives a copy of each changed record as stored, one at a time and in order, after the poll finishes; if it throws, polling continues and the error goes to `onStatusChangeError` (or `console.error`). Delivery is best effort: a change whose callback throws is not retried, and one stored just before the process stops is not reported, so reconcile with the stored records when none may be missed. Services polling the same store can also each report a change, so make the callback idempotent, for example by message id and status. `await tracking.runOnce()` resolves once its changes have been delivered, so a cron or request handler that awaits it does not end before they run. A callback can call `runOnce()` itself; that call resolves once the poll's changes are queued, since they are delivered after the callback.

```ts
const tracking = new DeliveryTrackingService({
  providers,
  store: new InMemoryDeliveryTrackingStore(),
  onStatusChange: async ({ record, previousStatus }) => {
    // Your code, e.g. a POST to your webhook endpoint.
    await notifyStatus(record.messageId, previousStatus, record.status);
  },
});
```

`MockProvider` from `@k-msg/provider` reports each message it sent as `DELIVERED` (change it with `setDeliveryStatus`), so tracking can run without real credentials.

### Polls with a Time Limit

`runOnce()` takes the same second argument as `send()` and passes it to each status query. Its `signal` also bounds the poll: once it aborts, no more queries start, those still running are cancelled, and `runOnce()` stores the statuses it has and returns. Records it did not finish stay due for the next poll.

```ts
// For example from a cron trigger that must finish within 30 seconds.
await tracking.runOnce({ signal: AbortSignal.timeout(25_000) });
```

### Several Pollers on One Store

When services share a store, as several instances or overlapping cron runs do, each poll leases the records it takes: until it stores their next check, other polls skip them, so a message is not queried, or sent a fallback, twice at once. A poll stores each result only while it still holds the record, so one that ran past its lease cannot overwrite a newer result, and a poll that stops early hands back the records it did not finish. The SQL stores and `InMemoryDeliveryTrackingStore` lease records; the KV, R2, and Durable Object stores do not, and a custom store can by implementing `leaseDue`, `patchLeased`, and optionally `releaseLeases`. On MySQL a lease needs a transaction: `BunSqlDeliveryTrackingStore` runs one, and with a client passed to `HyperdriveDeliveryTrackingStore` that has no `transaction` function, polls do not lease and `patchLeased()` rejects. A lease a poll cannot hand back, for example because its process died, runs out after `polling.leaseMs` (5 minutes); `leaseMs: 0` turns leasing off. A lease that runs out before the store even returns the records holds nothing, so that poll leaves them and `runOnce()` rejects; raise `leaseMs` if it keeps happening.

### Shutting Down

`close()` stops the timer and stops a poll in progress, including one still setting up the store, as if its signal had aborted, waits for that poll to store the statuses it has, and then closes the store. It does not wait for status changes still being delivered to `onStatusChange`, and it waits for a fallback send in progress unless the sender passes on the signal it is given (see below). When a poll that `start()` runs fails, the error is logged once through the `@k-msg/core` logger and the next tick polls again; a tick that comes while a poll is still running is skipped.

```ts
process.once("SIGTERM", () => {
  void tracking.close();
});
```

### Recording Errors

The hooks from `createDeliveryTrackingHooks` record each message a provider accepts. When recording fails, the send still succeeds but the message will not be polled; the error goes to `onRecordError`, or without it to `KMsg`'s `onHookError` (`console.error` if that is not set either). `onError` receives only failed sends, with their hook context.

```ts
const kmsg = new KMsg({
  providers,
  hooks: createDeliveryTrackingHooks(tracking, {
    onRecordError: (error, { context }) => {
      console.error(`Message ${context.messageId} will not be tracked`, error);
    },
  }),
});
```

### Bun SQLite Example

```ts
import { DeliveryTrackingService } from "@k-msg/messaging/tracking";
import { SqliteDeliveryTrackingStore } from "@k-msg/messaging/adapters/bun";

const tracking = new DeliveryTrackingService({
  providers,
  store: new SqliteDeliveryTrackingStore({ dbPath: "./kmsg.sqlite" }),
});
```

### Cloudflare D1/KV/R2/DO Example

```ts
import { DeliveryTrackingService } from "@k-msg/messaging/tracking";
import {
  createD1DeliveryTrackingStore,
  createKvDeliveryTrackingStore,
} from "@k-msg/messaging/adapters/cloudflare";

// D1
const d1Store = createD1DeliveryTrackingStore(env.DB);

// KV (or use createR2DeliveryTrackingStore / createDurableObjectDeliveryTrackingStore)
const kvStore = createKvDeliveryTrackingStore(env.KMSG_KV);

const tracking = new DeliveryTrackingService({
  providers,
  store: d1Store, // swap to kvStore as needed
});
```

### SQL Schema (D1/Postgres/MySQL)

`createD1DeliveryTrackingStore()` and `HyperdriveDeliveryTrackingStore` share the same logical table/index schema.
`DeliveryTrackingService.init()` creates these automatically.

Each new store runs those `CREATE ... IF NOT EXISTS` statements before its first query, which in a Worker means every request. When migrations create the schema (for example from `buildDeliveryTrackingSchemaSql()`), pass `initializeSchema: false` to skip them. The SQLite and Bun.SQL stores take the same option; see [Creating the schema with migrations](#creating-the-schema-with-migrations).

The SQL job queues (`createD1JobQueue()`, `createDrizzleJobQueue()`, `HyperdriveJobQueue`) create their `kmsg_jobs` table and indexes the same way and take the same option. Migrations can create that schema from `buildJobQueueSchemaSql()`. `HyperdriveJobQueue` takes a table name or `{ tableName, initializeSchema }` as its second argument.

```ts
const store = createD1DeliveryTrackingStore(env.DB, {
  initializeSchema: false,
});
const queue = createD1JobQueue(env.DB, { initializeSchema: false });
```

Tracking table/index defaults are generated from the adapter schema spec:

<!-- tracking-schema-summary:start -->
- Tracking table default: `kmsg_delivery_tracking` (override with `tableName`)
- Primary key: `message_id`
- Core columns: `provider_id`, `provider_message_id`, `type`, `to`, `from`, `status`
- Time columns: `requested_at`, `status_updated_at`, `next_check_at`, `sent_at`, `delivered_at`, `failed_at`, `last_checked_at`, `scheduled_at`
- Meta columns: `attempt_count`, `provider_status_code`, `provider_status_message`, `last_error`, `metadata`
- `raw` column is disabled by default (`storeRaw: false`) and enabled only when `storeRaw: true` is set.
- Index: `idx_kmsg_delivery_due(status, next_check_at)`
- Index: `idx_kmsg_delivery_provider_msg(provider_id, provider_message_id)`
- Index: `idx_kmsg_delivery_requested_at(requested_at)`
<!-- tracking-schema-summary:end -->

Notes by dialect:

- D1 (SQLite): JSON fields are stored as `TEXT`
- Postgres: JSON fields are stored as `JSONB` documents, so SQL can read them (`last_error->>'code'`); `typeStrategy: { json: "text" }` stores them as `TEXT` instead. `JSONB` cannot hold NUL characters or unpaired surrogates, so those are stored as U+FFFD
- MySQL: JSON fields are stored as `JSON` (`TEXT` with `typeStrategy: { json: "text" }`). MySQL cannot index `TEXT` columns, so the primary key and the indexed columns are `VARCHAR` whatever `typeStrategy` says:
  - `message_id`, `provider_id`, `provider_message_id`, and with field encryption `to_hash` and `from_hash`: `VARCHAR(255)` (`message_id` is `VARCHAR(36)` with `messageId: "uuid"`)
  - `status`, and with field encryption `retention_class`: `VARCHAR(64)`
- `provider_status_message` and `metadata_enc` (encrypted metadata) are `TEXT` on every dialect. The other short text columns follow `typeStrategy.shortText` (`VARCHAR(64)` on Postgres and MySQL by default), except the indexed ones on MySQL

Queue table (when using `HyperdriveJobQueue` / `createD1JobQueue`): `kmsg_jobs`

- Primary key: `id`
- Main columns: `type`, `data`, `status`, `priority`, `attempts`, `max_attempts`, `delay`
- Time columns: `created_at`, `process_at`, `completed_at`, `failed_at`
- Meta columns: `error`, `metadata`
- While a job is processing under a lease (`leaseMs`), `process_at` holds when the lease ends (see SQL Job Queues below).

Queue indexes:

- `idx_kmsg_jobs_dequeue(status, priority, process_at, created_at)`
- `idx_kmsg_jobs_id(id)`

SQLite and D1 need index names to be unique per database, and Postgres per schema. A second queue table in the same one needs its own names, or its `CREATE INDEX IF NOT EXISTS` statements find the first table's indexes and skip. Pass `indexNames` to the queue (and to `buildJobQueueSchemaSql()`), or `queueIndexNames` to `buildCloudflareSqlSchemaSql()`, `initializeCloudflareSqlSchema()`, and `renderDrizzleSchemaSource()`.

```ts
const otpQueue = createD1JobQueue(env.DB, {
  tableName: "otp_jobs",
  indexNames: { dequeue: "idx_otp_jobs_dequeue", id: "idx_otp_jobs_id" },
});
```

`delay` holds milliseconds, so it is `BIGINT` on Postgres and MySQL (`INTEGER` on SQLite, which is 64-bit). Earlier versions made it a 32-bit `INTEGER` there, so a job delayed by 2^31 ms (about 24.9 days) or more could not be enqueued: the insert failed as out of range. `CREATE TABLE IF NOT EXISTS` leaves an existing table as it is, so widen the column:

```sql
-- Postgres
ALTER TABLE kmsg_jobs ALTER COLUMN delay TYPE BIGINT;

-- MySQL: MODIFY restates the column, so keep NOT NULL and the default
ALTER TABLE kmsg_jobs MODIFY delay BIGINT NOT NULL DEFAULT 0;
```

MySQL without strict mode stored such delays as 2147483647 instead. Those jobs still run on time, since `process_at` is `BIGINT`; only the `delay` they report is wrong.

### Schema Utility API (Cloudflare Adapter)

```ts
import {
  buildCloudflareSqlSchemaSql,
  buildDeliveryTrackingSchemaSql,
  buildJobQueueSchemaSql,
  initializeCloudflareSqlSchema,
  renderDrizzleSchemaSource,
} from "@k-msg/messaging/adapters/cloudflare";

// SQL DDL string
const ddl = buildCloudflareSqlSchemaSql({
  dialect: "postgres",
  target: "both",
});

// Idempotent runtime initializer (duplicate/exists errors are ignored only for that case)
await initializeCloudflareSqlSchema(client, { target: "both" });

// Drizzle schema source (TypeScript string)
const drizzleSource = renderDrizzleSchemaSource({
  dialect: "postgres",
  target: "both",
});
```

Given the same options, the Drizzle schema declares the same column types, keys and indexes as the SQL DDL.

### Creating the schema with migrations

The `CREATE ... IF NOT EXISTS` statements a SQL tracking store runs on first use need the `CREATE` privilege even when the table exists, so a least-privilege role fails with `permission denied for schema public` or `must be owner of table`. In production, create the table with a migration and turn them off:

```ts
import {
  buildDeliveryTrackingSchemaSql,
  HyperdriveDeliveryTrackingStore,
} from "@k-msg/messaging/adapters/cloudflare";

// Commit the output as a migration. Build it from the options the store uses,
// so the two cannot drift apart.
const migration = buildDeliveryTrackingSchemaSql({ dialect: "postgres" });

const store = new HyperdriveDeliveryTrackingStore(client, {
  initializeSchema: false,
});
```

`createD1DeliveryTrackingStore`, `createDrizzleDeliveryTrackingStore`, `SqliteDeliveryTrackingStore` and `BunSqlDeliveryTrackingStore` take the same option. With it, the migration is the source of truth for the schema.

#### Upgrading tables created by earlier versions

- `provider_status_message` was `VARCHAR(64)` on Postgres and MySQL, so a longer provider message failed its status update. Widen it:

  ```sql
  -- Postgres
  ALTER TABLE kmsg_delivery_tracking ALTER COLUMN provider_status_message TYPE TEXT;
  -- MySQL
  ALTER TABLE kmsg_delivery_tracking MODIFY provider_status_message TEXT;
  ```

- On Postgres, rows written through postgres.js or Bun.SQL hold each `JSONB` value as a JSON string containing the JSON text, which SQL JSON operators cannot read.
  - `last_error`, `metadata`, `metadata_hashes` and the queue's `metadata` always hold objects, so the store and queue read those old strings as the objects they contain. To query old rows in SQL, convert them:

    ```sql
    UPDATE kmsg_delivery_tracking
    SET last_error = (last_error #>> '{}')::jsonb
    WHERE jsonb_typeof(last_error) = 'string';

    UPDATE kmsg_delivery_tracking
    SET metadata = (metadata #>> '{}')::jsonb
    WHERE jsonb_typeof(metadata) = 'string';
    ```

    With field encryption, convert `metadata_hashes` the same way.
  - `raw` and the queue's `data` may hold any JSON value, strings included, so they read back exactly as stored: an old row's value comes back as its JSON text. Convert those rows once, with the same `UPDATE` for `raw` and for `kmsg_jobs` `data` and `metadata`, after stopping the processes that run the earlier version (they cannot read converted rows) and before starting this one. Run it only on rows that postgres.js or Bun.SQL wrote, since every one of those is a JSON string. For the queue, you can instead let the old version finish its jobs first.

- On MySQL, the SQL schema could not be created with the default `typeStrategy` (error 1170), so existing tables were made with `typeStrategy: { messageId: "varchar", id: "varchar" }` or from the Drizzle schema. Both keep working:
  - The SQL schema for that `typeStrategy` has not changed, apart from `metadata_enc` (below). You can keep passing it, or drop it: without it, new tables with field encryption get `TEXT` instead of `VARCHAR(255)` for the columns no index covers, and existing tables work either way.
  - The Drizzle schema of earlier versions declared `varchar(255)` for every id column and `text` for JSON columns. It now follows `typeStrategy`, so drizzle-kit generates a migration: JSON columns become `json`, and with field encryption the columns no index covers (`to_enc`, `to_masked`, `from_enc`, `from_masked`, `metadata_enc`, `crypto_kid`) become `text`. The stored values convert as they are. To keep the rest of the table as it is, pass `typeStrategy: { id: "varchar", json: "text" }` to `renderDrizzleSchemaSource()` and to the store.
- `metadata_enc` followed `typeStrategy.id`, so it was `VARCHAR(255)` with `id: "varchar"` on Postgres and MySQL, and in both kinds of MySQL table above. With metadata encryption (`fields.metadata: "encrypt"`), that rejects encrypted metadata longer than 255 characters (MySQL error 1406, Postgres `value too long`); metadata JSON of about 110 characters is enough. The column is now `TEXT` whatever `typeStrategy` says. Widen existing tables:

  ```sql
  -- Postgres
  ALTER TABLE kmsg_delivery_tracking ALTER COLUMN metadata_enc TYPE TEXT;
  -- MySQL
  ALTER TABLE kmsg_delivery_tracking MODIFY metadata_enc TEXT;
  ```

### Drizzle Adapter Factories

```ts
import {
  createDrizzleDeliveryTrackingStore,
  createDrizzleJobQueue,
} from "@k-msg/messaging/adapters/cloudflare";

const trackingStore = createDrizzleDeliveryTrackingStore({
  dialect: "postgres",
  db, // drizzle db with execute()/transaction()
});

const queue = createDrizzleJobQueue({
  dialect: "postgres",
  db,
});
```

### KV, R2 and Durable Object Job Queues

`createDurableObjectJobQueue`, `createKvJobQueue` and `createR2JobQueue` store each job as JSON under `keyPrefix` (default `kmsg/jobs`). Only the Durable Object queue can run message jobs with `MessageJobProcessor`: its checkpoints are serialized by the object. KV and R2 queues report `supportsCheckpoints: false`.

- With `leaseMs`, `dequeue()` leases the job it returns for that long. Without it, a job whose worker stopped mid-job, for example in a deploy, stays `processing` forever. If a leased job is neither completed nor failed in time, the next `dequeue()` counts the lost attempt as failed (`error: "LEASE_EXPIRED"`, exported as `JOB_LEASE_EXPIRED`) and makes the job due again, or fails it when no attempts are left, then calls `onLeaseExpired(job)`. It calls it before it leases the job it returns, so a slow callback does not shorten that lease.
  - A job that is already `processing` without a lease, such as one taken by an earlier version, gets a lease when `dequeue()` first sees it.
  - Leases are only renewed by `checkpoint()`, which message jobs call before every recipient: set `leaseMs` above the longest time a job can take between checkpoints (for a message job, one send). A worker that outlives its lease can still complete or fail the job while another worker has it, unless the caller passes `{ attempt }` to `complete()` or `fail()`, as `MessageJobProcessor` does.
  - `dequeue({ running })` leaves the jobs its caller is still running alone: it neither hands them out again nor counts their lease as lost. `JobProcessor` passes the jobs it is running, so a handler that outlives its lease is not run twice by the same processor.
- `nextDueAt()` returns when `dequeue()` next has work: a pending job's due time or a lease's end. Set an alarm for it instead of polling. A time in the past means `dequeue()` has work now, even if only to fail a job whose lease ran out, so call `dequeue()` rather than checking `size()`.
- `complete(jobId, result)` keeps `result` on the job, for example the provider's message id. A result that JSON cannot hold, or that is too large for the storage, is logged and dropped rather than failing the completion. `fail()` never reopens a completed job.
- `cleanupTerminal({ olderThan })` removes only jobs that finished before `olderThan`, so a finished job stays readable for a while.
- On Durable Objects, reads take the values from the storage listing, a page at a time, instead of one `get()` per job. `dequeue()` still reads every stored job, so clean up finished jobs regularly.

For example, a Durable Object that sends from its alarm:

```ts
import { DurableObject } from "cloudflare:workers";
import { createDurableObjectJobQueue } from "@k-msg/messaging/adapters/cloudflare";

export class SendQueue extends DurableObject<Env> {
  private readonly queue = createDurableObjectJobQueue<SendInput>(
    this.ctx.storage,
    // Sends time out after 10 seconds, so a minute is plenty.
    { leaseMs: 60_000 },
  );

  async alarm(): Promise<void> {
    for (
      let job = await this.queue.dequeue();
      job;
      job = await this.queue.dequeue()
    ) {
      const result = await kmsg.send(job.data, {
        signal: AbortSignal.timeout(10_000),
      });
      if (result.isSuccess) {
        await this.queue.complete(job.id, {
          providerMessageId: result.value.providerMessageId,
        });
      } else {
        await this.queue.fail(job.id, result.error.code, {
          enabled: ErrorUtils.isRetryable(result.error),
          delayMs: 5_000,
        });
      }
    }

    // Keep finished jobs readable for a day.
    await this.queue.cleanupTerminal({
      olderThan: new Date(Date.now() - 24 * 60 * 60_000),
    });
    const next = await this.queue.nextDueAt();
    if (next) await this.ctx.storage.setAlarm(next);
  }
}
```

### SQL Job Queues

`HyperdriveJobQueue` (which `createD1JobQueue()` and `createDrizzleJobQueue()` return) and `SQLiteJobQueue` (`@k-msg/messaging/adapters/bun`) take the same `leaseMs` and `onLeaseExpired` options as the queues above, and have `nextDueAt()` and `cleanupTerminal({ olderThan })`. Leases are off unless `leaseMs` is set.

- The lease needs no new column. While a job is processing under a lease, its `process_at` (and `processAt`) holds when the lease ends, as does `leaseExpiresAt`.
- `dequeue()` settles expired leases and takes the next job so that no other `dequeue()` gets the same job or settles the same lease. As above, it leaves the jobs in `running` alone and calls `onLeaseExpired` before it leases the job it returns.
  - Postgres: one statement, which skips rows another worker has locked (`FOR UPDATE SKIP LOCKED`). With `onLeaseExpired`, one statement settles the leases and another takes the job once the callbacks have run.
  - SQLite and D1: two statements, each atomic under SQLite's write lock.
  - MySQL: a transaction that locks the rows it changes, at any isolation level, so give the client `transaction()`. Without it, a lease two workers settle at once can be reported to both, and without leases a job can go to two workers.
- A job already `processing` when you set `leaseMs`, taken by an earlier version or by a queue without `leaseMs`, looks like one whose lease has expired: the next `dequeue()` makes it due again at once. Turn leases on when no worker without them is in the middle of a job, and give every queue on a table the same setting.
- `fail()` never reopens a completed job, and counts the attempt in SQL, so an attempt that a lease expiry counted meanwhile is kept.
- `complete(jobId, result)` does not keep `result`: the table has no column for it.

For example, a Worker that sends from a Cron Trigger:

```ts
import { createD1JobQueue } from "@k-msg/messaging/adapters/cloudflare";

export default {
  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    const queue = createD1JobQueue<SendInput>(env.DB, {
      initializeSchema: false,
      // Sends time out after 10 seconds, so a minute is plenty.
      leaseMs: 60_000,
      onLeaseExpired: (job) =>
        console.warn("lease expired", job.id, job.status),
    });

    for (let job = await queue.dequeue(); job; job = await queue.dequeue()) {
      const result = await kmsg.send(job.data, {
        signal: AbortSignal.timeout(10_000),
      });
      if (result.isSuccess) {
        await queue.complete(job.id);
      } else {
        await queue.fail(job.id, result.error.code, {
          enabled: ErrorUtils.isRetryable(result.error),
          delayMs: 5_000,
        });
      }
    }

    // Keep finished jobs readable for a day.
    await queue.cleanupTerminal({
      olderThan: new Date(Date.now() - 24 * 60 * 60_000),
    });
  },
};
```

Every queue in this package now has `nextDueAt()` and `cleanupTerminal(options)`, which the `JobQueue` interface declares as optional for queues of your own. `Job` has `leaseExpiresAt`, and `@k-msg/messaging/queue` exports `JOB_LEASE_EXPIRED` and the `JobLeaseOptions` and `JobQueueCleanupOptions` types.

### Tracking Schema Customization

`storeRaw` defaults to `false`. Enable it only when you explicitly need provider raw payload storage.

```ts
import {
  buildDeliveryTrackingSchemaSql,
  getDeliveryTrackingSchemaSpec,
  HyperdriveDeliveryTrackingStore,
} from "@k-msg/messaging/adapters/cloudflare";

const trackingOptions = {
  tableName: "message_delivery_tracking",
  columnMap: {
    messageId: "id",
    nextCheckAt: "next_check_at_ms",
  },
  typeStrategy: {
    messageId: "uuid",
    timestamp: "bigint",
  },
  storeRaw: true,
} as const;

// `client` is a Postgres CloudflareSqlClient, for example over Hyperdrive.
const store = new HyperdriveDeliveryTrackingStore(client, trackingOptions);
const ddl = buildDeliveryTrackingSchemaSql({
  dialect: "postgres",
  ...trackingOptions,
});
const spec = getDeliveryTrackingSchemaSpec(trackingOptions);
```

`typeStrategy.timestamp` sets the type of the time columns (`requested_at`, `next_check_at`, and the other `*_at` columns):

| `timestamp`        | Postgres      | MySQL    | SQLite / D1 |
| ------------------ | ------------- | -------- | ----------- |
| `bigint` (default) | `BIGINT`      | `BIGINT` | `INTEGER`   |
| `integer`          | `BIGINT`      | `BIGINT` | `INTEGER`   |
| `date`             | `TIMESTAMPTZ` | `BIGINT` | `INTEGER`   |

The stores write epoch milliseconds to numeric time columns and `Date`s to `TIMESTAMPTZ`. Epoch milliseconds (about 1.8 × 10¹² today) need 64 bits. SQLite's `INTEGER` has them, but `INTEGER` on Postgres and MySQL is 32-bit, so `integer` is an alias of `bigint`.

Earlier versions gave `integer` 32-bit `INTEGER` columns on Postgres and MySQL, which reject every insert as out of range. `CREATE TABLE IF NOT EXISTS` leaves an existing table as it is, so widen its time columns, using your `tableName` and `columnMap` names:

```sql
-- Postgres
ALTER TABLE kmsg_delivery_tracking
  ALTER COLUMN requested_at TYPE BIGINT,
  ALTER COLUMN status_updated_at TYPE BIGINT,
  ALTER COLUMN next_check_at TYPE BIGINT,
  ALTER COLUMN sent_at TYPE BIGINT,
  ALTER COLUMN delivered_at TYPE BIGINT,
  ALTER COLUMN failed_at TYPE BIGINT,
  ALTER COLUMN last_checked_at TYPE BIGINT,
  ALTER COLUMN scheduled_at TYPE BIGINT;

-- MySQL: MODIFY restates each column, so keep NOT NULL where it was
ALTER TABLE kmsg_delivery_tracking
  MODIFY requested_at BIGINT NOT NULL,
  MODIFY status_updated_at BIGINT NOT NULL,
  MODIFY next_check_at BIGINT NOT NULL,
  MODIFY sent_at BIGINT,
  MODIFY delivered_at BIGINT,
  MODIFY failed_at BIGINT,
  MODIFY last_checked_at BIGINT,
  MODIFY scheduled_at BIGINT;
```

MySQL without strict mode did not reject those inserts: it stored every time as 2147483647, which reads back as 1970-01-25, and widening the columns keeps that value. Polling marks each such row that is not yet final `UNKNOWN` (`TRACKING_TIMEOUT`) without asking the provider, because its `requested_at` reads as older than `maxTrackingDurationMs`. The real times are lost, so in the same migration delete those rows, or restore them from your own send records:

```sql
-- MySQL without strict mode: rows whose times were clamped
DELETE FROM kmsg_delivery_tracking WHERE requested_at = 2147483647;
```

If you keep a Drizzle schema rendered by `renderDrizzleSchemaSource()`, render it again: its time columns are now `bigint(..., { mode: "number" })` for `integer` too.

### Supported Drizzle Versions

| `@k-msg/messaging` | Supported `drizzle-orm` |
| ------------------ | ----------------------- |
| `0.19.x`           | `^0.44.0                |     | ^0.45.0 |     | >=1.0.0-beta <1.0.0` |

Compatibility for this line is validated in CI against the `drizzle-compat` matrix:

<!-- drizzle-compat-matrix:start -->
- `drizzle-orm@0.44.7`
- `drizzle-orm@0.45.2`
- `drizzle-orm@beta`
<!-- drizzle-compat-matrix:end -->

## Tracking-based API failover

When provider-native ALIMTALK failover is unsupported or partial, you can enable tracking-based API failover.

- Triggers only for `ALIMTALK` with `failover.enabled === true`
- Triggers only for sends whose provider returned a `FAILOVER_UNSUPPORTED_PROVIDER` or `FAILOVER_PARTIAL_PROVIDER` warning
- Triggers only when tracking status is `FAILED` and classified as non-Kakao-user failure
- Attempts fallback exactly once per original message
- Sends SMS or LMS as `fallbackChannel` says; a record without one (not sent through `KMsg`) goes as LMS when its text is over 90 bytes
- A stopped poll (its signal aborted, or `close()`) starts no fallback send: the record stays as the poll found it, or is put back that way if the poll had already stored the failure, and the next poll sends it
- The sender's second argument has a `signal` that aborts when the poll is stopped. Pass it to the send so that `close()` does not wait for it; a send cancelled that way is recorded as a failed attempt
- Requires providers with `getDeliveryStatus()` support

The service does not resend what a provider already sent itself: IWINV, and SOLAPI when the AlimTalk has a sender number (`from` or `defaultFrom`), return no such warning; Aligo returns one but has no `getDeliveryStatus()`, so its records never reach `FAILED`. The example below leaves SOLAPI without a sender and adds it to the fallback instead.

```ts
import {
  createDeliveryTrackingHooks,
  DeliveryTrackingService,
} from "@k-msg/messaging/tracking";
import { KMsg } from "@k-msg/messaging";
import { SolapiProvider } from "@k-msg/provider/solapi";

const providers = [
  // No defaultFrom: SOLAPI cannot replace the AlimTalk itself, so the
  // tracking service sends the fallback.
  new SolapiProvider({
    apiKey: process.env.SOLAPI_API_KEY!,
    apiSecret: process.env.SOLAPI_API_SECRET!,
    kakaoPfId: process.env.SOLAPI_KAKAO_PF_ID!,
  }),
];

let kmsg!: KMsg;
const tracking = new DeliveryTrackingService({
  providers,
  apiFailover: {
    // Re-send fallback SMS/LMS through the same KMsg pipeline. The poll's
    // signal lets close() cancel the send, and the timeout keeps a stalled
    // send from holding a poll.
    sender: (input, { signal }) =>
      kmsg.send(
        { ...input, from: "01000000000" },
        { signal, timeoutMs: 10_000 },
      ),
  },
});

kmsg = new KMsg({
  providers,
  hooks: createDeliveryTrackingHooks(tracking),
});

await kmsg.send({
  type: "ALIMTALK",
  to: "01012345678",
  templateId: "AUTH_OTP",
  variables: { code: "123456" },
  failover: {
    enabled: true,
    fallbackChannel: "sms",
    fallbackContent: "[안내] 카카오톡 미사용자로 SMS 대체 발송",
  },
});
```

