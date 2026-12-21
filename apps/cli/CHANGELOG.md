# @k-msg/cli

## 0.11.8 — 2026-12-20

### Patch changes

- [ee633f2b](https://github.com/k-otp/k-msg/commit/ee633f2b0c6f2809cd4364111010251f098b2d7d) Package metadata and packaging:
  
  - Every package now ships the MIT `LICENSE`, its `CHANGELOG.md` and its Korean README (`README_ko.md`).
  - Every package declares the same supported Node.js range, `engines.node` `>=20.19.0`. The libraries other than `@k-msg/webhook` declared none before, and `@k-msg/cli` declared `>=18`. CI loads every library's ESM exports on Node.js 20.19.0.
  - `k-msg` no longer declares an optional `react` peer dependency. No k-msg code uses React.
  - `homepage` points to the documentation site, https://k-msg.and.guide. — Thanks @imjlk!
- Updated dependencies: channel@0.38.0, core@0.38.0, messaging@0.38.0, provider@0.38.0, template@0.38.0, k-msg@0.38.0

## 0.11.7 — 2026-12-07

### Patch changes

- [3d5529a8](https://github.com/k-otp/k-msg/commit/3d5529a85ed96643b9a16d2ea4bdee0f3fdfc1ee) Updates the bundled `gunshi` and `@gunshi/plugin-completion` to 0.37.3. Commands, options and help output are unchanged. The scripts printed by `k-msg completions <shell>` pick up upstream fixes: fish passes each word to the completion callback as its own argument instead of joining and `eval`-ing them, and zsh and PowerShell no longer send a second empty word when completing after a space. — Thanks @imjlk!
- [b8166b8c](https://github.com/k-otp/k-msg/commit/b8166b8cc214993cf96f07511d9fb9fcf19ed233) Raise the `zod` dependency range to `^4.6.7`; the CLI binaries now bundle `zod` 4.6.7 and `solapi` 6.1.0. — Thanks @imjlk!
- Updated dependencies: channel@0.37.0, core@0.37.0, messaging@0.37.0, provider@0.37.0, template@0.37.0, k-msg@0.37.0

## 0.11.6 — 2026-10-12

### Patch changes

- Updated dependencies: channel@0.36.0, core@0.36.0, messaging@0.36.0, provider@0.36.0, template@0.36.0, k-msg@0.36.0

## 0.11.5 — 2026-10-05

### Patch changes

- Updated dependencies: channel@0.35.0, core@0.35.0, messaging@0.35.0, provider@0.35.0, template@0.35.0, k-msg@0.35.0

## 0.11.4 — 2026-10-03

### Patch changes

- Updated dependencies: channel@0.34.2, core@0.34.2, messaging@0.34.2, provider@0.34.2, template@0.34.2, k-msg@0.34.2

## 0.11.3 — 2026-10-03

### Patch changes

- Updated dependencies: channel@0.34.1, core@0.34.1, messaging@0.34.1, provider@0.34.1, template@0.34.1, k-msg@0.34.1

## 0.11.2 — 2026-10-02

### Patch changes

- Updated dependencies: channel@0.34.0, core@0.34.0, messaging@0.34.0, provider@0.34.0, template@0.34.0, k-msg@0.34.0

## 0.11.1 — 2026-09-28

### Patch changes

- Updated dependencies: channel@0.33.0, core@0.33.0, messaging@0.33.0, provider@0.33.0, template@0.33.0, k-msg@0.33.0

## 0.11.0 — 2026-09-27

### Minor changes

- [48a6cf0d](https://github.com/k-otp/k-msg/commit/48a6cf0ddc815799e51037e703d7c3e1c6e6296f) `k-msg db schema print` and `generate` take the schema options the SQL stores and queues use: `--message-id-type`, `--id-type`, `--short-text-type`, `--timestamp-type` and `--json-type` (the tracking store's `typeStrategy`), `--tracking-table`, `--queue-table`, and `--store-raw`. Before, they always printed the default schema, which a store with, say, `typeStrategy: { timestamp: "date" }` does not match. `columnMap`, `indexNames` and field-crypto schemas still need the schema builders in code. — Thanks @imjlk!

### Patch changes

- [455e09e1](https://github.com/k-otp/k-msg/commit/455e09e1e32ee2de6c231a250abc49c23065fe73) Stop requiring a Kakao `plusId` for SOLAPI AlimTalk. SOLAPI identifies the channel by pfId (`kakao.profileId` or `config.kakaoPfId`) and never sends a plusId, but its onboarding spec declared `plusIdPolicy: "required_if_no_inference"` with inference unsupported, so `KMsg.send()` rejected every SOLAPI AlimTalk without `kakao.plusId` before calling the provider, and `k-msg alimtalk preflight` failed on it. The spec now declares the plusId optional and the CLI no longer asks for one for SOLAPI. Since SOLAPI has no template API for preflight to probe, `k-msg alimtalk preflight` now checks the pfId instead: `--sender-key`, a Kakao channel alias, or `solapi.config.kakaoPfId`. The setup checklist and READMEs point at the pfId binding. — Thanks @imjlk!
- [afd0e69c](https://github.com/k-otp/k-msg/commit/afd0e69c5d9bc86e7dea167bd48d2f5f17c9a659) Keep a provider's request context and transport capabilities when its config entry uses a custom id. The CLI wraps such a provider to rename it, and the wrapper's `send` dropped the `{ signal, fetch }` argument and left out `transportCapabilities`, so a provider that honors an abort signal never saw one. — Thanks @imjlk!
- [0fb8eff7](https://github.com/k-otp/k-msg/commit/0fb8eff77a9fc0dd7ef3cfde56577d3bed62ba79) Stop `KakaoChannelBindingResolver.resolve()` from giving one provider the Kakao channel of another. It took the senderKey and plusId of the named alias, or of the `defaults.kakao.channel` alias, without checking which provider the alias was bound to. It now skips the senderKey, plusId and name of an alias bound to a provider other than the one it resolves for, and falls through to that provider's own config (`senderKey`, SOLAPI `kakaoPfId`, `profileId`, `plusId`) or leaves them unset. `defaults.kakao.senderKey` and `defaults.kakao.plusId` name no provider and still apply to all of them.
  
  CLI commands that resolve a binding for a provider other than the alias's change with it:
  
  - `k-msg alimtalk send` and `k-msg alimtalk preflight` no longer use the default channel alias, or a `--channel` alias, of another provider. With the `config init --template full` config, whose default alias `main` is bound to aligo, `alimtalk send --provider solapi` sent `ALIGO_SENDER_KEY` as SOLAPI's pfId even when `solapi.config.kakaoPfId` was set; it now sends that pfId. Preflight checks the provider with its own senderKey and plusId, so for Aligo it infers the plusId of Aligo's own channel. `--channel` still does not choose the provider, which is `--provider` or else the default AlimTalk provider, so pass `--provider` with an alias of any other provider.
  - `k-msg alimtalk send --interactive` asks for the senderKey, and a plusId where the provider requires one, instead of taking them from the default alias of another provider.
  - `k-msg kakao template` commands with a `--provider` other than the alias's use that provider's own senderKey, if it has one, as the template context.
  - `k-msg kakao channel binding resolve` reports the provider's own binding and leaves out the name of a skipped alias. — Thanks @imjlk!
- [59933acf](https://github.com/k-otp/k-msg/commit/59933acf0bf4702b68a3bb76b2d1fdb5001a9549) The field-crypto backfill encrypts rows on Postgres. `applyFieldCryptoMigration()` and `retryFieldCryptoMigration()`, which `k-msg db tracking migrate apply` and `retry` run, read their cursor through unquoted camelCase aliases, which Postgres folds to lowercase. They found no rows and marked the run completed with nothing encrypted. Such a run never moved its cursor, so running `apply` again with the same plan now encrypts the table. The backfill also wrote `metadata_hashes` through postgres.js and Bun.SQL as a JSON string, the bug the tracking store had before its JSON parameters were cast, and now stores it as a JSON document. Metadata that those drivers stored as a JSON string is now read as its object, as the store reads it, instead of being encrypted as missing. — Thanks @imjlk!
- [4fa441fa](https://github.com/k-otp/k-msg/commit/4fa441fa53cff64c29cc966f99614553930bdc72) Let onboarding checks name the message types they prepare for. `ProviderOnboardingCheckSpec.messageTypes` is a new optional field, and `k-msg providers doctor` skips a check that names only types the provider cannot send, reporting it as not applicable. The IWINV Kakao channel, template capability and template list checks declare `["ALIMTALK"]`, so an SMS-only IWINV configuration no longer fails `doctor` on the Kakao channel prerequisite. `k-msg alimtalk preflight` still evaluates every AlimTalk check. — Thanks @imjlk!
- [5101def8](https://github.com/k-otp/k-msg/commit/5101def82fbabc3aec3b5f4aaf0f92f25190240a) Allow an SMS-only `IWINVProvider`. The AlimTalk `apiKey` was required even to send SMS/LMS/MMS, which authenticate with `smsApiKey` and `smsAuthKey`. `IWINVConfig.apiKey` is now optional: a provider needs `apiKey`, or both SMS keys, and lists only the message types its keys can send. Without `apiKey`, AlimTalk sends, AlimTalk history and balance, and the template APIs fail with `INVALID_REQUEST`, and `getBalance()` defaults to the SMS balance.
  
  In the CLI, an `iwinv` entry needs `apiKey`, or both `smsApiKey` and `smsAuthKey` (`Set apiKey, or smsApiKey + smsAuthKey`; `anyOf` in the JSON schema, from the new `providerConfigKeyAlternatives` export), and the `iwinv_config_required` onboarding check runs only in the AlimTalk preflight. Routes seeded by `config provider add` and `config init` follow each entry's credentials, through the new optional `ProviderCliMetadata.routingSeedTypesForConfig`. Those commands fill in `apiKey: "env:IWINV_API_KEY"` by default, so for SMS-only use remove `apiKey` and the entry's `ALIMTALK` route from the config. — Thanks @imjlk!
- [2e92adb1](https://github.com/k-otp/k-msg/commit/2e92adb151067ef1e963858c9074276790144e8d) `k-msg db schema print` and `generate` print a MySQL schema that MySQL can create with the default type flags: the primary key and the indexed tracking columns are `VARCHAR` whatever `--message-id-type`, `--id-type` and `--short-text-type` say. The MySQL Drizzle output now follows `--id-type` and `--json-type` like the SQL output, instead of always using `varchar(255)` ids and `text` JSON columns. — Thanks @imjlk!
- Updated dependencies: channel@0.32.0, core@0.32.0, messaging@0.32.0, provider@0.32.0, template@0.32.0, k-msg@0.32.0

## 0.10.0 — 2026-09-26

### Minor changes

- [b4d1b9b6](https://github.com/k-otp/k-msg/commit/b4d1b9b6ec18bc652c052e4f6ab95fb51e8e9cbd) Encrypt the field-crypto migration backfill instead of copying plaintext: `applyFieldCryptoMigration` and `retryFieldCryptoMigration` now require the tracking store's `fieldCrypto` options and encrypt rows whose `crypto_state` is empty, `plain`, or `degraded` through the same write path as the store. The backfill can run alongside live writes: it updates a row only while the row's state, recipient, sender, provider, and metadata still match what it read, re-encrypts the row's current values otherwise, and confirms each write by re-reading the row when the driver reports no affected-row count. Chunks after the first no longer fail on SQLite, D1, and MySQL, a failed row read or state write marks the run failed instead of leaving it running, and a row with no plain recipient fails its chunk instead of being skipped. `retryFieldCryptoMigration` only changes a run that has failed chunks to reprocess, so it no longer flips completed or read-failed runs back to running. The CLI `db tracking migrate apply/retry` commands read the keys from `KMSG_FIELD_CRYPTO_KEYS` and `KMSG_ACTIVE_KID`, accepting base64url or standard base64 keys and rejecting truncated ones before the backfill starts, and `KMSG_FIELD_CRYPTO_AAD_FIELDS` mirrors a store's `aadFields`. Both commands exit with code 3 when the run fails. — Thanks @imjlk!

### Patch changes

- Updated dependencies: channel@0.31.0, core@0.31.0, messaging@0.31.0, provider@0.31.0, template@0.31.0, k-msg@0.31.0

## 0.9.13 — 2026-07-21

### Patch changes

- Updated dependencies: channel@0.30.0, core@0.30.0, messaging@0.30.0, provider@0.30.0, template@0.30.0, k-msg@0.30.0

## 0.9.12 — 2026-07-20

### Patch changes

- Updated dependencies: channel@0.29.9, core@0.29.9, messaging@0.29.9, provider@0.29.9, template@0.29.9, k-msg@0.29.9

## 0.9.11 — 2026-07-10

### Patch changes

- [0fd984f](https://github.com/k-otp/k-msg/commit/0fd984fde13ff79e289cf30ac9b157acd906f20d) Improve CLI first-run onboarding and completion UX by fixing npm checksum installs, promoting global config usage, tightening Kakao alias validation, and clarifying interactive config flows. — Thanks @imjlk!
- Updated dependencies: channel@0.29.8, core@0.29.8, messaging@0.29.8, provider@0.29.8, template@0.29.8, k-msg@0.29.8

## 0.9.10 — 2026-06-29

### Patch changes

- [a07acba](https://github.com/k-otp/k-msg/commit/a07acba136eef659aa6eaf5d77ee802149fb2970) Reset the CLI runtime around an internal command dispatcher and prompt-first interactive flows, remove generated command scaffolding and fullscreen UI dependencies, and keep shell completion/help behavior on the supported public command surface. — Thanks @imjlk!
- [28d929f](https://github.com/k-otp/k-msg/commit/28d929fc4541c576c6c6d2ea25f61d06edcecb25) Add opt-in interactive `sms send` / `alimtalk send` flows for filling missing fields, refresh provider doctor and AlimTalk preflight output with provider-specific `reason` / `next` guidance, and reposition manual onboarding checks as operator evidence for vendor prerequisites rather than CLI-managed approval state. — Thanks @imjlk!
- Updated dependencies: channel@0.29.7, core@0.29.7, messaging@0.29.7, provider@0.29.7, template@0.29.7, k-msg@0.29.7

## 0.9.9 — 2026-04-12

### Patch changes

- Updated dependencies: channel@0.29.6, core@0.29.6, messaging@0.29.6, provider@0.29.6, template@0.29.6, k-msg@0.29.6

## 0.9.8 — 2026-04-12

### Patch changes

- [c3aeb65](https://github.com/k-otp/k-msg/commit/c3aeb6525eed6859c6bc3a614fb5751ece1f4989) Refresh the Bun/Bunli toolchain baselines, update the CLI for Bunli 0.9, and keep completion/build workflows working without depending on the broken upstream `bunli` executable path. — Thanks @imjlk!
- [9ababe0](https://github.com/k-otp/k-msg/commit/9ababe0f7cbe72f4e6bfff21b243707888d2fc06) Upgrade the CLI to the Bunli 0.9.1 toolchain, preserve strict boolean and empty-string argument handling, and add fullscreen interactive TUI flows for `k-msg config init` and `k-msg config provider add`. — Thanks @imjlk!
- Updated dependencies: channel@0.29.5, core@0.29.5, messaging@0.29.5, provider@0.29.5, template@0.29.5, k-msg@0.29.5

## 0.9.7 — 2026-03-08

### Patch changes

- Updated dependencies: channel@0.29.4, core@0.29.4, messaging@0.29.4, provider@0.29.4, template@0.29.4, k-msg@0.29.4

## 0.9.6 — 2026-03-07

### Patch changes

- Updated dependencies: channel@0.29.3, core@0.29.3, messaging@0.29.3, provider@0.29.3, template@0.29.3, k-msg@0.29.3

## 0.9.5 — 2026-03-06

### Patch changes

- Updated dependencies: channel@0.29.2, core@0.29.2, messaging@0.29.2, provider@0.29.2, template@0.29.2, k-msg@0.29.2

## 0.9.4 — 2026-03-06

### Patch changes

- Updated dependencies: channel@0.29.1, core@0.29.1, messaging@0.29.1, provider@0.29.1, template@0.29.1, k-msg@0.29.1

## 0.9.3 — 2026-03-06

### Patch changes

- [f8ccd45](https://github.com/k-otp/k-msg/commit/f8ccd457384935a1bc6ebbb681d5d5fca61c7728) Fix installer shell-init appends for files without a trailing newline.
  
  - Prevent `.zshrc`/`.bashrc` line concatenation when appending completion setup lines.
  - Keep completion setup idempotent and safe for existing shell config files. — Thanks @imjlk!
- Updated dependencies: channel@0.29.0, core@0.29.0, messaging@0.29.0, provider@0.29.0, template@0.29.0, k-msg@0.29.0

## 0.9.2 — 2026-03-01

### Patch changes

- [b6a505d](https://github.com/k-otp/k-msg/commit/b6a505dfbc8115c2884dfccdfd9a54c6dfee8031) Fix installer shell-init appends for files without a trailing newline.
  
  - Prevent `.zshrc`/`.bashrc` line concatenation when appending completion setup lines.
  - Keep completion setup idempotent and safe for existing shell config files. — Thanks @imjlk!

## 0.9.1 — 2026-03-01

### Patch changes

- [52275fb](https://github.com/k-otp/k-msg/commit/52275fb36874dc9445637931d524cb46af37d835) Automatically configure shell completion during curl installer runs for detected `zsh`, `bash`, and `fish` shells.
  
  - Add installer flags:
    - `K_MSG_CLI_SETUP_COMPLETIONS` (`true` by default, set `false` to opt out)
    - `K_MSG_CLI_SHELL` (override shell detection for completion setup)
  - Resolve shell init targets by shell context:
    - `zsh`: `${ZDOTDIR:-$HOME}/.zshrc`
    - `bash`: `~/.bashrc` + login profile (`~/.bash_profile` or `~/.profile`)
    - `fish`: completion file under `~/.config/fish/completions`
  - Register completion alias for `kmsg` alongside `k-msg`.
  - Print shell reload hints after completion setup to reduce post-install confusion.
  - Keep install success resilient by warning instead of failing when completion setup cannot be applied. — Thanks @imjlk!

## 0.9.0 — 2026-03-01

### Minor changes

- [ee90600](https://github.com/k-otp/k-msg/commit/ee90600cc60e349544edee57101d5ae88002c7e0) Migrate `@k-msg/cli` to Bunli 0.7.1 and adopt the 0.7 command model.
  
  - Convert command trees to `defineGroup` for Bunli 0.7.x compatibility.
  - Add runtime-safe shell completions via `k-msg completions <bash|zsh|fish|powershell>` and `k-msg complete -- ...`.
  - Replace custom readline/arrow interactive flows with Bunli/Clack prompt APIs.
  - Standardize interactive cancellation (`Ctrl+C`) to exit with code `2`.
  - Add completion validation/smoke checks in CI and CLI distribution workflows. — Thanks @imjlk!

## 0.8.17 — 2026-02-28

### Patch changes

- Updated dependencies: channel@0.28.0, core@0.28.0, messaging@0.28.0, provider@0.28.0, template@0.28.0, k-msg@0.28.0

## 0.8.16 — 2026-02-28

### Patch changes

- Updated dependencies: channel@0.27.2, core@0.27.2, messaging@0.27.2, provider@0.27.2, template@0.27.2, k-msg@0.27.2

## 0.8.15 — 2026-02-27

### Patch changes

- Updated dependencies: channel@0.27.1, core@0.27.1, messaging@0.27.1, provider@0.27.1, template@0.27.1, k-msg@0.27.1

## 0.8.14 — 2026-02-26

### Patch changes

- Updated dependencies: channel@0.27.0, core@0.27.0, messaging@0.27.0, provider@0.27.0, template@0.27.0, k-msg@0.27.0

## 0.8.13 — 2026-02-26

### Patch changes

- Updated dependencies: channel@0.26.0, core@0.26.0, messaging@0.26.0, provider@0.26.0, template@0.26.0, k-msg@0.26.0

## 0.8.12 — 2026-02-26

### Patch changes

- Updated dependencies: channel@0.25.1, core@0.25.1, messaging@0.25.1, provider@0.25.1, template@0.25.1, k-msg@0.25.1

## 0.8.11 — 2026-02-25

### Patch changes

- Updated dependencies: channel@0.25.0, core@0.25.0, messaging@0.25.0, provider@0.25.0, template@0.25.0, k-msg@0.25.0

## 0.8.10 — 2026-02-23

### Patch changes

- Updated dependencies: channel@0.24.1, core@0.24.1, messaging@0.24.1, provider@0.24.1, template@0.24.1, k-msg@0.24.1

## 0.8.9 — 2026-02-22

### Patch changes

- Updated dependencies: channel@0.24.0, core@0.24.0, messaging@0.24.0, provider@0.24.0, template@0.24.0, k-msg@0.24.0

## 0.8.8 — 2026-02-22

### Patch changes

- Updated dependencies: channel@0.23.1, core@0.23.1, messaging@0.23.1, provider@0.23.1, template@0.23.1, k-msg@0.23.1

## 0.8.7 — 2026-02-22

### Patch changes

- Updated dependencies: channel@0.23.0, core@0.23.0, messaging@0.23.0, provider@0.23.0, template@0.23.0, k-msg@0.23.0

## 0.8.6 — 2026-02-22

### Patch changes

- Updated dependencies: channel@0.22.3, core@0.22.3, messaging@0.22.3, provider@0.22.3, template@0.22.3, k-msg@0.22.3

## 0.8.5 — 2026-02-22

### Patch changes

- Updated dependencies: channel@0.22.2, core@0.22.2, messaging@0.22.2, provider@0.22.2, template@0.22.2, k-msg@0.22.2

## 0.8.4 — 2026-02-22

### Patch changes

- Updated dependencies: channel@0.22.1, core@0.22.1, messaging@0.22.1, provider@0.22.1, template@0.22.1, k-msg@0.22.1

## 0.8.3 — 2026-02-22

### Patch changes

- Updated dependencies: channel@0.22.0, core@0.22.0, messaging@0.22.0, provider@0.22.0, template@0.22.0, k-msg@0.22.0

## 0.8.2 — 2026-02-22

### Patch changes

- Updated dependencies: channel@0.21.1, core@0.21.1, messaging@0.21.1, provider@0.21.1, template@0.21.1, k-msg@0.21.1

## 0.8.1 — 2026-02-22

### Patch changes

- Updated dependencies: channel@0.21.0, core@0.21.0, messaging@0.21.0, provider@0.21.0, template@0.21.0, k-msg@0.21.0

## 0.8.0 — 2026-02-21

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
- [adb3997](https://github.com/k-otp/k-msg/commit/adb3997754705ad24f7865e73e4bdff0f5a69360) Refactor template handling around `@k-msg/template` as the single runtime source of truth.
  
  ## `@k-msg/template` (minor)
  
  - introduce runtime-first API surface:
    - `TemplateLifecycleService`
    - `TemplatePersonalizer`, `defaultTemplatePersonalizer`, `TemplateVariableUtils`
    - `validateTemplatePayload`, `parseTemplateButtons`
  - split builder/registry/testing helpers to a dedicated subpath: `@k-msg/template/toolkit`
  - remove legacy root exports that overlapped service semantics (`TemplateService`, `MockTemplateService`, root-level builder/registry exports)
  - move personalization implementation from messaging into template package
  
  ## `@k-msg/messaging` (minor)
  
  - remove root personalization exports:
    - `VariableReplacer`
    - `VariableUtils`
    - `defaultVariableReplacer`
  - migration path: import the renamed equivalents from `@k-msg/template`
    - `TemplatePersonalizer`
    - `TemplateVariableUtils`
    - `defaultTemplatePersonalizer`
  
  ## `@k-msg/cli` (minor)
  
  - route `kakao template *` commands through `TemplateLifecycleService` instead of direct provider template method calls
  - apply template runtime validation (`validateTemplatePayload`, `parseTemplateButtons`) before provider requests for create/update flows
  
  ## `@k-msg/provider` (patch)
  
  - remove duplicate template interpolation path in Aligo send by reusing template runtime interpolation
  - apply shared template payload/button validation to Aligo and IWINV template create/update flows
  - normalize Aligo template button serialization through the shared template button parser/serializer — Thanks @imjlk!

### Patch changes

- [ce4bba0](https://github.com/k-otp/k-msg/commit/ce4bba07974365c681e29e6da2e007c968c84c74) Harden CLI installer and launcher path sync behavior to reduce unsafe overwrites across mixed install methods.
  
  - `install.sh` now skips replacing active symlink/script launchers (for example package-manager shims) and falls back to `~/.local/bin` unless `K_MSG_CLI_INSTALL_DIR` is explicitly set.
  - The npm/bun launcher sync logic now targets only active command entries and only replaces native executables, avoiding broad PATH scanning and accidental script replacement. — Thanks @imjlk!
- Updated dependencies: channel@0.20.0, core@0.20.0, messaging@0.20.0, provider@0.20.0, template@0.20.0, k-msg@0.20.0

## 0.7.1 — 2026-02-21

### Patch changes

- Updated dependencies: core@0.19.1, messaging@0.19.1, provider@0.19.1, k-msg@0.19.1

## 0.7.0 — 2026-02-19

### Minor changes

- [6a1562f](https://github.com/k-otp/k-msg/commit/6a1562f9e276b16e9125c94e71513b34888a976e) Add Cloudflare SQL schema generation APIs and Drizzle adapter helpers to `@k-msg/messaging`, including reusable SQL/Drizzle schema renderers and improved retry-safe lazy initialization for SQL-backed tracking stores and job queues.
  
  Add `k-msg db schema print` and `k-msg db schema generate` commands to `@k-msg/cli`, using `@k-msg/messaging/adapters/cloudflare` as the single source of truth for generated SQL and Drizzle schema output. — Thanks @imjlk!

### Patch changes

- Updated dependencies: core@0.19.0, messaging@0.19.0, provider@0.19.0, k-msg@0.19.0

## 0.6.2 — 2026-02-19

### Patch changes

- [7797dc8](https://github.com/k-otp/k-msg/commit/7797dc8dacc4024a2b825fe46c6f266e271e822d) - Fix provider balance CLI exit code semantics: return exit code 3 only for provider errors and 4 when capability is unsupported.
  - Update CLI/README docs to use the correct `providers list --config ...` usage and clarify capability-not-supported exit code.
  - Add GitHub repository button to docs home pages (KO/EN). — Thanks @imjlk!

## 0.6.1 — 2026-02-18

### Patch changes

- [19e519f](https://github.com/k-otp/k-msg/commit/19e519f0edcb4f3a00d07f090046f30ac5c5e87b) Harden CLI/core reliability by making option parsing deterministic (`--flag`/`--no-flag` with strict boolean validation), aligning provider error payloads to `details`, and migrating the send contract field to `templateId` (without compatibility aliases) with matching docs/tests and canonical CI parity checks. — Thanks @imjlk!
- [aafac43](https://github.com/k-otp/k-msg/commit/aafac43c09c7b95a0a50af610662c91cbc4e6c76) Remove duplicated CLI provider config metadata by sourcing labels, routing seed types, and recommended defaults from `@k-msg/provider`. Also update template option wording to `Template ID` and fix root breaking-change notes to `templateCode -> templateId`. — Thanks @imjlk!
- Updated dependencies: core@0.18.2, messaging@0.18.2, provider@0.18.2, k-msg@0.18.2

## 0.6.0 — 2026-02-18

### Minor changes

- [a63307e](https://github.com/k-otp/k-msg/commit/a63307eb4a925343b74297b8437f72caba587dff) Improve CLI send usability by clarifying raw-JSON advanced usage, adding `k-msg send --dry-run` preview mode (without provider send), and enhancing batch/error output guidance. — Thanks @imjlk!
- [48f2797](https://github.com/k-otp/k-msg/commit/48f27975b5734c760f5ec99701623865f28d8c8c) Feat: support batch sending via `k-msg send --input '[...]'` and persistence configuration (`strategy`, `repo`) in `k-msg.config.json`. — Thanks @imjlk!

### Patch changes

- Updated dependencies: core@0.18.1, provider@0.18.1, k-msg@0.18.1

## 0.5.8 — 2026-02-17

### Patch changes

- Updated dependencies: core@0.18.0, provider@0.18.0, k-msg@0.18.0

## 0.5.7 — 2026-02-17

### Patch changes

- [7c44cca](https://github.com/k-otp/k-msg/commit/7c44ccaa7eee30d2ecf494c30a388b4a9371fbeb) Avoid double-wrapping SOLAPI dependency load errors in the CLI provider registry.
  The CLI now preserves already-guided dependency errors and keeps the install guidance message single and clear. — Thanks @imjlk!
- Updated dependencies: core@0.17.0, provider@0.17.0, k-msg@0.17.0

## 0.5.6 — 2026-02-17

### Patch changes

- [d0b4040](https://github.com/k-otp/k-msg/commit/d0b404088e5aed87c7b7211a0dab6f36bee2de13) Improve package boundaries and runtime safety across provider/messaging/cli:
  
  - Make package builds deterministic by running `clean` before each build pipeline.
  - Remove stale/unused dependencies and TS references in messaging/webhook/provider.
  - Add `@k-msg/provider/aligo` subpath export and keep `@k-msg/provider/solapi` as a dedicated subpath.
  - Externalize `solapi` from provider dist output while keeping it as optional peer dependency.
  - Update CLI provider registry to lazy-load SOLAPI only when configured, with clear install guidance when missing.
  - Remove unsafe `any` casting from CLI provider capability wiring and add registry boundary tests. — Thanks @imjlk!
- Updated dependencies: core@0.16.0, provider@0.16.0, k-msg@0.16.0

## 0.5.5 — 2026-02-17

### Patch changes

- Updated dependencies: core@0.15.0, provider@0.15.0, k-msg@0.15.0

## 0.5.4 — 2026-02-16

### Patch changes

- Updated dependencies: core@0.14.0, provider@0.14.0, k-msg@0.14.0

## 0.5.3 — 2026-02-16

### Patch changes

- Updated dependencies: k-msg@0.13.0

## 0.5.2 — 2026-02-16

### Patch changes

- Updated dependencies: k-msg@0.12.0

## 0.5.1 — 2026-02-16

### Patch changes

- Updated dependencies: k-msg@0.11.0

## 0.5.0 — 2026-02-16

### Minor changes

- [9f91c30](https://github.com/k-otp/k-msg/commit/9f91c30c7ca372fc9c4caa8ba1d72cdd5eb83cdf) Improve CLI config onboarding and schema distribution:
  
  - Make `k-msg config init` interactive by default, with automatic `--template full` fallback in non-interactive environments.
  - Add `k-msg config provider add [type]` for incremental provider setup via prompts.
  - Switch default config lookup to home-based config directories with legacy `./k-msg.config.json` fallback.
  - Publish `k-msg.config.json` schema files (`latest` and `v1`) to GitHub Pages and include `$schema` in generated configs. — Thanks @imjlk!

## 0.4.1 — 2026-02-16

### Patch changes

- Updated dependencies: k-msg@0.10.1

## 0.4.0 — 2026-02-16

### Minor changes

- [09fb135](https://github.com/k-otp/k-msg/commit/09fb135888bb5d764f5dc37f8b3555b30db25d09) Formalize provider onboarding specs and add CLI doctor/preflight flow for AlimTalk readiness checks.
  
  Introduce provider onboarding registry metadata, plusId policy enforcement for ALIMTALK send, and opt-in provider live integration workflow scaffolding.
  
  Lock IWINV endpoint handling to built-in defaults (no base URL env/config overrides) and remove those fields from CLI/provider examples and docs. — Thanks @imjlk!

### Patch changes

- Updated dependencies: k-msg@0.10.0

## 0.3.4 — 2026-02-16

### Patch changes

- [8b5de1c](https://github.com/k-otp/k-msg/commit/8b5de1ca4e015f2cf1944ea4d067d4c880a53591) Fix global `@k-msg/cli` startup failure when running outside a project that has `bunli.config.*`.
  
  - `createKMsgCli()` now passes explicit CLI metadata (`name`, `version`, `description`) to Bunli.
  - This allows `k-msg` to start correctly even when the current working directory does not contain a Bunli config file.
  - Added an E2E test that runs CLI from a temporary directory without `bunli.config.*`. — Thanks @imjlk!

## 0.3.3 — 2026-02-16

### Patch changes

- Updated dependencies: k-msg@0.9.0

## 0.3.2 — 2026-02-16

### Patch changes

- [4faaeec](https://github.com/k-otp/k-msg/commit/4faaeec2b7e81c20a7695e9d84214cdaf92afa6b) Align the CLI bootstrap with Bunli type-generation by registering commands from
  `apps/cli/.bunli/commands.gen.ts`, and run `bunli generate` before local `test`,
  `dev`, and `build:js` scripts so command registration works reliably in fresh
  environments and CI. — Thanks @imjlk!

## 0.3.1 — 2026-02-16

### Patch changes

- [4aaa986](https://github.com/k-otp/k-msg/commit/4aaa9865c6df4d611e8f64bdd509a500cb9cda42) Narrow AI auto-JSON detection to explicit Codex/MCP runtime env keys to avoid
  switching human CLI output to JSON on unrelated environment variables. — Thanks @imjlk!

## 0.3.0 — 2026-02-16

### Minor changes

- [204531e](https://github.com/k-otp/k-msg/commit/204531ea503a51fc0ee320fa53cf95f0293f66e8) Integrate Bunli `@bunli/plugin-ai-detect` into the CLI and auto-enable JSON output
  in AI-agent environments (including custom detections for `CODEX_*` and `MCP_*`). — Thanks @imjlk!

## 0.2.0 — 2026-02-15

### Minor changes

- [67c2d28](https://github.com/k-otp/k-msg/commit/67c2d28e0232276e105ff0bcbef5b544990a5e5f) Publish `@k-msg/cli` to npm as a lightweight Node launcher that downloads and runs
  the `bunli build:all` native binaries from GitHub Releases (OIDC publish in CI). — Thanks @imjlk!

## 0.1.1 — 2026-02-15

### Patch changes

- Initial CLI release.

