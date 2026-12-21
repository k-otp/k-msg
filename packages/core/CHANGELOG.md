# @k-msg/core

## 0.38.0 — 2026-12-20

### Minor changes

- [5c1f5d96](https://github.com/k-otp/k-msg/commit/5c1f5d9611a67c3d6a22ac75f645f9b7880c7a29) Phone numbers are now normalized and validated in one place.
  
  - `@k-msg/core` exports `normalizePhoneNumber(value, { kind, country })`. It strips spaces, hyphens, dots and parentheses, converts full-width digits, turns `+82`/`82` numbers into the domestic `0`-prefixed form, and checks Korean formats: mobile `01[016789]` and landline `02`/`0[3-6][1-5]` numbers (7–8 more digits) for recipients and senders, plus representative (15XX/16XX/18XX), 070 and 050X numbers for senders. It returns `{ ok: true, value, type, country }` or `{ ok: false, reason, message }`.
  - Behavior change in `@k-msg/messaging`: `KMsg.send()` now normalizes `to` and `from` (both the typeless SMS input and typed `SendOptions`) and rejects an invalid number with `KMsgError` `INVALID_REQUEST` (`details.field`: `"to"` or `"from"`, `details.reason`) before any provider is called, after `onBeforeSend` and through `onError`/`onFinal`, like a send no provider can take. Inputs that used to reach a provider as given (for example `+82 10-1234-5678`, which IWINV sent as `821012345678` and SOLAPI as `+821012345678`) are now sent as `01012345678`, and inputs that a provider used to reject or send as is (`""`, `abc`, a representative number as a recipient, a `+` number with another country code) now fail in `KMsg`. In a batch only the invalid item fails. A blank `from` is dropped so the provider's configured sender applies. `RecipientSchema.phoneNumber` follows the same recipient rules instead of `/^[0-9]{10,11}$/`.
  - International sends: a `+` number with a country code other than 82 is rejected with `UNSUPPORTED_COUNTRY`, except that SOLAPI sends abroad when `options.country` names the country; `to` is then sent as the national number. A SOLAPI `defaultCountry` other than 82 now needs `options.country` on each send made through `KMsg`.
  - `@k-msg/provider`: IWINV, SOLAPI and Aligo apply the same rules to `to`, `options.from` and their configured sender when called directly, instead of their own transformations (Aligo used to pass the input through unchanged). IWINV and Aligo refuse a send whose `options.country` is not 82 with `UNSUPPORTED_COUNTRY`. — Thanks @imjlk!

### Patch changes

- [ee633f2b](https://github.com/k-otp/k-msg/commit/ee633f2b0c6f2809cd4364111010251f098b2d7d) Package metadata and packaging:
  
  - Every package now ships the MIT `LICENSE`, its `CHANGELOG.md` and its Korean README (`README_ko.md`).
  - Every package declares the same supported Node.js range, `engines.node` `>=20.19.0`. The libraries other than `@k-msg/webhook` declared none before, and `@k-msg/cli` declared `>=18`. CI loads every library's ESM exports on Node.js 20.19.0.
  - `k-msg` no longer declares an optional `react` peer dependency. No k-msg code uses React.
  - `homepage` points to the documentation site, https://k-msg.and.guide. — Thanks @imjlk!
- [67b8fe91](https://github.com/k-otp/k-msg/commit/67b8fe91d5c42d82823190736fcde99f65614f19) Type declarations now resolve under TypeScript's `moduleResolution: "node16"` / `"nodenext"` without `skipLibCheck`. Relative imports in the published `.d.ts` files carry explicit `.js` extensions, which fixes the `TS2834` / `TS2307` errors and the arethetypeswrong "Internal resolution error" reports.
  
  Packages that ship CommonJS (every package except the ESM-only `@k-msg/webhook`) also publish `.d.cts` declarations and select them per condition (`exports[*].import.types` → `.d.ts`, `exports[*].require.types` → `.d.cts`), so `require()` consumers no longer get ESM types ("masquerading as ESM"). `bundler` resolution is unchanged, and the JavaScript output is the same. — Thanks @imjlk!

## 0.37.0 — 2026-12-07

### Minor changes

- [43000651](https://github.com/k-otp/k-msg/commit/43000651952561a77ea8beb11f65b5297464decb) Delivery status lookups now report a provider's own fallback of the queried message. `DeliveryStatusResult` has an optional `fallback` (`status` `DELIVERED` or `FAILED`, the provider's `statusCode` and `statusMessage`), `DeliveryStatusQuery` takes an optional `fallbackGraceMs`, and `@k-msg/core` exports `resolveFailedPrimaryDeliveryStatus`, the rule every provider uses to settle a failed primary send by its fallback.
  
  **Behavior change (pre-1.0 minor):** IWINV `getDeliveryStatus` for `ALIMTALK` reads `resendStatus`. A failed AlimTalk whose fallback SMS/LMS was delivered is now `DELIVERED` (with `deliveredAt`) instead of `FAILED`; `statusCode` keeps the AlimTalk code, such as `3019`. A failed fallback stays `FAILED`. Pass `fallbackGraceMs` to keep a failed AlimTalk `PENDING` while its fallback has not reported. SOLAPI sends its fallback as a separate message and does not fill `fallback`. — Thanks @imjlk!
- [1cd54f29](https://github.com/k-otp/k-msg/commit/1cd54f29ae62f1c8054e41f491b379d159f9632a) `KMsg` sends can be made idempotent with an `idempotencyKey`.
  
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
  - Sends without a key, or a `KMsg` without a store, behave as before. A key on a typeless SMS input (`{ to, text }`) is kept through normalization. — Thanks @imjlk!

### Patch changes

- [b8166b8c](https://github.com/k-otp/k-msg/commit/b8166b8cc214993cf96f07511d9fb9fcf19ed233) Raise the `zod` dependency range to `^4.6.7`; the CLI binaries now bundle `zod` 4.6.7 and `solapi` 6.1.0. — Thanks @imjlk!

## 0.36.0 — 2026-10-12

### Minor changes

- Bumped due to fixed dependency group policy

## 0.35.0 — 2026-10-05

### Minor changes

- [aa22d460](https://github.com/k-otp/k-msg/commit/aa22d460951d7e02efde503b1d582646e3884d80) `IWINVProvider` sends IWINV RCS template messages (`RCS_TPL`), with an SMS/LMS fallback and delivery-status lookup.
  
  - New `IWINVConfig` fields: `rcsApiKey` (IWINV's RCS send API key, sent as `AUTH: base64(key)`; it enables `RCS_TPL`), `rcsBrandId` (default brand) and `rcsSenderNumber` (falls back to `senderNumber`). `createDefaultIWINVProvider()` reads `IWINV_RCS_API_KEY`, `IWINV_RCS_BRAND_ID` and `IWINV_RCS_SENDER_NUMBER`. An RCS-only config needs no AlimTalk or SMS keys. The CLI config accepts the same fields, and `k-msg providers doctor` lists the manual RCS checks `rcs_brand_template_approved` and `rcs_send_ip_registered`.
  - `RCS_TPL` posts to `https://rcs.bizservice.iwinv.kr/api/v1/send/`. `templateId` (or `rcs.templateId`) is the template code, `rcs.brandId` (or `rcsBrandId`) the brand, and `variables` (with `rcs.variables`) are sent by name as `templateParam`. `options.scheduledAt` reserves the send. IWINV offers RCS templates only, so the other `RCS_*` types stay unsupported on IWINV.
  - `@k-msg/core`: `RcsTemplateSendOptions` gains `failover` (`RcsFailoverOptions`, the same shape as `AlimTalkFailoverOptions`). IWINV maps it to `reSend`/`resendType`/`resendTitle`/`resendContent`. The fallback type follows `fallbackChannel` or the text's size. Text over 90 bytes as SMS or 2,000 bytes as LMS fails with `INVALID_REQUEST` before sending, and `rcs.disableSms: true` (which wins over `failover.enabled: true`) or `failover.enabled: false` sends no fallback. SOLAPI does not map it and returns a `FAILOVER_UNSUPPORTED_PROVIDER` warning.
  - `@k-msg/messaging`: `KMsg` fills `#{name}` placeholders in RCS template fallback text and sizes it for SMS or LMS, as it already did for AlimTalk.
  - IWINV's RCS send answer carries no message key, so `providerMessageId` is a correlation id, `iwinv-rcs:<brandId>:<templateCode>`. `getDeliveryStatus` looks the send up in IWINV's RCS history (`/api/v1/history/`) by brand, template, recipient and request time. It searches from a minute before the send to five minutes after it, reading every page. Two sends of one template to one number within moments of each other cannot be told apart. An IWINV `msgkey` passed as `providerMessageId` is looked up as is.
  - History rows map to statuses as follows: `state` 수신완료 → `DELIVERED`, 수신실패 → `FAILED`, 대기 → `PENDING`. Otherwise `done_code` `10000` → `DELIVERED`, and any other code → `FAILED`. Only a row without a code is read by its message.
  - RCS send codes are normalized like the other channels: HTTP 429/5xx first, then `202`/`204`/`205`/`206` → `AUTHENTICATION_FAILED`, `207` → `TEMPLATE_NOT_FOUND`, `203`/`208`–`221` → `INVALID_REQUEST`, `222`/`224`/`225` → `INSUFFICIENT_BALANCE`, and `223` or unlisted codes → `PROVIDER_ERROR`. A code-less 2xx answer, or a 200 with `success: 0`, is also `PROVIDER_ERROR`.
  - `details.reason` now also covers RCS: `IP_NOT_ALLOWED` (`206`), `SENDER_NUMBER_NOT_REGISTERED` (`217`/`218`), `RECIPIENT_NUMBER_INVALID` (`214`/`215`/`221`) and `AUTO_CHARGE_LIMIT_EXCEEDED` (`222`). — Thanks @imjlk!

## 0.34.2 — 2026-10-03

### Patch changes

- Bumped due to fixed dependency group policy

## 0.34.1 — 2026-10-03

### Patch changes

- Bumped due to fixed dependency group policy

## 0.34.0 — 2026-10-02

### Minor changes

- Bumped due to fixed dependency group policy

## 0.33.0 — 2026-09-28

### Minor changes

- [0a256dcd](https://github.com/k-otp/k-msg/commit/0a256dcdbd9e8f8934a7c26cca8ab949c9b05614) Share field-crypto key selection between the tracking and webhook stores.
  
  - `@k-msg/core` exports `resolveFieldEncryptKid`, `resolveFieldDecryptKids`, `normalizeKidList`, and `extractEnvelopeKid`, which the messaging tracking stores already used as private helpers.
  - When a `keyResolver` has `resolveDecryptKeys`, `@k-msg/webhook` now decrypts with the envelope's own `kid` first, then the `kid`s from `resolveDecryptKeys`, as the tracking stores do. Before, a webhook secret or delivery field stopped decrypting once `resolveDecryptKeys` no longer listed its `kid`, even while the provider still held that key. Resolver `kid`s are also trimmed and blank ones dropped.
  - Both stores now put the envelope's `kid` first even when the resolver also lists it later, keep that `kid` exactly as written, and read it only from a v1 envelope, so a custom provider's own JSON ciphertext is no longer mistaken for one.
  - Without `resolveDecryptKeys`, neither store passes decrypt candidates: the provider picks the key from its own ciphertext, which the built-in AES-GCM provider already did from the envelope `kid`. — Thanks @imjlk!

## 0.32.0 — 2026-09-27

### Minor changes

- [4fa441fa](https://github.com/k-otp/k-msg/commit/4fa441fa53cff64c29cc966f99614553930bdc72) Let onboarding checks name the message types they prepare for. `ProviderOnboardingCheckSpec.messageTypes` is a new optional field, and `k-msg providers doctor` skips a check that names only types the provider cannot send, reporting it as not applicable. The IWINV Kakao channel, template capability and template list checks declare `["ALIMTALK"]`, so an SMS-only IWINV configuration no longer fails `doctor` on the Kakao channel prerequisite. `k-msg alimtalk preflight` still evaluates every AlimTalk check. — Thanks @imjlk!

## 0.31.0 — 2026-09-26

### Patch changes

- [ea626822](https://github.com/k-otp/k-msg/commit/ea626822ed249cadb86397df6434b9e1962bc587) Fix `require()` in Node. The CommonJS build shipped as `.js` files in `"type": "module"` packages, so Node loaded it as ESM and `require()` threw `ReferenceError: module is not defined in ES module scope`. The CommonJS build now ships as `.cjs`, and `main` and every `require` export condition point at it. `require()` and `import()` expose the same export names; `import` still resolves to the `.mjs` build. — Thanks @imjlk!
- [f3ae0e7c](https://github.com/k-otp/k-msg/commit/f3ae0e7c2394f00ce43116b2e9185f710c3365ea) Redact log messages and error text, not only context keys. `Logger` wrote `message`, `error.message`, and `error.stack` verbatim, so a phone number or credential interpolated into them reached console output. Those texts and free-text context values now pass through the new `redactLogText`, which masks Korean phone numbers (domestic, VoIP, toll-free, representative, parenthesized, or `+82`, including `+82 (0)10-...`) and redacts credentials written as key/value pairs such as `apiKey=...`, `AWS_SECRET_ACCESS_KEY=...`, `config.password.value=...`, `config["password"]=...`, `client_secret: ...`, `"secret":"..."`, `Authorization: Bearer ...`, or JSON escaped once inside a string (`{\"password\":\"...\"}`), and passwords in URLs such as `postgres://user:...@host`. Context keys such as `api_key`, `x-api-key`, and `private_key` are now masked as well. — Thanks @imjlk!
- [47d98559](https://github.com/k-otp/k-msg/commit/47d985596f1696dc0e5af8facb340193862d3cc2) `validateFieldCryptoConfig` rejects unknown `failMode` and `openFallback` values, and the messaging and webhook crypto paths fail closed unless `failMode` is exactly `"open"`. A misspelled mode such as `"close"` from JSON configuration used to count as fail-open, storing masked or empty fallbacks when encryption failed. `resolveFieldCryptoFailMode` exposes the rule, and `resolveFieldCryptoOpenFallback` resolves an unrecognized `openFallback` to `"masked"` in both packages (messaging used to store an empty value for it). — Thanks @imjlk!
- [f4912020](https://github.com/k-otp/k-msg/commit/f4912020a031199a87f8f2f1aa09daf43fe3da03) Fix `CircuitBreaker` recovery: a success now resets the failure count, so only consecutive failures open the circuit instead of every failure since the last recovery. Half-open admits a single trial call and fails the rest fast until it settles, `onOpen` fires once per opening even when in-flight calls fail late, and each call clears its timeout timer instead of leaving it pending for `timeout` milliseconds. — Thanks @imjlk!
- [244468f4](https://github.com/k-otp/k-msg/commit/244468f402b59ff995ef392d9dc1113526f3e834) Validate ciphertext envelopes before they are stored. `toCiphertextEnvelopeString`, which the messaging tracking stores and now the webhook registry storage use, rejects an envelope object that is not `v: 1`, `alg: "A256GCM"` with string `kid`, `iv`, `tag`, and `ct`, and `assertCryptoEnvelopeV1` exposes the check. A custom provider could previously return any `v` or `alg` and have it persisted. A provider that returns its ciphertext as a string still owns that format. Only the envelope's own fields (`v`, `alg`, `kid`, `iv`, `tag`, `ct`) are stored, so extra properties a custom provider adds, such as debugging data, never reach storage. — Thanks @imjlk!
- [da037b65](https://github.com/k-otp/k-msg/commit/da037b65ec48f8a6baad4a0df7e0c7a0185a0246) Type `ProviderFetch` as the call signature `(input: string | URL | Request, init?: RequestInit) => Promise<Response>` instead of `typeof globalThis.fetch`, so a plain async function can be injected through `ProviderRequestContext.fetch` under Bun's fetch typings, which also declare `preconnect`. The signature avoids the DOM-only `RequestInfo` alias, so Node-only type setups still compile the declarations. — Thanks @imjlk!

## 0.30.0 — 2026-07-21

### Minor changes

- [15b4244](https://github.com/k-otp/k-msg/commit/15b4244ff73df50d53573c086037bdc840adff00) Extend shared retry policies with status classification and declarative retry-delay mappings, including JSON normalization and provider-error resolution. — Thanks @imjlk!
- [15b4244](https://github.com/k-otp/k-msg/commit/15b4244ff73df50d53573c086037bdc840adff00) Add provider-neutral request contexts, injectable fetch support, and explicit transport capabilities so built-in providers can propagate AbortSignal through send and delivery-status requests. — Thanks @imjlk!

## 0.29.9 — 2026-07-20

### Patch changes

- Bumped due to fixed dependency group policy

## 0.29.8 — 2026-07-10

### Patch changes

- Bumped due to fixed dependency group policy

## 0.29.7 — 2026-06-29

### Patch changes

- Bumped due to fixed dependency group policy

## 0.29.6 — 2026-04-12

### Patch changes

- [7b4ea44](https://github.com/k-otp/k-msg/commit/7b4ea4473233ba19989b5c18b6472e3234ba8ce9) Add TypeScript 6 and Node 25 type support across the workspace, update docs/Typedoc configs for TS6 compatibility, and refresh GitHub Actions workflow pins to current major versions. — Thanks @imjlk!

## 0.29.5 — 2026-04-12

### Patch changes

- [56734ef](https://github.com/k-otp/k-msg/commit/56734ef3a3dffb3b8e63e792376f661d6f66731f) Refresh the Bun baseline to 1.3.11, update docs tooling patch releases, and prepare the repository for monthly automated dependency maintenance. — Thanks @imjlk!

## 0.29.4 — 2026-03-08

### Patch changes

- [91b7e11](https://github.com/k-otp/k-msg/commit/91b7e112852282ef762b234b08adea9a5b41fe91) Improve docs navigation by turning the package and example hub pages into task-oriented decision guides with quick-pick tables and recommended reading paths. — Thanks @imjlk!

## 0.29.3 — 2026-03-07

### Patch changes

- [94e38e9](https://github.com/k-otp/k-msg/commit/94e38e981d2f6ede91859814125cda54ad1af9a1) Improve docs release safety by failing CI when English docs navigation points to guide pages that do not actually exist. — Thanks @imjlk!

## 0.29.2 — 2026-03-06

### Patch changes

- Bumped due to fixed dependency group policy

## 0.29.1 — 2026-03-06

### Patch changes

- Bumped due to fixed dependency group policy

## 0.29.0 — 2026-03-06

### Minor changes

- Bumped due to fixed dependency group policy

## 0.28.0 — 2026-02-28

### Minor changes

- Bumped due to fixed dependency group policy

## 0.27.2 — 2026-02-28

### Patch changes

- Bumped due to fixed dependency group policy

## 0.27.1 — 2026-02-27

### Patch changes

- Bumped due to fixed dependency group policy

## 0.27.0 — 2026-02-26

### Patch changes

- [a3ac022](https://github.com/k-otp/k-msg/commit/a3ac02295a5156287912fd86036d612f1cf5a98c) optimize bundling boundaries and add lightweight core subpath
  
  - mark core/messaging/provider/k-msg as side-effect-free for better tree shaking
  - externalize workspace/runtime deps during package builds to reduce duplicated bundled payload across subpath entries
  - add `k-msg/core` subpath that re-exports `@k-msg/core` without pulling `KMsg` facade into the same entrypoint — Thanks @imjlk!

## 0.26.0 — 2026-02-26

### Minor changes

- [688192d](https://github.com/k-otp/k-msg/commit/688192d53837838d12515222b4015779331324fe) feat(core,messaging,k-msg): add shared policy/normalization utilities with safe defaults and opt-out modes
  
  - core
    - expose canonical message/delivery status constants and guards
    - add terminal/pollable delivery helper utilities
    - add retry policy JSON parsing/validation helpers (`safe`/`compat`)
    - add provider error normalization helper with source trace metadata
  - messaging
    - add queue send-input builder with `safe` and `unsafe_passthrough` validation modes
    - route `MessageJobProcessor` payload transformation through the shared builder
    - align tracking internals with core terminal status helpers
  - k-msg facade
    - re-export new core helpers from the root package (status + policy/normalization APIs) — Thanks @imjlk!

## 0.25.1 — 2026-02-26

### Patch changes

- Bumped due to fixed dependency group policy

## 0.25.0 — 2026-02-25

### Minor changes

- [bbf102d](https://github.com/k-otp/k-msg/commit/bbf102d150ec268500c7f8c6e0d3a922476ede9c) feat(dx): unified Provider imports, KMsg builder pattern, Result extensions, field-level crypto, comprehensive guides
  
  ## Breaking Changes
  - Legacy `Platform` / `UniversalProvider` / `StandardRequest` public APIs removed
  - Message discriminant is `type` (old `channel` naming removed)
  - `templateCode` renamed to `templateId`
  
  ## New Features
  
  ### API Improvements
  - **Unified Provider imports**: All providers now importable from `@k-msg/provider`
  - **KMsg.simple()**: One-liner for single provider setup
  - **KMsg.builder()**: Fluent API for complex configurations
  - **Result extensions**: `tap`, `tapOk`, `tapErr`, `expect` methods
  - **Error localization**: `KMsgError.getLocalizedMessage(locale)`
  
  ### Documentation
  - Getting started tutorial with Mock Provider
  - Message types comparison guide
  - Provider selection guide
  - Troubleshooting guide with FAQ
  - Use case guides (OTP, order notification, marketing)
  - DX v1 migration guide
  - Field crypto section with privacy warnings — Thanks Sisyphus!

## 0.24.1 — 2026-02-23

### Patch changes

- Bumped due to fixed dependency group policy

## 0.24.0 — 2026-02-22

### Minor changes

- [c0490a9](https://github.com/k-otp/k-msg/commit/c0490a9056a9ed5a526383a03700696bab178486) Add P1 key-management abstraction for field crypto:
  
  - add `createEnvKeyResolver`, `createAwsKmsKeyResolver`, `createVaultTransitKeyResolver`
  - add rollout policy helpers (`ActiveKidRolloutPolicy`, deterministic bucket selection)
  - add `createRollingKeyResolver` for active-kid gradual rollout while keeping multi-kid decrypt safety
  - expand tracking decrypt candidate resolution to include ciphertext envelope `kid` — Thanks @imjlk!
- [d9b33e9](https://github.com/k-otp/k-msg/commit/d9b33e9b4202ab6854cb380b89b84dbf1dec1fba) Add P1/P2 wave-3 crypto hardening and operations features:
  
  - `@k-msg/core`
    - extend crypto metric/control signal types with circuit-state event model
  
  - `@k-msg/messaging`
    - add `CryptoCircuitController` and control-signal configuration for delivery tracking crypto
    - emit circuit-state metrics (`crypto_circuit_state`, `crypto_circuit_open_count`) on encrypt/decrypt paths
    - add regression tests for scope-level circuit behavior
  
  - `@k-msg/webhook`
    - apply `fieldCrypto` to runtime persistence paths (in-memory and D1 via store wrapper)
    - enforce runtime config validation for webhook `fieldCrypto` policies
    - remove legacy registry storage options `enableEncryption` / `encryptionKey`
  
  Also update CI/docs operations:
  
  - add docs-check retry script and CI workflow improvements for flaky canceled/timeout behavior
  - add dedicated crypto regression CI job
  - expand security docs (ko/en + root docs) and CLI migration docs — Thanks @imjlk!

## 0.23.1 — 2026-02-22

### Patch changes

- [df9c3d7](https://github.com/k-otp/k-msg/commit/df9c3d78d3aa560412207d6021b564ec52e0602a) Harden field crypto P0 policy and improve beginner-facing security docs.
  
  - add fail-fast `fieldCrypto` policy validation API (`validateFieldCryptoConfig`, `assertFieldCryptoConfig`, `resolveFieldMode`)
  - enforce secure-mode config checks at tracking store initialization
  - strengthen fail-open metric tags and normalization consistency for hash lookups
  - apply the same validation policy to webhook registry crypto options
  - add plain-language security glossary/recipes in docs (ko/en) and root basics docs — Thanks @imjlk!

## 0.23.0 — 2026-02-22

### Minor changes

- Bumped due to fixed dependency group policy

## 0.22.3 — 2026-02-22

### Patch changes

- Bumped due to fixed dependency group policy

## 0.22.2 — 2026-02-22

### Patch changes

- Bumped due to fixed dependency group policy

## 0.22.1 — 2026-02-22

### Patch changes

- [22e0212](https://github.com/k-otp/k-msg/commit/22e0212416885027776910b29a692a50a33c3841) Patch CI failures introduced after `0.22.0` by aligning lint/docs-generated artifacts with repository checks.
  
  - Remove explicit `any` usage in core error utilities.
  - Apply Biome formatting/import cleanup for changed source files.
  - Regenerate CLI help/docs artifacts required by `docs:check`. — Thanks @imjlk!

## 0.22.0 — 2026-02-22

### Minor changes

- [aa04c40](https://github.com/k-otp/k-msg/commit/aa04c40b7cc608252168008fb66a78c0020c367a) Improve k-msg integration contracts for status normalization, retry policy centralization, and tracking observability.
  
  - Add safer status normalization so unknown provider states do not get finalized as immediate failures.
  - Expand retry/error utilities with policy-based classification and richer provider metadata propagation.
  - Extend send hook lifecycle for queued/retry-scheduled/final outcomes.
  - Add Cloudflare schema rendering options for delivery tracking index-name overrides.
  - Upgrade mock provider scenarios for deterministic timeout/failure/delay testing. — Thanks @imjlk!

## 0.21.1 — 2026-02-22

### Patch changes

- Bumped due to fixed dependency group policy

## 0.21.0 — 2026-02-22

### Minor changes

- Bumped due to fixed dependency group policy

## 0.20.0 — 2026-02-21

### Minor changes

- Bumped due to fixed dependency group policy

## 0.19.1 — 2026-02-21

### Patch changes

- Bumped due to fixed dependency group policy

## 0.19.0 — 2026-02-19

### Minor changes

- Bumped due to fixed dependency group policy

## 0.18.2 — 2026-02-18

### Patch changes

- Bumped due to fixed dependency group policy

## 0.18.1 — 2026-02-18

### Patch changes

- Bumped due to fixed dependency group policy

## 0.18.0 — 2026-02-17

### Minor changes

- [373c0d3](https://github.com/k-otp/k-msg/commit/373c0d3b24986159045ddee065a05bfda1935cd3) Unify `KMsg.send` for single and batch inputs with built-in chunking, add configurable persistence strategies (`none`, `log`, `queue`, `full`) via a new message repository contract, and migrate bulk sending internals off `sendMany` to the unified `send` API. — Thanks @imjlk!

## 0.17.0 — 2026-02-17

### Minor changes

- [74549ef](https://github.com/k-otp/k-msg/commit/74549ef4ea2e9072829fb3ca7bf6aa145e91af90) Reorganize low-usage core APIs and expand real internal usage paths.
  
  - Removed `@k-msg/core` low-usage APIs: `config`, `health`, `types/history`, and high-level resilience helpers (`ErrorRecovery`, `GracefulDegradation`, `HealthMonitor`).
  - Added optional provider capability `BalanceProvider#getBalance(query?)` and implemented it in:
    - `IWINVProvider` (`ALIMTALK` default + `SMS/LMS/MMS` charge lookup)
    - `SolapiProvider` (single balance model mapped to `BalanceResult`)
  - Standardized analytics runtime logging to `@k-msg/core` logger (`console.*` removal in runtime paths).
  - Removed `apps/admin-dashboard` and `apps/message-service` from the monorepo.
  
  Note: This includes behavior/interface removals that can be considered breaking, but this release is intentionally marked as `minor` per current release policy request. — Thanks @imjlk!

### Patch changes

- [e03af15](https://github.com/k-otp/k-msg/commit/e03af158dbbc50b9dd9c6196afe56885df1a2848) Remove remaining Node runtime dependencies from analytics/messaging/runtime paths and standardize runtime-neutral environment variable access.
  
  - Replaced Node `events` usage with package-local runtime-neutral `EventEmitter` implementations.
  - Replaced `NodeJS.Timeout` annotations with `ReturnType<typeof setTimeout/setInterval>`.
  - Replaced direct `process.env` reads in core/provider defaults with global-compatible env resolution:
    `globalThis.__K_MSG_ENV__` -> `globalThis.__ENV__` -> `globalThis.process?.env`.
  - Removed `@types/node` from package-level devDependencies where no longer needed. — Thanks @imjlk!

## 0.16.0 — 2026-02-17

### Minor changes

- Bumped due to fixed dependency group policy

## 0.15.0 — 2026-02-17

### Minor changes

- Bumped due to fixed dependency group policy

## 0.14.0 — 2026-02-16

### Minor changes

- Bumped due to fixed dependency group policy

## 0.13.0 — 2026-02-16

### Minor changes

- Bumped due to fixed dependency group policy

## 0.12.0 — 2026-02-16

### Minor changes

- [191c4ea](https://github.com/k-otp/k-msg/commit/191c4ea6e037baa7469e0ef7ffe1af8040e2a047) Split runtime-specific messaging implementations into adapter subpaths and keep root APIs runtime-neutral.
  
  - Remove `test-utils` from `@k-msg/core` public exports.
  - Enforce `IWINVProvider` MMS image input as `blob/bytes` only and drop Node-only file/path/buffer dependencies.
  - Add `@k-msg/messaging/adapters/{bun,node,cloudflare}` with Cloudflare support for Hyperdrive/Postgres/MySQL/D1 and KV/R2/DO-backed object adapters.
  - Sync `k-msg/adapters/{bun,node,cloudflare}` re-exports and package export maps. — Thanks @imjlk!

## 0.11.0 — 2026-02-16

### Breaking changes

- Remove `test-utils` from the public root API.
  - `export * from "./test-utils"` was removed from `@k-msg/core`.
  - `MockProvider` / `TestAssertions` are no longer importable from `@k-msg/core`.

### Minor changes

- [3cb2106](https://github.com/k-otp/k-msg/commit/3cb210636587f392ef1c7edd9e2a0f6b65a36972) Align IWINV onboarding/default behavior across core/provider/messaging/CLI:
  
  - Make IWINV onboarding config checks require `apiKey` only (no `baseUrl` requirement), while keeping provider-internal default endpoints.
  - Remove `defaults.from` fallback at messaging/CLI runtime so sender resolution is per-message or provider-level config.
  - Treat Kakao channel alias `senderKey` as optional in CLI config and avoid forcing `IWINV_SENDER_KEY` for IWINV flows.
  - Use raw GitHub schema URLs in generated CLI configs and schema metadata, and stop publishing schema files via Pages. — Thanks @imjlk!

## 0.10.1 — 2026-02-16

### Patch changes

- Bumped due to fixed dependency group policy

## 0.10.0 — 2026-02-16

### Minor changes

- [09fb135](https://github.com/k-otp/k-msg/commit/09fb135888bb5d764f5dc37f8b3555b30db25d09) Formalize provider onboarding specs and add CLI doctor/preflight flow for AlimTalk readiness checks.
  
  Introduce provider onboarding registry metadata, plusId policy enforcement for ALIMTALK send, and opt-in provider live integration workflow scaffolding.
  
  Lock IWINV endpoint handling to built-in defaults (no base URL env/config overrides) and remove those fields from CLI/provider examples and docs. — Thanks @imjlk!

## 0.9.0 — 2026-02-16

### Minor changes

- Bumped due to fixed dependency group policy

## 0.8.0 — 2026-02-15

### Minor changes

- [02d8e88](https://github.com/k-otp/k-msg/commit/02d8e885003795c3a198053514d6598e657ba855) Replace the legacy CLI with a Bunli-based CLI and add Kakao Channel/Template
  management commands. Extend core/provider template APIs (TemplateProvider ctx,
  KakaoChannelProvider, TemplateInspectionProvider) and implement capabilities in
  IWINV/Aligo providers. — Thanks @imjlk!

## 0.7.3 — 2026-02-15

### Patch changes

- Bumped due to fixed dependency group policy

## 0.7.2 — 2026-02-15

### Patch changes

- Bumped due to fixed dependency group policy

## 0.7.1 — 2026-02-15

### Patch changes

- [41c5f8d](https://github.com/k-otp/k-msg/commit/41c5f8dda1770d6d7213de8a99ef2eb693fbf50c) Fix delivery tracking for scheduled messages and preserve IWINV "pending" statuses during polling. — Thanks @imjlk!

## 0.7.0 — 2026-02-15

### Minor changes

- [8531a52](https://github.com/k-otp/k-msg/commit/8531a525c925995ca8ec2d2813e55c526e8e6196) Add delivery status tracking via provider polling (PULL), with pluggable stores (memory / SQLite / Bun.SQL) and provider delivery-status query capability. — Thanks @imjlk!

## 0.6.0 — 2026-02-14

### Minor changes

- [9a977dd](https://github.com/k-otp/k-msg/commit/9a977ddcebd5cf5fb1d20aaddec9d4cfae03650e) Add extensible `media.image` binary inputs to core send options and implement MMS support:
  - IWINV MMS v2 via multipart/form-data with `secret` header
  - SOLAPI accepts `media.image.ref` as an alias for `imageUrl` (MMS/FriendTalk/RCS_MMS) — Thanks @imjlk!

## 0.5.0 — 2026-02-14

### Minor changes

- [e9e79d8](https://github.com/k-otp/k-msg/commit/e9e79d84c1cbeb34c60f6f395d8e1740d7c8ccaa) Unify the public API around `new KMsg({ providers })` + `send({ type, ... })`.
  
  - Remove legacy Platform/UniversalProvider/StandardRequest public APIs
  - Rename `templateId` -> `templateCode`, and message discriminant to `type`
  - Refactor built-in providers to the unified `SendOptions + Result` interface — Thanks @imjlk!

## 0.4.0 — 2026-02-14

### Minor changes

- [0663171](https://github.com/k-otp/k-msg/commit/0663171f8bc53e09df94508b31853031dbf39b0a) feat(solapi): support NSA/VOICE/FAX + expand RCS options in universal API — Thanks @imjlk!

## 0.3.0 — 2026-02-14

### Minor changes

- [16c63cd](https://github.com/k-otp/k-msg/commit/16c63cddda0b5bc73d8206caaeaaa420db19b95e) feat(solapi): add SOLAPI provider (UniversalProvider + SDK) with RCS-aware history/balance — Thanks @imjlk!

## 0.2.0 — 2026-02-14

### Minor changes

- [0c5bbd6](https://github.com/k-otp/k-msg/commit/0c5bbd697333ad3ab2022fbf21bb382029d38ee1) feat(iwinv): add SMS v2 charge and history queries (secret auth + 90-day guard) — Thanks @imjlk!

## 0.1.6 — 2026-02-14

### Patch changes

- [19e8849](https://github.com/k-otp/k-msg/commit/19e8849e816686eb75cb499fd53f18b5a3c77f9c) fix(iwinv): stable AUTH header + support custom headers; feat(core): round-robin router provider — Thanks @imjlk!

## 0.1.5 — 2026-02-14

### Patch changes

- [92fe876](https://github.com/k-otp/k-msg/commit/92fe8769bbb6cb73f392498b71c30a882574a5c5) fix(release): republish to correct workspace dependency versions — Thanks @imjlk!

## 0.1.4 — 2026-02-14

### Patch changes

- [82173bf](https://github.com/k-otp/k-msg/commit/82173bff8a4e71fe76ec2913d38a60c3d409ac4e) test(release): verify npm OIDC trusted publishing — Thanks @imjlk!

## 0.1.3 — 2026-02-14

### Patch changes

- [f9ff20f](https://github.com/imjlk/k-msg/commit/f9ff20f80e2a950ae85500679445f7e1cc46b8c5) Fix published workspace dependency metadata by keeping bun.lock in sync with release versions. — Thanks @imjlk!

## 0.1.2 — 2026-02-14

### Patch changes

- [117d592](https://github.com/imjlk/k-msg/commit/117d59224e655dde1a599e8f694e421a12474a42) Bootstrap Sampo-driven release PR automation and Bun-based CI/CD. — Thanks @imjlk!
