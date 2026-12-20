---
title: "@k-msg/channel"
description: "Generated from `packages/channel/README_ko.md`"
---
`k-msg`의 Kakao 채널 처리를 위한 런타임 중심 패키지입니다.

## 설치

```bash
npm install @k-msg/channel @k-msg/core
# or
bun add @k-msg/channel @k-msg/core
```

## 런타임 API (`@k-msg/channel`)

루트 export는 런타임 전용입니다.

- `KakaoChannelCapabilityService`
- `KakaoChannelBindingResolver`
- `KakaoChannelLifecycleService`
- 런타임 타입 (`KakaoChannelCapabilityMode`, `KakaoChannelBinding`, `ResolvedKakaoChannelBinding`, `KakaoChannelListItem` 등)

### capability 모드

- `api`: provider가 채널 온보딩 API(`list/auth/add/categories`)를 제공
- `manual`: 수동 온보딩 모델(채널 온보딩 API 호출 불가)
- `none`: 채널 온보딩 API 자체를 제공하지 않음

### 예시: 바인딩 해석

```ts
import { KakaoChannelBindingResolver } from "@k-msg/channel";

const resolver = new KakaoChannelBindingResolver(config);

const resolved = resolver.resolve({
  providerId: "solapi-main",
  channelAlias: "main",
});

// 우선순위: explicit > alias > defaults > provider config
// 다른 provider에 묶인 alias(지정한 alias나 defaults.kakao.channel)는 건너뜁니다
console.log(resolved.senderKey, resolved.plusId);
```

### 예시: provider lifecycle 호출

```ts
import { KakaoChannelLifecycleService } from "@k-msg/channel";

const service = new KakaoChannelLifecycleService(provider);

const channels = await service.list();
if (channels.isSuccess) {
  console.log(channels.value); // source="api" 포함 KakaoChannelListItem[]
}
```

## Toolkit API (`@k-msg/channel/toolkit`)

> **실험적 기능.** toolkit은 프로덕션 저장소가 아니라 참조 구현입니다. 모든 매니저는 상태를 메모리에만 두므로 프로세스가 재시작하면 사라지고 프로세스 사이에 공유되지 않으며, 영속화 옵션은 없습니다. `BusinessVerifier`는 로컬 형식 검사만으로 점수를 매기고 사업자 조회나 OCR 서비스를 호출하지 않습니다. export에는 `@experimental` 표시가 있고 마이너 릴리스에서 바뀌거나 제거될 수 있습니다. provider와 연동되는 채널 작업에는 위의 런타임 API를 쓰세요.

기존 in-memory/관리 도구는 toolkit 서브패스로 분리되었습니다. 이 영역은 테스트/데모/관리용 로컬 상태 헬퍼이며, 채널 자체는 이미 provider 승인된 레코드라고 가정합니다. 따라서 실제 provider 승인/심사 lifecycle, 발신번호 검증, OTP 발급 흐름은 모델링하지 않습니다.

- `KakaoChannelManager`
- `KakaoSenderNumberManager`
- `ChannelCRUD`
- `PermissionManager`
- `ChannelService`
- `BusinessVerifier`
- 레거시 channel 타입

```ts
import { KakaoChannelManager } from "@k-msg/channel/toolkit";
```

## 라이선스

MIT

