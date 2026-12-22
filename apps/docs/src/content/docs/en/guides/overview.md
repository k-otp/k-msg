---
title: "Overview"
description: "Generated from `README.md`"
---
Korean multi-channel messaging toolkit with pluggable providers.

Unified end-user API:

- `new KMsg({ providers, routing, defaults, hooks })`
- `kmsg.send({ type, ... })` (default SMS when `type` is omitted)

## What is K-Message?

K-Message is a TypeScript library for Korean multi-channel messaging platforms.
Manage SMS, LMS, AlimTalk, and FriendTalk with a single unified API.

### Key Features

- **Multi-channel sending with one API**: Unified management of SMS, LMS, AlimTalk, FriendTalk
- **Multiple provider support**: Pluggable support for Korean messaging providers (SOLAPI, IWINV, Aligo, NHN Cloud)
- **TypeScript native**: Full type safety and IDE autocomplete support
- **Result pattern**: Explicit error handling for safe business logic
- **Bun optimized**: Performance optimized for modern JavaScript runtime

### Quick Example

```ts
import { KMsg } from "k-msg";
import { IWINVProvider } from "@k-msg/provider";

const kmsg = new KMsg({
  providers: [
    new IWINVProvider({
      apiKey: process.env.IWINV_API_KEY!, // AlimTalk
      smsApiKey: process.env.IWINV_SMS_API_KEY!, // SMS/LMS
      smsAuthKey: process.env.IWINV_SMS_AUTH_KEY!,
      smsSenderNumber: "01000000000",
    }),
  ],
});

const result = await kmsg.send({ to: "01012345678", text: "Hello!" });
if (result.isFailure) console.error(result.error.code, result.error.message);
```

To try the API without provider credentials, use `MockProvider` from `@k-msg/provider`.

### When to Use

- When you need SMS/AlimTalk for Korean market services
- When using multiple messaging providers or planning provider migration
- TypeScript projects requiring type-safe messaging APIs
- When automatic failover is needed for high availability

### Used in Production

