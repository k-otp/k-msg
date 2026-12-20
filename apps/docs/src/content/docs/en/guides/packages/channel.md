---
title: "@k-msg/channel"
description: "Generated from `packages/channel/README.md`"
---
Runtime-first Kakao channel orchestration for `k-msg`.

## Installation

```bash
npm install @k-msg/channel @k-msg/core
# or
bun add @k-msg/channel @k-msg/core
```

## Runtime API (`@k-msg/channel`)

Root exports are runtime-focused:

- `KakaoChannelCapabilityService`
- `KakaoChannelBindingResolver`
- `KakaoChannelLifecycleService`
- runtime types (`KakaoChannelCapabilityMode`, `KakaoChannelBinding`, `ResolvedKakaoChannelBinding`, `KakaoChannelListItem`, ...)

### Capability modes

- `api`: provider exposes channel onboarding APIs (`list/auth/add/categories`)
- `manual`: provider requires manual onboarding (no channel onboarding API calls)
- `none`: provider does not support channel onboarding APIs

### Example: resolve config binding

```ts
import { KakaoChannelBindingResolver } from "@k-msg/channel";

const resolver = new KakaoChannelBindingResolver(config);

const resolved = resolver.resolve({
  providerId: "solapi-main",
  channelAlias: "main",
  senderKey: undefined,
  plusId: undefined,
});

// precedence: explicit > alias > defaults > provider config
// aliases (named or defaults.kakao.channel) bound to another provider are skipped
console.log(resolved.senderKey, resolved.plusId);
```

### Example: provider lifecycle calls

```ts
import { KakaoChannelLifecycleService } from "@k-msg/channel";

const service = new KakaoChannelLifecycleService(provider);

const channels = await service.list();
if (channels.isSuccess) {
  console.log(channels.value); // KakaoChannelListItem[] with source="api"
}
```

## Toolkit API (`@k-msg/channel/toolkit`)

> **Experimental.** The toolkit is a reference implementation, not a production store. Every manager keeps its state in memory, so it is lost when the process restarts and is not shared between processes; there is no persistence option. `BusinessVerifier` scores requests from local format checks only: it calls no business registry or OCR service. The exports are marked `@experimental` and may change or be removed in a minor release. For provider-backed channel operations, use the runtime API above.

In-memory channel/admin helpers are now toolkit-only exports. They are local-state utilities for tests, demos, and admin tooling. They assume the channel record is already approved by the provider and do not model provider approval/review lifecycles, sender verification, or OTP issuance:

- `KakaoChannelManager`
- `KakaoSenderNumberManager`
- `ChannelCRUD`
- `PermissionManager`
- `ChannelService`
- `BusinessVerifier`
- legacy channel types

```ts
import { KakaoChannelManager } from "@k-msg/channel/toolkit";
```

## License

MIT

