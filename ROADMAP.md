# k-msg Roadmap (Checklist)

> Last validated: 2026-12-07
> This is a working checklist, not a fixed timeline.

## Validation Summary (Code-Checked)

### Implemented

- [x] Unified entry point `KMsg` with `send()`
- [x] Batch sending via `send([...])`, and `BulkMessageSender` for retries and a concurrency limit
- [x] Routing basics: `providerId`, `routing.byType`, `defaultProviderId`, `first | round_robin`
- [x] Type-based message model (SMS/LMS/MMS/ALIMTALK/FRIENDTALK/NSA/VOICE/FAX/RCS)
- [x] ALIMTALK failover option normalization + warning codes
- [x] Tracking-based API failover flow (`DeliveryTrackingService`)
- [x] Queue/retry foundations (`SQLiteJobQueue`, `MessageRetryHandler`)
- [x] Built-in providers: Solapi / IWINV / Aligo / Mock
- [x] Provider error metadata (`providerErrorCode`, `providerErrorText`, `httpStatus`, `retryAfterMs`) and retry classification (`ErrorUtils.classifyForRetry`, `ErrorRetryPolicy`)
- [x] Send lifecycle hooks (`onBeforeSend`, `onSuccess`, `onError`, `onQueued`, `onRetryScheduled`, `onFinal`)
- [x] Delivery status reports the provider's own fallback result (`DeliveryFallbackResult`, `fallbackGraceMs`)
- [x] RCS sends: SOLAPI RCS types and IWINV RCS templates (`RCS_TPL`), with `RcsFailoverOptions`
- [x] Job queue leases with attempt fencing (SQLite, SQL/Drizzle, KV, R2, Durable Object queues)
- [x] Field crypto v1 for tracking and webhook stores, with a migration CLI (`k-msg db tracking migrate`)
- [x] Webhook runtime (`WebhookRuntimeService`, Cloudflare D1 adapter, `verifyWebhookRequest`)
- [x] Runtime adapters for Bun, Node, and Cloudflare (`k-msg/adapters/*`)
- [x] Provider onboarding specs and `k-msg providers doctor`
- [x] Idempotent sends: `idempotencyKey`, `KMsgConfig.idempotency`, the `IdempotencyStore` contract and `InMemoryIdempotencyStore`
- [x] Provider-call timeouts: `KMsgConfig.timeoutMs` (30 seconds by default) and a per-call `timeoutMs`

### Partial / Needs Hardening

- [ ] Observability contract is standardized (trace/span/event schema) — partial: send hooks and webhook event types exist; no trace/span schema
- [ ] Dynamic routing policy (quality/cost/health-aware)
- [ ] Common template lifecycle (`draft/review/publish`) — partial: `TemplateLifecycleService` covers create/update/delete/list and provider inspection; no draft/publish states
- [ ] Operations KPI/reporting scenarios are standardized — partial: `DeliveryTrackingAnalyticsService` reports from tracking records
- [ ] Shared idempotency stores (D1/SQL/KV) and keys on the job queue path — partial: only the process-local `InMemoryIdempotencyStore` ships (shared stores implement the `IdempotencyStore` contract); `KMsg.send` paths only

### Not Implemented Yet

- [ ] `schedule()` contract on common `KMsg` API
- [ ] Policy DSL routing model
- [ ] Template versioning/approval workflow
- [ ] SLO/error-budget operation documents

---

## Candidate Work Items (Editable)

### P1 (Near-term, high impact)

- [ ] Define error taxonomy (retryable/non-retryable, user/system cause) — partial: retryable/non-retryable classification ships; no user/system cause dimension
- [x] Define minimum observability fields and event names (`HookContext`, `KMsgObserverHook`, webhook `message.*` events)
- [x] Draft idempotency storage interface + TTL/collision rules (`IdempotencyStore`, `ttlMs`, `KEY_REUSED`)
- [ ] Clarify docs: "currently supported" vs "planned"

### P2 (After P1 stabilizes)

- [ ] Add policy-based routing layer on top of current routing
- [ ] Unify fallback policy model across channels/providers — partial: AlimTalk and RCS share one failover option shape
- [ ] Standardize bulk result summary format for operations

### P3 (Optional expansion)

- [ ] Add `schedule` API with timezone/retry policy
- [ ] Introduce template workflow abstraction
- [x] Prepare provider onboarding SDK/guide and `k-msg doctor` concept (`getProviderOnboardingSpec`, provider README onboarding matrix, `k-msg providers doctor`)

---

## Decision Rules

- [ ] Keep backward compatibility for existing `send()` usage
- [ ] Ship docs/tests/samples together with feature changes
- [ ] Re-validate checklist against code before each release