[K-OTP](https://k-otp.dev), a phone-verification OTP API for apps serving Korean users, sends its codes with k-msg: AlimTalk first through the IWINV provider, with an SMS failover, k-msg's error details to tell refused sends from unknown outcomes, and encrypted delivery tracking. See the [K-OTP case study](https://k-msg.and.guide/en/guides/use-cases/k-otp/) for the pattern.

## Installation

```bash
npm install k-msg @k-msg/provider
# or
bun add k-msg @k-msg/provider
```

`k-msg` brings in `@k-msg/core` and `@k-msg/messaging`; providers such as `IWINVProvider` and `MockProvider` come from `@k-msg/provider`.

SOLAPI's SDK is an optional peer dependency of `@k-msg/provider`. If you use SOLAPI, as the Quick Start below does, also install `solapi` and import the provider from `@k-msg/provider/solapi`:

```bash
npm install solapi
# or
bun add solapi
```

### TypeScript module resolution

The packages ship an ESM build (`import`) and a CommonJS build (`require`), each with its own type declarations (`.d.ts` and `.d.cts`), except `@k-msg/webhook`, which is ESM-only. The types resolve without `skipLibCheck` under these `moduleResolution` settings:

- `"nodenext"` / `"node16"`, from ESM and CommonJS files
- `"bundler"`

The legacy `"node"` (`node10`) resolution ignores `exports`, so subpath imports such as `k-msg/core` or `@k-msg/provider/solapi` do not resolve under it. CI checks the packed packages with arethetypeswrong, publint and a `nodenext` consumer project ([`scripts/ci/README.md`](https://github.com/k-otp/k-msg/blob/main/scripts/ci/README.md#check-package-typesmjs)).

## Quick Start

```ts
import { KMsg } from "k-msg";
import { IWINVProvider } from "@k-msg/provider";
import { SolapiProvider } from "@k-msg/provider/solapi";

const kmsg = new KMsg({
  providers: [
    new SolapiProvider({
      apiKey: process.env.SOLAPI_API_KEY!,
      apiSecret: process.env.SOLAPI_API_SECRET!,
      defaultFrom: "01000000000",
    }),
    new IWINVProvider({
      apiKey: process.env.IWINV_API_KEY!,
      baseUrl: "https://alimtalk.bizservice.iwinv.kr",
      smsApiKey: process.env.IWINV_SMS_API_KEY,
      smsAuthKey: process.env.IWINV_SMS_AUTH_KEY,
      smsSenderNumber: "01000000000",
    }),
  ],
  routing: {
    defaultProviderId: "solapi",
    byType: {
      ALIMTALK: "iwinv",
    },
  },
  defaults: {
    from: "01000000000",
    sms: { autoLmsBytes: 90 },
  },
});

// Default SMS (type omitted)
await kmsg.send({ to: "01012345678", text: "hello" });

// Typed send (AlimTalk)
await kmsg.send({
  type: "ALIMTALK",
  to: "01012345678",
  templateId: "AUTH_OTP",
  variables: { code: "123456" },
});
```

## ALIMTALK Failover

Use standardized failover options on ALIMTALK:

```ts
await kmsg.send({
  type: "ALIMTALK",
  to: "01012345678",
  templateId: "AUTH_OTP",
  variables: { code: "123456" },
  failover: {
    enabled: true,
    fallbackChannel: "sms",
    fallbackContent: "Fallback SMS text",
    fallbackTitle: "Fallback title (LMS)",
  },
});
```

If provider-native mapping is unsupported or partial, providers return warnings such as:

- `FAILOVER_UNSUPPORTED_PROVIDER`
- `FAILOVER_PARTIAL_PROVIDER`

Delivery-tracking API-level fallback can then auto-retry SMS/LMS once when:

- message type is `ALIMTALK`
- failover is enabled
- delivery status becomes `FAILED`
- failure is classified as non-Kakao-user failure

## Field Crypto (Security Audit v1)

`@k-msg/core` and `@k-msg/messaging` now support field-level crypto with:

- `FieldMode`: `plain | encrypt | encrypt+hash | mask`
- secure default when `fieldCrypto` is enabled
- fail mode: `closed` by default (`open` must be explicit)
- AAD binding for `messageId/providerId/tableName/fieldPath`
- hash lookup (`to_hash`, `from_hash`) without deterministic encryption dependency

Quick example with AES-GCM provider:

```ts
import {
  createAesGcmFieldCryptoProvider,
  type FieldCryptoConfig,
} from "@k-msg/core";
import { createD1DeliveryTrackingStore } from "@k-msg/messaging/adapters/cloudflare";

const provider = createAesGcmFieldCryptoProvider({
  activeKid: "k-2026-01",
  keys: {
    "k-2026-01": process.env.KMSG_AES_KEY_BASE64URL!,
  },
  hashKeys: {
    "k-2026-01": process.env.KMSG_HMAC_KEY_BASE64URL!,
  },
  keyEncoding: "base64url",
  hashKeyEncoding: "base64url",
});

const fieldCrypto: FieldCryptoConfig = {
  enabled: true,
  failMode: "closed",
  fields: {
    to: "encrypt+hash",
    from: "encrypt+hash",
    "metadata.phoneNumber": "encrypt+hash",
  },
  provider,
};

const trackingStore = createD1DeliveryTrackingStore(env.DB, {
  tableName: "message_delivery_tracking",
  fieldCryptoSchema: {
    enabled: true,
    mode: "secure",
    compatPlainColumns: false,
  },
  fieldCrypto: {
    config: fieldCrypto,
    tenantId: "tenant-a",
  },
});
```

Migration, threat model, and retention guidance are documented in:

- [Security Policy](https://k-msg.and.guide/en/guides/security/)
- [Security Glossary](https://k-msg.and.guide/en/guides/security/glossary/)
- [Field Crypto v1](https://k-msg.and.guide/en/guides/security/field-crypto-v1/)
- [Key Management and Rotation](https://k-msg.and.guide/en/guides/security/key-management-rotation/)
- [Migration Orchestrator](https://k-msg.and.guide/en/guides/security/migration-orchestrator/)
- [Auto Mitigation](https://k-msg.and.guide/en/guides/security/auto-mitigation/)
- [Security Recipes](https://k-msg.and.guide/en/guides/security/recipes/)
- [KR B2B Retention](https://k-msg.and.guide/en/guides/security/kr-b2b-retention/)

If you are new to security terms, start here first:

- English: [Security Glossary](https://k-msg.and.guide/en/guides/security/glossary/) -> [Security Recipes](https://k-msg.and.guide/en/guides/security/recipes/)
- Korean: [보안 용어집](https://k-msg.and.guide/guides/security/glossary/) -> [보안 레시피](https://k-msg.and.guide/guides/security/recipes/)

## Project Roadmap

Future development follows the implementation-aware roadmap:

- English roadmap: [`ROADMAP.md`](https://github.com/k-otp/k-msg/blob/main/ROADMAP.md)
- Korean roadmap: [`ROADMAP_ko.md`](https://github.com/k-otp/k-msg/blob/main/ROADMAP_ko.md)

The roadmap is a living document and is updated quarterly based on operational metrics and user feedback.

## Monorepo Packages

- `@k-msg/core`: core types/utilities (`Provider`, `SendOptions`, `Result`, `KMsgError`, ...)
- `@k-msg/messaging`: `KMsg` facade (normalization + routing)
- `@k-msg/provider`: built-in runtime-neutral providers (IWINV / Aligo / Mock)
- `@k-msg/provider/solapi`: SOLAPI provider (`solapi` must be installed by the user app)
- `@k-msg/template`: template interpolation utilities
- `@k-msg/analytics`, `@k-msg/webhook`, `@k-msg/channel`: optional supporting packages

## Dependency Policy

- Core packages/apps (`packages/*`, `apps/*`) prioritize stability.
- Example projects (`examples/*`) depend on the published packages (`latest`) and are upgraded on a separate, periodic track.
- `bun run deps:outdated:core` reviews the workspace dependencies; `bun run examples:standalone` installs each example from npm and typechecks it.

## Release Ops

Release automation and changeset policy are documented in:

- [`./.sampo/README.md`](https://github.com/k-otp/k-msg/blob/main/.sampo/README.md)

## Breaking Changes

- Legacy `Platform` / `UniversalProvider` / `StandardRequest` public APIs were removed.
- Message discriminant is `type` (old `channel` naming was removed).
- `templateCode` was renamed to `templateId`.

