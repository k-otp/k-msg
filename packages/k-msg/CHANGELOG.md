# k-msg

## 0.38.0 — 2026-12-20

### Minor changes

- [0255d5ff](https://github.com/k-otp/k-msg/commit/0255d5fff62fa54678f5e044e142db9ca49e5de5) `KMsg` now bounds every provider call with a timeout, 30 seconds by default. **Behavior change:** a send whose provider does not answer within 30 seconds now fails with `NETWORK_TIMEOUT` instead of waiting indefinitely, and providers always receive a request context with a `signal`, even when you pass no second argument (a test asserting `provider.send` was called with the options alone needs `timeoutMs: 0` or a looser assertion).
  
  - **Config:** `KMsgConfig.timeoutMs` (also `KMsgBuilder.withTimeout`) sets it; `0` or `Infinity` disables it. Other values must be a number of milliseconds up to 2147483647, or the constructor throws.
  - **Per call:** the second argument of `send()` and `sendOrThrow()` is now `KMsgSendRequest`, which extends `ProviderRequestContext` (`signal`, `fetch`) with `timeoutMs`. It overrides the config for that call and is not passed to the provider. A batch shares it, but the timeout applies to each provider call (each message), not to the whole batch.
  - **Signals:** the provider gets a signal that aborts when the caller's `signal` aborts or the timeout passes (`AbortSignal.any`, with a fallback where it is missing). A timeout fails with `NETWORK_TIMEOUT` (`details.timeoutMs`, retryable); a caller abort keeps `REQUEST_ABORTED`. `KMsg` tells them apart by which signal fired. A SOLAPI `REQUEST_ABORTED` with `details.requestSent: true` stays as it is.
  - **Providers that ignore the signal:** `KMsg` stops waiting for them at the timeout (or when the caller aborts, while a timeout is set), and their later result is dropped. The request may still complete and deliver the message.
  - **Idempotency:** a timed-out send is an unknown outcome, so with the default `onUnknownOutcome: "hold"` its key is held and a retry with the same key is not sent again.
  - The job queue processor calls providers directly and does not apply the timeout; `BulkSender` sends through `KMsg` and does.
  - `k-msg` re-exports the `KMsgSendRequest` type.
  - The README now states that `InMemoryIdempotencyStore` is process-local and loses its keys on restart, and points to the `IdempotencyStore` contract tests for shared stores. — Thanks @imjlk!

### Patch changes

- [ee633f2b](https://github.com/k-otp/k-msg/commit/ee633f2b0c6f2809cd4364111010251f098b2d7d) Package metadata and packaging:
  
  - Every package now ships the MIT `LICENSE`, its `CHANGELOG.md` and its Korean README (`README_ko.md`).
  - Every package declares the same supported Node.js range, `engines.node` `>=20.19.0`. The libraries other than `@k-msg/webhook` declared none before, and `@k-msg/cli` declared `>=18`. CI loads every library's ESM exports on Node.js 20.19.0.
  - `k-msg` no longer declares an optional `react` peer dependency. No k-msg code uses React.
  - `homepage` points to the documentation site, https://k-msg.and.guide. — Thanks @imjlk!
- [67b8fe91](https://github.com/k-otp/k-msg/commit/67b8fe91d5c42d82823190736fcde99f65614f19) Type declarations now resolve under TypeScript's `moduleResolution: "node16"` / `"nodenext"` without `skipLibCheck`. Relative imports in the published `.d.ts` files carry explicit `.js` extensions, which fixes the `TS2834` / `TS2307` errors and the arethetypeswrong "Internal resolution error" reports.
  
  Packages that ship CommonJS (every package except the ESM-only `@k-msg/webhook`) also publish `.d.cts` declarations and select them per condition (`exports[*].import.types` → `.d.ts`, `exports[*].require.types` → `.d.cts`), so `require()` consumers no longer get ESM types ("masquerading as ESM"). `bundler` resolution is unchanged, and the JavaScript output is the same. — Thanks @imjlk!
- Updated dependencies: core@0.38.0, messaging@0.38.0

## 0.37.0 — 2026-12-07

### Patch changes

- Updated dependencies: core@0.37.0, messaging@0.37.0

## 0.36.0 — 2026-10-12

### Patch changes

- Updated dependencies: core@0.36.0, messaging@0.36.0

## 0.35.0 — 2026-10-05

### Patch changes

- Updated dependencies: core@0.35.0, messaging@0.35.0

## 0.34.2 — 2026-10-03

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.34.2, messaging@0.34.2

## 0.34.1 — 2026-10-03

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.34.1, messaging@0.34.1

## 0.34.0 — 2026-10-02

### Minor changes

- Bumped due to fixed dependency group policy

### Patch changes

- Updated dependencies: core@0.34.0, messaging@0.34.0

## 0.33.0 — 2026-09-28

### Minor changes

- [ab19046c](https://github.com/k-otp/k-msg/commit/ab19046c28cca5ff335208eba3abb4f4b656ac43) Deprecate the field-crypto re-exports on the `k-msg` root. Import them from `k-msg/core` (or `@k-msg/core`) instead; the root aliases keep working and will be removed in a future minor release.
  
  - deprecated: `createAesGcmFieldCryptoProvider`, `createNoopFieldCryptoProvider`, `createDefaultMasker`, `normalizePhoneForHash`, `toCiphertextEnvelopeString`
  - deprecated: `validateFieldCryptoConfig`, `assertFieldCryptoConfig`, `resolveFieldMode`, `FieldCryptoError`
  - deprecated: the static, refreshable, rolling, ENV, AWS KMS, and Vault Transit key resolvers, the rollout helpers, and the related field-crypto types
  - the root keeps `KMsg`, its config types, `estimateSmsBytes`, `Result`, errors, delivery-status helpers, and the retry-policy helpers — Thanks @imjlk!

### Patch changes

- Updated dependencies: core@0.33.0, messaging@0.33.0

## 0.32.0 — 2026-09-27

### Patch changes

- Updated dependencies: core@0.32.0, messaging@0.32.0

## 0.31.0 — 2026-09-26

### Minor changes

- [54cb2fb9](https://github.com/k-otp/k-msg/commit/54cb2fb991f6537a4f0718dfff88f854b12df3ce) `@k-msg/messaging` exports the `KMsgConfig`, `KMsgRoutingConfig`, `KMsgDefaultsConfig`, and `RoutingStrategy` types, so configuration built outside the `KMsg` constructor can be typed, and `estimateSmsBytes(text)`, which counts bytes the way `KMsg` does to choose between SMS and LMS (one per ASCII character, two per other character). The `k-msg` facade re-exports the three config types and `estimateSmsBytes`, and the `DeliveryStatus` type from `@k-msg/core`. — Thanks @imjlk!

### Patch changes

- [ea626822](https://github.com/k-otp/k-msg/commit/ea626822ed249cadb86397df6434b9e1962bc587) Fix `require()` in Node. The CommonJS build shipped as `.js` files in `"type": "module"` packages, so Node loaded it as ESM and `require()` threw `ReferenceError: module is not defined in ES module scope`. The CommonJS build now ships as `.cjs`, and `main` and every `require` export condition point at it. `require()` and `import()` expose the same export names; `import` still resolves to the `.mjs` build. — Thanks @imjlk!
- [076c7fec](https://github.com/k-otp/k-msg/commit/076c7feceba39bf9513deeca0691627426b747a1) Stop publishing `dist/index.test.d.ts`: the package tsconfig now excludes test files from declaration output like the other packages. — Thanks @imjlk!
- Updated dependencies: core@0.31.0, messaging@0.31.0

## 0.30.0 — 2026-07-21

### Patch changes

- Updated dependencies: core@0.30.0, messaging@0.30.0

## 0.29.9 — 2026-07-20

### Patch changes

- [a07e08a](https://github.com/k-otp/k-msg/commit/a07e08aa4b39c2c610fd3895062fdd612cf80513) Restore valid ESM entrypoints in published packages and reject malformed or missing export artifacts before release. — Thanks @imjlk!
- Updated dependencies: core@0.29.9, messaging@0.29.9

## 0.29.8 — 2026-07-10

### Patch changes

- Updated dependencies: core@0.29.8, messaging@0.29.8

## 0.29.7 — 2026-06-29

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.29.7, messaging@0.29.7

## 0.29.6 — 2026-04-12

### Patch changes

- Updated dependencies: core@0.29.6, messaging@0.29.6

## 0.29.5 — 2026-04-12

### Patch changes

- Updated dependencies: core@0.29.5, messaging@0.29.5

## 0.29.4 — 2026-03-08

### Patch changes

- [91b7e11](https://github.com/k-otp/k-msg/commit/91b7e112852282ef762b234b08adea9a5b41fe91) Improve docs navigation by turning the package and example hub pages into task-oriented decision guides with quick-pick tables and recommended reading paths. — Thanks @imjlk!
- Updated dependencies: core@0.29.4, messaging@0.29.4

## 0.29.3 — 2026-03-07

### Patch changes

- [94e38e9](https://github.com/k-otp/k-msg/commit/94e38e981d2f6ede91859814125cda54ad1af9a1) Improve docs release safety by failing CI when English docs navigation points to guide pages that do not actually exist. — Thanks @imjlk!
- Updated dependencies: core@0.29.3, messaging@0.29.3

## 0.29.2 — 2026-03-06

### Patch changes

- Updated dependencies: core@0.29.2, messaging@0.29.2

## 0.29.1 — 2026-03-06

### Patch changes

- Updated dependencies: core@0.29.1, messaging@0.29.1

## 0.29.0 — 2026-03-06

### Minor changes

- Bumped due to fixed dependency group policy

### Patch changes

- Updated dependencies: core@0.29.0, messaging@0.29.0

## 0.28.0 — 2026-02-28

### Patch changes

- Updated dependencies: core@0.28.0, messaging@0.28.0

## 0.27.2 — 2026-02-28

### Patch changes

- Updated dependencies: core@0.27.2, messaging@0.27.2

## 0.27.1 — 2026-02-27

### Patch changes

- [4b563dc](https://github.com/k-otp/k-msg/commit/4b563dc15dc60d8dd91738e7d20c93054fb1d7ab) improve release readiness with CI smoke checks and docs alignment
  
  - add pre-publish `npm pack --dry-run` smoke checks to catch packaging regressions before publish
  - exclude sourcemap artifacts from published npm tarballs by narrowing package `files` globs
  - document bundle-size threshold update rules and recommend `k-msg/core` for bundle-sensitive usage
  - include refreshed generated API docs snapshot for current core and messaging helper surface — Thanks @imjlk!
- Updated dependencies: core@0.27.1, messaging@0.27.1

## 0.27.0 — 2026-02-26

### Minor changes

- [a3ac022](https://github.com/k-otp/k-msg/commit/a3ac02295a5156287912fd86036d612f1cf5a98c) optimize bundling boundaries and add lightweight core subpath
  
  - mark core/messaging/provider/k-msg as side-effect-free for better tree shaking
  - externalize workspace/runtime deps during package builds to reduce duplicated bundled payload across subpath entries
  - add `k-msg/core` subpath that re-exports `@k-msg/core` without pulling `KMsg` facade into the same entrypoint — Thanks @imjlk!

### Patch changes

- Updated dependencies: core@0.27.0, messaging@0.27.0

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

### Patch changes

- Updated dependencies: core@0.26.0, messaging@0.26.0

## 0.25.1 — 2026-02-26

### Patch changes

- Updated dependencies: core@0.25.1, messaging@0.25.1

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

### Patch changes

- Updated dependencies: core@0.25.0, messaging@0.25.0

## 0.24.1 — 2026-02-23

### Patch changes

- [6fa327f](https://github.com/k-otp/k-msg/commit/6fa327fb1038a57b453394bfcca5499d581f7c0b) Re-export core field-crypto helpers from `k-msg` facade so consumers can avoid direct `@k-msg/core` dependency for common crypto setup.
  
  - add field-crypto provider/helpers (`createAesGcmFieldCryptoProvider`, `createNoopFieldCryptoProvider`, `normalizePhoneForHash`, `createDefaultMasker`)
  - add field-crypto policy exports (`validateFieldCryptoConfig`, `assertFieldCryptoConfig`, `resolveFieldMode`)
  - add key management exports (static/refreshable/rolling resolvers and ENV/AWS KMS/Vault adapters)
  - add rollout and crypto event/type exports for tracking integration — Thanks @imjlk!
- Updated dependencies: core@0.24.1, messaging@0.24.1

## 0.24.0 — 2026-02-22

### Patch changes

- Updated dependencies: core@0.24.0, messaging@0.24.0

## 0.23.1 — 2026-02-22

### Patch changes

- Updated dependencies: core@0.23.1, messaging@0.23.1

## 0.23.0 — 2026-02-22

### Minor changes

- [2b2081f](https://github.com/k-otp/k-msg/commit/2b2081fd419b92c9fdc632e96a1bd0a3d6a92e49) feat: add field-level crypto v1 across core/messaging/webhook with secure schema options, hash-based lookup columns, key-rotation interfaces, fail-open/closed policy handling, KR-B2B retention helpers, and security migration/runbook docs. — Thanks @imjlk!

### Patch changes

- [03749a1](https://github.com/k-otp/k-msg/commit/03749a116fef1b9d65654971e9145c5a8e30e5e0) docs: standardize CLI install guidance to the curl installer path and reorder docs sidebar to a guides-first flow (index -> guides -> cli -> snippets -> api). — Thanks @imjlk!
- [b6de9ce](https://github.com/k-otp/k-msg/commit/b6de9cea68e505f0e25e21148aed79766d40fc94) docs: stop tracking generated CLI docs snapshots (`apps/docs/src/generated/cli/*.md`) and update docs/release checks to regenerate them at build/check time instead of committing them. — Thanks @imjlk!
- Updated dependencies: core@0.23.0, messaging@0.23.0

## 0.22.3 — 2026-02-22

### Patch changes

- Updated dependencies: core@0.22.3, messaging@0.22.3

## 0.22.2 — 2026-02-22

### Patch changes

- [217f799](https://github.com/k-otp/k-msg/commit/217f799292bdc0f4f3ce3278626e5de039ad96e1) Expose `ErrorUtils` from the `k-msg` root facade so consumers can use retry classification helpers without fallback imports. — Thanks @imjlk!
- Updated dependencies: core@0.22.2, messaging@0.22.2

## 0.22.1 — 2026-02-22

### Patch changes

- [22e0212](https://github.com/k-otp/k-msg/commit/22e0212416885027776910b29a692a50a33c3841) Patch CI failures introduced after `0.22.0` by aligning lint/docs-generated artifacts with repository checks.
  
  - Remove explicit `any` usage in core error utilities.
  - Apply Biome formatting/import cleanup for changed source files.
  - Regenerate CLI help/docs artifacts required by `docs:check`. — Thanks @imjlk!
- Updated dependencies: core@0.22.1, messaging@0.22.1

## 0.22.0 — 2026-02-22

### Minor changes

- [aa04c40](https://github.com/k-otp/k-msg/commit/aa04c40b7cc608252168008fb66a78c0020c367a) Improve k-msg integration contracts for status normalization, retry policy centralization, and tracking observability.
  
  - Add safer status normalization so unknown provider states do not get finalized as immediate failures.
  - Expand retry/error utilities with policy-based classification and richer provider metadata propagation.
  - Extend send hook lifecycle for queued/retry-scheduled/final outcomes.
  - Add Cloudflare schema rendering options for delivery tracking index-name overrides.
  - Upgrade mock provider scenarios for deterministic timeout/failure/delay testing. — Thanks @imjlk!

### Patch changes

- Updated dependencies: core@0.22.0, messaging@0.22.0

## 0.21.1 — 2026-02-22

### Patch changes

- Updated dependencies: core@0.21.1, messaging@0.21.1

## 0.21.0 — 2026-02-22

### Patch changes

- Updated dependencies: core@0.21.0, messaging@0.21.0

## 0.20.0 — 2026-02-21

### Patch changes

- Updated dependencies: core@0.20.0, messaging@0.20.0

## 0.19.1 — 2026-02-21

### Patch changes

- Updated dependencies: core@0.19.1, messaging@0.19.1

## 0.19.0 — 2026-02-19

### Patch changes

- Updated dependencies: core@0.19.0, messaging@0.19.0

## 0.18.2 — 2026-02-18

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.18.2, messaging@0.18.2

## 0.18.1 — 2026-02-18

### Patch changes

- Updated dependencies: core@0.18.1, messaging@0.18.1

## 0.18.0 — 2026-02-17

### Minor changes

- [373c0d3](https://github.com/k-otp/k-msg/commit/373c0d3b24986159045ddee065a05bfda1935cd3) Unify `KMsg.send` for single and batch inputs with built-in chunking, add configurable persistence strategies (`none`, `log`, `queue`, `full`) via a new message repository contract, and migrate bulk sending internals off `sendMany` to the unified `send` API. — Thanks @imjlk!

### Patch changes

- [0ab7671](https://github.com/k-otp/k-msg/commit/0ab76719102c849ac0b024e7aac4277e92014ead) Expose selected core utilities from `k-msg` root (`KMsgError`, `KMsgErrorCode`, `ok`, `fail`, and key send-related types) to reduce onboarding friction while keeping provider and tracking APIs out of the root facade.
  
  Also updates root export boundary tests to match the new facade contract. — Thanks @imjlk!
- [8d554ce](https://github.com/k-otp/k-msg/commit/8d554cee95b69570a3d87325331138a59f5a6170) Align `k-msg` packaging metadata with the current workspace release line by refreshing the lockfile, so packed dependencies resolve to the current `@k-msg/*` versions instead of stale `0.16.0`.
  
  Also updates facade docs/tests to match the current root export contract (`KMsgErrorCode` and `fail` checks included). — Thanks @imjlk!
- Updated dependencies: core@0.18.0, messaging@0.18.0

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
- [6f864c5](https://github.com/k-otp/k-msg/commit/6f864c5d8c8555dec0396b291d2489036136ad54) Harden package release operations by syncing the Bun lockfile after version bumps and standardizing workspace type dependency pins.
  Also separates dependency review workflows for core packages/apps vs examples. — Thanks @imjlk!
- Updated dependencies: messaging@0.17.0

## 0.16.0 — 2026-02-17

### Patch changes

- Updated dependencies: messaging@0.16.0

## 0.15.0 — 2026-02-17

### Patch changes

- [4c44fd6](https://github.com/k-otp/k-msg/commit/4c44fd69c33fc8c6a5ac64da136daeb37daf89ff) Split SOLAPI exports into `@k-msg/provider/solapi` and make `solapi` an optional peer dependency,
  while keeping runtime-neutral exports on `@k-msg/provider`.
  
  Also updated messaging cloudflare DO storage typing compatibility and refreshed docs/examples
  (including advanced Pages routes and new Bun/Express Node send-only templates). — Thanks @imjlk!
- Updated dependencies: messaging@0.15.0

## 0.14.0 — 2026-02-16

### Minor changes

- [d5aa989](https://github.com/k-otp/k-msg/commit/d5aa9890a458226417ab95826ffad8d849c8b1e4) Refocus the `k-msg` root facade on the basic send flow.
  
  - Keep only `KMsg` exported from `k-msg`.
  - Remove root re-exports of provider constructors, tracking APIs, and core utilities.
  - Update docs and internal workspace usage to import advanced APIs from package-specific entry points such as `@k-msg/provider` and `@k-msg/messaging/*`. — Thanks @imjlk!

### Patch changes

- Updated dependencies: messaging@0.14.0

## 0.13.0 — 2026-02-16

### Minor changes

- [d6440b8](https://github.com/k-otp/k-msg/commit/d6440b88137510a696cbbbe407f90b9828795599) Restructure messaging APIs into dedicated subpaths and keep the root export send-focused.
  
  - Move delivery-tracking APIs to `@k-msg/messaging/tracking`.
  - Move bulk sender to `@k-msg/messaging/sender`.
  - Move queue contracts to `@k-msg/messaging/queue` and expose `JobStatus` there.
  - Remove these symbols from `@k-msg/messaging` root.
  - Update `k-msg` and analytics internals to consume the new subpaths. — Thanks @imjlk!

### Patch changes

- Updated dependencies: analytics@0.13.0, channel@0.13.0, core@0.13.0, messaging@0.13.0, provider@0.13.0, template@0.13.0, webhook@0.13.0

## 0.12.0 — 2026-02-16

### Minor changes

- [191c4ea](https://github.com/k-otp/k-msg/commit/191c4ea6e037baa7469e0ef7ffe1af8040e2a047) Split runtime-specific messaging implementations into adapter subpaths and keep root APIs runtime-neutral.
  
  - Remove `test-utils` from `@k-msg/core` public exports.
  - Enforce `IWINVProvider` MMS image input as `blob/bytes` only and drop Node-only file/path/buffer dependencies.
  - Add `@k-msg/messaging/adapters/{bun,node,cloudflare}` with Cloudflare support for Hyperdrive/Postgres/MySQL/D1 and KV/R2/DO-backed object adapters.
  - Sync `k-msg/adapters/{bun,node,cloudflare}` re-exports and package export maps. — Thanks @imjlk!

### Patch changes

- Updated dependencies: analytics@0.12.0, channel@0.12.0, core@0.12.0, messaging@0.12.0, provider@0.12.0, template@0.12.0, webhook@0.12.0

## 0.11.0 — 2026-02-16

### Breaking changes

- Runtime-coupled messaging symbols were removed from `k-msg` root export.
- Runtime-specific adapters are now exposed via:
  - `k-msg/adapters/bun`
  - `k-msg/adapters/node`
  - `k-msg/adapters/cloudflare`

### Patch changes

- Updated dependencies: analytics@0.11.0, channel@0.11.0, core@0.11.0, messaging@0.11.0, provider@0.11.0, template@0.11.0, webhook@0.11.0

## 0.10.1 — 2026-02-16

### Patch changes

- Updated dependencies: analytics@0.10.1, channel@0.10.1, core@0.10.1, messaging@0.10.1, provider@0.10.1, template@0.10.1, webhook@0.10.1

## 0.10.0 — 2026-02-16

### Minor changes

- [09fb135](https://github.com/k-otp/k-msg/commit/09fb135888bb5d764f5dc37f8b3555b30db25d09) Formalize provider onboarding specs and add CLI doctor/preflight flow for AlimTalk readiness checks.
  
  Introduce provider onboarding registry metadata, plusId policy enforcement for ALIMTALK send, and opt-in provider live integration workflow scaffolding.
  
  Lock IWINV endpoint handling to built-in defaults (no base URL env/config overrides) and remove those fields from CLI/provider examples and docs. — Thanks @imjlk!

### Patch changes

- Updated dependencies: analytics@0.10.0, channel@0.10.0, core@0.10.0, messaging@0.10.0, provider@0.10.0, template@0.10.0, webhook@0.10.0

## 0.9.0 — 2026-02-16

### Minor changes

- [e313781](https://github.com/k-otp/k-msg/commit/e313781eb869fb3f8baf83c376e38ba359cd61d1) Formalize ALIMTALK `failover` options and expose provider warning metadata.
  
  - Add standardized failover fields (`enabled`, `fallbackChannel`, `fallbackContent`, `fallbackTitle`) and `warnings` in send results.
  - Add provider failover mapping/warnings for `iwinv`, `solapi`, `aligo`, and `mock`.
  - Add delivery-tracking-based API-level SMS/LMS fallback for non-Kakao-user ALIMTALK failures (single attempt).
  - Add CLI failover flags and warning output to make behavior consistent across providers. — Thanks @imjlk!

### Patch changes

- Updated dependencies: analytics@0.9.0, channel@0.9.0, core@0.9.0, messaging@0.9.0, provider@0.9.0, template@0.9.0, webhook@0.9.0

## 0.8.0 — 2026-02-15

### Minor changes

- [02d8e88](https://github.com/k-otp/k-msg/commit/02d8e885003795c3a198053514d6598e657ba855) Replace the legacy CLI with a Bunli-based CLI and add Kakao Channel/Template
  management commands. Extend core/provider template APIs (TemplateProvider ctx,
  KakaoChannelProvider, TemplateInspectionProvider) and implement capabilities in
  IWINV/Aligo providers. — Thanks @imjlk!

### Patch changes

- Updated dependencies: analytics@0.8.0, channel@0.8.0, core@0.8.0, messaging@0.8.0, provider@0.8.0, template@0.8.0, webhook@0.8.0

## 0.7.3 — 2026-02-15

### Patch changes

- Updated dependencies: analytics@0.7.3, channel@0.7.3, core@0.7.3, messaging@0.7.3, provider@0.7.3, template@0.7.3, webhook@0.7.3

## 0.7.2 — 2026-02-15

### Patch changes

- Updated dependencies: analytics@0.7.2, channel@0.7.2, core@0.7.2, messaging@0.7.2, provider@0.7.2, template@0.7.2, webhook@0.7.2

## 0.7.1 — 2026-02-15

### Patch changes

- [41c5f8d](https://github.com/k-otp/k-msg/commit/41c5f8dda1770d6d7213de8a99ef2eb693fbf50c) Fix delivery tracking for scheduled messages and preserve IWINV "pending" statuses during polling. — Thanks @imjlk!
- Updated dependencies: analytics@0.7.1, channel@0.7.1, core@0.7.1, messaging@0.7.1, provider@0.7.1, template@0.7.1, webhook@0.7.1

## 0.7.0 — 2026-02-15

### Minor changes

- [8531a52](https://github.com/k-otp/k-msg/commit/8531a525c925995ca8ec2d2813e55c526e8e6196) Add delivery status tracking via provider polling (PULL), with pluggable stores (memory / SQLite / Bun.SQL) and provider delivery-status query capability. — Thanks @imjlk!

### Patch changes

- Updated dependencies: analytics@0.7.0, channel@0.7.0, core@0.7.0, messaging@0.7.0, provider@0.7.0, template@0.7.0, webhook@0.7.0

## 0.6.0 — 2026-02-14

### Minor changes

- [9a977dd](https://github.com/k-otp/k-msg/commit/9a977ddcebd5cf5fb1d20aaddec9d4cfae03650e) Add extensible `media.image` binary inputs to core send options and implement MMS support:
  - IWINV MMS v2 via multipart/form-data with `secret` header
  - SOLAPI accepts `media.image.ref` as an alias for `imageUrl` (MMS/FriendTalk/RCS_MMS) — Thanks @imjlk!

### Patch changes

- Updated dependencies: analytics@0.6.0, channel@0.6.0, core@0.6.0, messaging@0.6.0, provider@0.6.0, template@0.6.0, webhook@0.6.0

## 0.5.0 — 2026-02-14

### Minor changes

- [e9e79d8](https://github.com/k-otp/k-msg/commit/e9e79d84c1cbeb34c60f6f395d8e1740d7c8ccaa) Unify the public API around `new KMsg({ providers })` + `send({ type, ... })`.
  
  - Remove legacy Platform/UniversalProvider/StandardRequest public APIs
  - Rename `templateId` -> `templateCode`, and message discriminant to `type`
  - Refactor built-in providers to the unified `SendOptions + Result` interface — Thanks @imjlk!

### Patch changes

- Updated dependencies: analytics@0.5.0, channel@0.5.0, core@0.5.0, messaging@0.5.0, provider@0.5.0, template@0.5.0, webhook@0.5.0

## 0.4.0 — 2026-02-14

### Patch changes

- Updated dependencies: analytics@0.4.0, channel@0.4.0, core@0.4.0, messaging@0.4.0, provider@0.4.0, template@0.4.0, webhook@0.4.0

## 0.3.0 — 2026-02-14

### Patch changes

- Updated dependencies: analytics@0.3.0, channel@0.3.0, core@0.3.0, messaging@0.3.0, provider@0.3.0, template@0.3.0, webhook@0.3.0

## 0.2.0 — 2026-02-14

### Patch changes

- Updated dependencies: analytics@0.2.0, channel@0.2.0, core@0.2.0, messaging@0.2.0, provider@0.2.0, template@0.2.0, webhook@0.2.0

## 0.1.6 — 2026-02-14

### Patch changes

- Updated dependencies: analytics@0.1.6, channel@0.1.6, core@0.1.6, messaging@0.1.6, provider@0.1.6, template@0.1.6, webhook@0.1.6

## 0.1.5 — 2026-02-14

### Patch changes

- [92fe876](https://github.com/k-otp/k-msg/commit/92fe8769bbb6cb73f392498b71c30a882574a5c5) fix(release): republish to correct workspace dependency versions — Thanks @imjlk!
- Updated dependencies: analytics@0.1.5, channel@0.1.5, core@0.1.5, messaging@0.1.5, provider@0.1.5, template@0.1.5, webhook@0.1.5

## 0.1.4 — 2026-02-14

### Patch changes

- [82173bf](https://github.com/k-otp/k-msg/commit/82173bff8a4e71fe76ec2913d38a60c3d409ac4e) test(release): verify npm OIDC trusted publishing — Thanks @imjlk!
- Updated dependencies: analytics@0.1.4, channel@0.1.4, core@0.1.4, messaging@0.1.4, provider@0.1.4, template@0.1.4, webhook@0.1.4

## 0.1.3 — 2026-02-14

### Patch changes

- [f9ff20f](https://github.com/imjlk/k-msg/commit/f9ff20f80e2a950ae85500679445f7e1cc46b8c5) Fix published workspace dependency metadata by keeping bun.lock in sync with release versions. — Thanks @imjlk!
- Updated dependencies: analytics@0.1.3, channel@0.1.3, core@0.1.3, messaging@0.1.3, provider@0.1.3, template@0.1.3, webhook@0.1.3

## 0.1.2 — 2026-02-14

### Patch changes

- [117d592](https://github.com/imjlk/k-msg/commit/117d59224e655dde1a599e8f694e421a12474a42) Bootstrap Sampo-driven release PR automation and Bun-based CI/CD. — Thanks @imjlk!
- Updated dependencies: analytics@0.1.2, channel@0.1.2, core@0.1.2, messaging@0.1.2, provider@0.1.2, template@0.1.2, webhook@0.1.2
