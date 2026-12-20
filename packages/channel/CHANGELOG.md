# @k-msg/channel

## 0.38.0 — 2026-12-20

### Patch changes

- [ee633f2b](https://github.com/k-otp/k-msg/commit/ee633f2b0c6f2809cd4364111010251f098b2d7d) Package metadata and packaging:
  
  - Every package now ships the MIT `LICENSE`, its `CHANGELOG.md` and its Korean README (`README_ko.md`).
  - Every package declares the same supported Node.js range, `engines.node` `>=20.19.0`. The libraries other than `@k-msg/webhook` declared none before, and `@k-msg/cli` declared `>=18`. CI loads every library's ESM exports on Node.js 20.19.0.
  - `k-msg` no longer declares an optional `react` peer dependency. No k-msg code uses React.
  - `homepage` points to the documentation site, https://k-msg.and.guide. — Thanks @imjlk!
- [0255d5ff](https://github.com/k-otp/k-msg/commit/0255d5fff62fa54678f5e044e142db9ca49e5de5) Mark `@k-msg/channel/toolkit` as experimental. Its exports carry `@experimental` JSDoc, and the README says it is an in-memory reference implementation: state is lost on restart and not shared between processes, and `BusinessVerifier` scores requests from local format checks without calling a business registry or OCR service. Comments that promised a "real implementation" now describe what the code actually does. Behavior is unchanged. — Thanks @imjlk!
- [67b8fe91](https://github.com/k-otp/k-msg/commit/67b8fe91d5c42d82823190736fcde99f65614f19) Type declarations now resolve under TypeScript's `moduleResolution: "node16"` / `"nodenext"` without `skipLibCheck`. Relative imports in the published `.d.ts` files carry explicit `.js` extensions, which fixes the `TS2834` / `TS2307` errors and the arethetypeswrong "Internal resolution error" reports.
  
  Packages that ship CommonJS (every package except the ESM-only `@k-msg/webhook`) also publish `.d.cts` declarations and select them per condition (`exports[*].import.types` → `.d.ts`, `exports[*].require.types` → `.d.cts`), so `require()` consumers no longer get ESM types ("masquerading as ESM"). `bundler` resolution is unchanged, and the JavaScript output is the same. — Thanks @imjlk!
- Updated dependencies: core@0.38.0

## 0.37.0 — 2026-12-07

### Patch changes

- [b8166b8c](https://github.com/k-otp/k-msg/commit/b8166b8cc214993cf96f07511d9fb9fcf19ed233) Raise the `zod` dependency range to `^4.6.7`; the CLI binaries now bundle `zod` 4.6.7 and `solapi` 6.1.0. — Thanks @imjlk!
- Updated dependencies: core@0.37.0

## 0.36.0 — 2026-10-12

### Minor changes

- Bumped due to fixed dependency group policy

### Patch changes

- Updated dependencies: core@0.36.0

## 0.35.0 — 2026-10-05

### Patch changes

- Updated dependencies: core@0.35.0

## 0.34.2 — 2026-10-03

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.34.2

## 0.34.1 — 2026-10-03

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.34.1

## 0.34.0 — 2026-10-02

### Minor changes

- Bumped due to fixed dependency group policy

### Patch changes

- Updated dependencies: core@0.34.0

## 0.33.0 — 2026-09-28

### Patch changes

- Updated dependencies: core@0.33.0

## 0.32.0 — 2026-09-27

### Patch changes

- [0fb8eff7](https://github.com/k-otp/k-msg/commit/0fb8eff77a9fc0dd7ef3cfde56577d3bed62ba79) Stop `KakaoChannelBindingResolver.resolve()` from giving one provider the Kakao channel of another. It took the senderKey and plusId of the named alias, or of the `defaults.kakao.channel` alias, without checking which provider the alias was bound to. It now skips the senderKey, plusId and name of an alias bound to a provider other than the one it resolves for, and falls through to that provider's own config (`senderKey`, SOLAPI `kakaoPfId`, `profileId`, `plusId`) or leaves them unset. `defaults.kakao.senderKey` and `defaults.kakao.plusId` name no provider and still apply to all of them.
  
  CLI commands that resolve a binding for a provider other than the alias's change with it:
  
  - `k-msg alimtalk send` and `k-msg alimtalk preflight` no longer use the default channel alias, or a `--channel` alias, of another provider. With the `config init --template full` config, whose default alias `main` is bound to aligo, `alimtalk send --provider solapi` sent `ALIGO_SENDER_KEY` as SOLAPI's pfId even when `solapi.config.kakaoPfId` was set; it now sends that pfId. Preflight checks the provider with its own senderKey and plusId, so for Aligo it infers the plusId of Aligo's own channel. `--channel` still does not choose the provider, which is `--provider` or else the default AlimTalk provider, so pass `--provider` with an alias of any other provider.
  - `k-msg alimtalk send --interactive` asks for the senderKey, and a plusId where the provider requires one, instead of taking them from the default alias of another provider.
  - `k-msg kakao template` commands with a `--provider` other than the alias's use that provider's own senderKey, if it has one, as the template context.
  - `k-msg kakao channel binding resolve` reports the provider's own binding and leaves out the name of a skipped alias. — Thanks @imjlk!
- Updated dependencies: core@0.32.0

## 0.31.0 — 2026-09-26

### Patch changes

- [5d94352b](https://github.com/k-otp/k-msg/commit/5d94352ba793f4d1c4bb753f88d46e6bf8c6329f) Build the published bundles with Bun 1.4.2 instead of 1.3.9. Bundles that inline `zod/mini` no longer carry zod's unused locale and JSON Schema modules and shrink by 65–93%: for example, the `@k-msg/template` ESM entry drops from 286 KB to 41 KB and `@k-msg/webhook` from 303 KB to 61 KB. Export names are unchanged. — Thanks @imjlk!
- [ea626822](https://github.com/k-otp/k-msg/commit/ea626822ed249cadb86397df6434b9e1962bc587) Fix `require()` in Node. The CommonJS build shipped as `.js` files in `"type": "module"` packages, so Node loaded it as ESM and `require()` threw `ReferenceError: module is not defined in ES module scope`. The CommonJS build now ships as `.cjs`, and `main` and every `require` export condition point at it. `require()` and `import()` expose the same export names; `import` still resolves to the `.mjs` build. — Thanks @imjlk!
- Updated dependencies: core@0.31.0

## 0.30.0 — 2026-07-21

### Patch changes

- Updated dependencies: core@0.30.0

## 0.29.9 — 2026-07-20

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.29.9

## 0.29.8 — 2026-07-10

### Patch changes

- [dd68c83](https://github.com/k-otp/k-msg/commit/dd68c83cf05a11b4052a3a50ffed3908798a9bc4) Reduce duplicated runtime type declarations by deriving selected exported types from their Zod schemas while keeping existing public type names stable. — Thanks @imjlk!
- Updated dependencies: core@0.29.8

## 0.29.7 — 2026-06-29

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.29.7

## 0.29.6 — 2026-04-12

### Patch changes

- Updated dependencies: core@0.29.6

## 0.29.5 — 2026-04-12

### Patch changes

- Updated dependencies: core@0.29.5

## 0.29.4 — 2026-03-08

### Patch changes

- [91b7e11](https://github.com/k-otp/k-msg/commit/91b7e112852282ef762b234b08adea9a5b41fe91) Improve docs navigation by turning the package and example hub pages into task-oriented decision guides with quick-pick tables and recommended reading paths. — Thanks @imjlk!
- Updated dependencies: core@0.29.4

## 0.29.3 — 2026-03-07

### Patch changes

- [94e38e9](https://github.com/k-otp/k-msg/commit/94e38e981d2f6ede91859814125cda54ad1af9a1) Improve docs release safety by failing CI when English docs navigation points to guide pages that do not actually exist. — Thanks @imjlk!
- Updated dependencies: core@0.29.3

## 0.29.2 — 2026-03-06

### Patch changes

- [66ff954](https://github.com/k-otp/k-msg/commit/66ff954de69fe12fe0a27830b877eecddf14d422) Fix follow-up runtime issues in the channel toolkit and messaging queue helpers.
  
  - Prevent `JobProcessor` from leaving processing slots stuck when a job type has no registered handler.
  - Make queue cleanup remove only terminal jobs instead of deleting pending work, and align queue-size metrics with the actual pending queue.
  - Remove deleted channel sender-number orphans during `ChannelCRUD` cleanup.
  - Remove the unused `MessageRetryHandler.enablePersistence` option and update the docs to match the real in-memory behavior. — Thanks @imjlk!
- Updated dependencies: core@0.29.2

## 0.29.1 — 2026-03-06

### Patch changes

- [5cd8774](https://github.com/k-otp/k-msg/commit/5cd87748dafe7f6cd18d5375244757e4d2167219) Clean up toolkit channel approval assumptions and make retry scheduling/execution explicit.
  
  - `@k-msg/channel`
    - treat toolkit channels as already-approved local records instead of modeling fake provider approval states
    - remove toolkit channel-level verification fields and the `KakaoChannelManager.completeVerification()` flow
    - make `KakaoChannelManager` create active channels immediately and fix deleted-channel listing behavior
  - `@k-msg/messaging`
    - make `JobProcessor.retryDelays` actually reschedule queued retries through queue adapters
    - change queue failure handling to use explicit retry scheduling metadata
    - redesign `MessageRetryHandler` to require an `execute(attempt, item)` callback instead of simulating retries
  
  Note: these changes include public API and behavior changes, even though this changeset is intentionally classified as `patch`. — Thanks @imjlk!
- Updated dependencies: core@0.29.1

## 0.29.0 — 2026-03-06

### Minor changes

- [008ad5d](https://github.com/k-otp/k-msg/commit/008ad5dc75f37950445787c1f00d5ea0a346c71b) Remove OTP-style verification helpers from `@k-msg/channel/toolkit`.
  
  - Remove `NumberVerifier` and related OTP verification types from the toolkit surface.
  - Remove `ChannelService.verifySenderNumber()` and the public `ChannelVerificationResult` type.
  - Make `KakaoSenderNumberManager` a local sender registry that relies on explicit status and `verifiedAt` transitions instead of fake OTP issuance.
  - Remove `verificationCode` from public sender-number types and refresh the generated channel docs. — Thanks @imjlk!

### Patch changes

- Updated dependencies: core@0.29.0

### Breaking changes

- remove toolkit phone-OTP verification helpers (`NumberVerifier`, sender verification-code flows, and `ChannelService.verifySenderNumber`) from the public surface
- make `KakaoSenderNumberManager` a provider-neutral in-memory sender registry instead of a fake OTP workflow
- remove `verificationCode` from public sender-number shapes
- add `test:unit`/`typecheck` scripts so workspace-level validation includes `@k-msg/channel`

## 0.28.0 — 2026-02-28

### Minor changes

- [4c11ff5](https://github.com/k-otp/k-msg/commit/4c11ff5ac8859de63952370eb53722275a8987d9) Switch public schemas to zod/mini while preserving parse/safeParse behavior; schema concrete internals now use mini types. — Thanks @imjlk!

### Patch changes

- Updated dependencies: core@0.28.0

## 0.27.2 — 2026-02-28

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.27.2

## 0.27.1 — 2026-02-27

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.27.1

## 0.27.0 — 2026-02-26

### Patch changes

- Updated dependencies: core@0.27.0

## 0.26.0 — 2026-02-26

### Patch changes

- Updated dependencies: core@0.26.0

## 0.25.1 — 2026-02-26

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.25.1

## 0.25.0 — 2026-02-25

### Patch changes

- Updated dependencies: core@0.25.0

## 0.24.1 — 2026-02-23

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.24.1

## 0.24.0 — 2026-02-22

### Patch changes

- Updated dependencies: core@0.24.0

## 0.23.1 — 2026-02-22

### Patch changes

- Updated dependencies: core@0.23.1

## 0.23.0 — 2026-02-22

### Minor changes

- Bumped due to fixed dependency group policy

### Patch changes

- Updated dependencies: core@0.23.0

## 0.22.3 — 2026-02-22

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.22.3

## 0.22.2 — 2026-02-22

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.22.2

## 0.22.1 — 2026-02-22

### Patch changes

- Updated dependencies: core@0.22.1

## 0.22.0 — 2026-02-22

### Patch changes

- Updated dependencies: core@0.22.0

## 0.21.1 — 2026-02-22

### Patch changes

- Bumped due to fixed dependency group policy
- Updated dependencies: core@0.21.1

## 0.21.0 — 2026-02-22

### Minor changes

- Bumped due to fixed dependency group policy

### Patch changes

- Updated dependencies: core@0.21.0

## 0.20.0 — 2026-02-21

### Minor changes

- [46c54c0](https://github.com/k-otp/k-msg/commit/46c54c059f004c34b0acf497a0d06343ff2b7d83) Refactor Kakao channel handling around `@k-msg/channel` runtime services and redesign CLI channel commands.
  
  ## `@k-msg/channel` (minor)
  
  - split exports into runtime-first root API and toolkit-only subpath (`@k-msg/channel/toolkit`)
  - add runtime services:
    - `KakaoChannelCapabilityService`
    - `KakaoChannelBindingResolver`
    - `KakaoChannelLifecycleService`
  - add runtime channel binding/capability types:
    - `KakaoChannelCapabilityMode`
    - `KakaoChannelBinding`
    - `ResolvedKakaoChannelBinding`
    - `KakaoChannelListItem`
  - add provider adapter flow for mode-specific handling (`aligo`, `iwinv`, `solapi`, `mock`)
  
  ## `@k-msg/cli` (minor)
  
  - replace legacy `kakao channel` direct provider flow with channel runtime services
  - add `kakao channel binding` command group:
    - `list`, `resolve`, `set`, `delete`
  - add `kakao channel api` command group:
    - `categories`, `list`, `auth`, `add`
  - remove legacy `kakao channel categories|list|auth|add` behavior and return guided migration errors
  - unify senderKey/plusId resolution with channel binding resolver (including provider config hints such as `solapi.kakaoPfId`) — Thanks @imjlk!

### Patch changes

- Updated dependencies: core@0.20.0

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

- Bumped due to fixed dependency group policy

## 0.17.0 — 2026-02-17

### Patch changes

- [bd3629c](https://github.com/k-otp/k-msg/commit/bd3629c464322350ba6f7cb6699de5f83e659cb3) Remove runtime dependence on Node's `events` module in `@k-msg/channel` so it can run in Edge environments without `nodejs_compat`.
  Also drops `@types/node` from the package's dev dependencies and documents Edge runtime compatibility in package README files. — Thanks @imjlk!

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

- Bumped due to fixed dependency group policy

## 0.11.0 — 2026-02-16

### Minor changes

- Bumped due to fixed dependency group policy

## 0.10.1 — 2026-02-16

### Patch changes

- Bumped due to fixed dependency group policy

## 0.10.0 — 2026-02-16

### Minor changes

- Bumped due to fixed dependency group policy

## 0.9.0 — 2026-02-16

### Minor changes

- Bumped due to fixed dependency group policy

## 0.8.0 — 2026-02-15

### Minor changes

- Bumped due to fixed dependency group policy

## 0.7.3 — 2026-02-15

### Patch changes

- Bumped due to fixed dependency group policy

## 0.7.2 — 2026-02-15

### Patch changes

- [39d52c9](https://github.com/k-otp/k-msg/commit/39d52c91f036d5c9fbcd4abf83f4aa5f26af6552) Fix template button (de)serialization for iOS/Android links, preserve Dates when cloning TemplateBuilder, and harden channel number verification (normalization + attempt tracking). — Thanks @imjlk!

## 0.7.1 — 2026-02-15

### Patch changes

- [41c5f8d](https://github.com/k-otp/k-msg/commit/41c5f8dda1770d6d7213de8a99ef2eb693fbf50c) Fix delivery tracking for scheduled messages and preserve IWINV "pending" statuses during polling. — Thanks @imjlk!

## 0.7.0 — 2026-02-15

### Minor changes

- [8531a52](https://github.com/k-otp/k-msg/commit/8531a525c925995ca8ec2d2813e55c526e8e6196) Add delivery status tracking via provider polling (PULL), with pluggable stores (memory / SQLite / Bun.SQL) and provider delivery-status query capability. — Thanks @imjlk!

## 0.6.0 — 2026-02-14

### Minor changes

- Bumped due to fixed dependency group policy

## 0.5.0 — 2026-02-14

### Minor changes

- [e9e79d8](https://github.com/k-otp/k-msg/commit/e9e79d84c1cbeb34c60f6f395d8e1740d7c8ccaa) Unify the public API around `new KMsg({ providers })` + `send({ type, ... })`.
  
  - Remove legacy Platform/UniversalProvider/StandardRequest public APIs
  - Rename `templateId` -> `templateCode`, and message discriminant to `type`
  - Refactor built-in providers to the unified `SendOptions + Result` interface — Thanks @imjlk!

## 0.4.0 — 2026-02-14

### Minor changes

- Bumped due to fixed dependency group policy

## 0.3.0 — 2026-02-14

### Minor changes

- Bumped due to fixed dependency group policy

## 0.2.0 — 2026-02-14

### Minor changes

- Bumped due to fixed dependency group policy

## 0.1.6 — 2026-02-14

### Patch changes

- Bumped due to fixed dependency group policy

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
