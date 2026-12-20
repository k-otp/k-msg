---
title: "k-msg"
description: "Generated from `packages/k-msg/README_ko.md`"
---
주요 공개 API를 재수출(re-export)하는 통합 패키지입니다:

- `@k-msg/messaging`의 `KMsg`, 설정 타입(`KMsgConfig`, `KMsgRoutingConfig`, `KMsgDefaultsConfig`), `estimateSmsBytes`
- `@k-msg/core`의 일부 export (`Result`, `KMsgError`, 배달 상태 헬퍼와 `DeliveryStatus` 타입 등)

프로바이더 및 고급/런타임 전용 API는 각 패키지에서 직접 import 합니다.

- `@k-msg/provider`
- `@k-msg/provider/solapi`
- `@k-msg/messaging/tracking`
- `@k-msg/messaging/{sender,queue}`
- `@k-msg/messaging/adapters/*`

필드 암호화 헬퍼(`createAesGcmFieldCryptoProvider`, 키 리졸버, `FieldCryptoConfig`, `createDefaultMasker`와 관련 타입)는 `k-msg/core`에서 import 합니다. `k-msg` 루트의 같은 이름 export는 deprecated이며 이후 minor 릴리즈에서 제거됩니다.

번들 크기에 민감한 환경에서 core 유틸만 필요하면 `k-msg` 루트 대신 `k-msg/core` 경로를 권장합니다. `@k-msg/core`를 직접 설치했다면 같은 유틸을 `@k-msg/core`에서 import해도 됩니다.

```ts
import { parseErrorRetryPolicyFromJson } from "k-msg/core";
```

## 설치

```bash
npm install k-msg @k-msg/provider
# or
bun add k-msg @k-msg/provider
```

`k-msg`는 `@k-msg/core`와 `@k-msg/messaging`을 함께 설치합니다. `IWINVProvider`, `MockProvider` 같은 provider는 `@k-msg/provider`에 있습니다.

SOLAPI SDK는 `@k-msg/provider`의 선택적 peer dependency입니다. 아래 빠른 시작처럼 SOLAPI를 사용한다면 `solapi`도 설치하고 provider는 `@k-msg/provider/solapi`에서 import하세요:

```bash
npm install solapi
# or
bun add solapi
```

## 빠른 시작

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
      smsApiKey: process.env.IWINV_SMS_API_KEY,
      smsAuthKey: process.env.IWINV_SMS_AUTH_KEY,
    }),
  ],
  routing: {
    defaultProviderId: "solapi",
    byType: {
      ALIMTALK: "iwinv",
    },
  },
  defaults: {
    sms: { autoLmsBytes: 90 },
  },
});

// 기본 SMS (type 생략)
await kmsg.send({ to: "01012345678", text: "hello" });

// 알림톡
await kmsg.send({
  type: "ALIMTALK",
  to: "01012345678",
  templateId: "AUTH_OTP",
  variables: { code: "123456" },
});
```

## 런타임 어댑터 경로

런타임 전용 구현은 아래 서브패스로 사용합니다.

- `k-msg/adapters/bun`
- `k-msg/adapters/node`
- `k-msg/adapters/cloudflare`

```ts
import { SqliteDeliveryTrackingStore } from "k-msg/adapters/bun";
import { createD1DeliveryTrackingStore } from "k-msg/adapters/cloudflare";
```

