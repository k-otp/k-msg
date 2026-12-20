---
title: "@k-msg/messaging"
description: "Generated from `packages/messaging/README_ko.md`"
---
K-Message 플랫폼의 런타임 중립 메시징 코어 패키지입니다.

## 설치

```bash
npm install @k-msg/messaging @k-msg/core @k-msg/provider
# or
bun add @k-msg/messaging @k-msg/core @k-msg/provider
```

아래 기본 사용 예제는 SOLAPI를 사용합니다. SOLAPI SDK는 `@k-msg/provider`의 선택적 peer dependency이므로, SOLAPI를 사용한다면 `solapi`도 설치하세요:

```bash
npm install solapi
# or
bun add solapi
```

## 런타임 어댑터 경로

루트(`@k-msg/messaging`)는 런타임 중립 API만 제공합니다.

- `@k-msg/messaging/adapters/bun`
  - `BunSqlDeliveryTrackingStore`, `SqliteDeliveryTrackingStore`, `SQLiteJobQueue`
- `@k-msg/messaging/adapters/node`
  - `DeliveryTracker`, `JobProcessor`, `MessageJobProcessor`, `MessageRetryHandler`
- `@k-msg/messaging/adapters/cloudflare`
  - Hyperdrive/Postgres/MySQL/D1 SQL 어댑터
  - Drizzle 래핑 SQL client/store 팩토리
  - SQL/Drizzle 스키마 생성 유틸
  - KV/R2/DO 기반 object storage 어댑터

## 마이그레이션 (Breaking)

- 루트(`@k-msg/messaging`)에서 제거된 심볼:
  - `BunSqlDeliveryTrackingStore`, `SqliteDeliveryTrackingStore`, `SQLiteJobQueue`
  - `JobProcessor`, `MessageJobProcessor`, `MessageRetryHandler`
  - `createDeliveryTrackingHooks`, `DeliveryTrackingService`, `InMemoryDeliveryTrackingStore`
  - `BulkMessageSender`
  - `Job`, `JobQueue`, `JobStatus`
  - `VariableReplacer`, `VariableUtils`, `defaultVariableReplacer`
- 대체 경로:
  - Bun 관련: `@k-msg/messaging/adapters/bun`
  - Node 관련: `@k-msg/messaging/adapters/node`
  - Tracking 관련: `@k-msg/messaging/tracking`
  - Sender 관련: `@k-msg/messaging/sender`
  - Queue 관련: `@k-msg/messaging/queue`
  - 템플릿 개인화 관련: `@k-msg/template` (`TemplatePersonalizer`, `TemplateVariableUtils`, `defaultTemplatePersonalizer`)
- `JobProcessor`/`MessageJobProcessor`는 이제 `jobQueue`를 반드시 주입해야 합니다.

### 메시지 큐 전달 안전성 (Breaking)

`MessageJobProcessor`는 발송하기 전에 수신자별 진행 상황을 저장하므로, 재시도, 재시작, 오래된 워커 때문에 이미 결과가 있는 수신자에게 다시 보내지 않습니다. 정확히 한 번(exactly-once) 전달을 보장하지는 않습니다.

업그레이드 전에:

- **먼저 큐를 비우세요.** 이전 버전이 만든 작업에는 receipt가 없습니다. 이런 작업이 대기(pending) 또는 처리(processing) 중일 때 새 프로세서가 가져가면 그 작업의 모든 수신자에게 다시 발송합니다. 작업 생성을 멈추고, 이전 워커가 대기·처리 중인 작업을 끝내게(또는 실패시키게) 한 뒤 배포하세요.
- checkpoint를 지원하는 큐를 사용하세요. `SQLiteJobQueue`, `HyperdriveJobQueue`(D1, Postgres, MySQL; Postgres용 Hyperdrive는 쿼리 캐시를 꺼야 합니다), Durable Object 큐가 지원합니다. 직접 만든 `JobQueue`는 `checkpoint`가 선택 메서드라 컴파일은 되지만, `checkpoint(jobId, data, attempt)`가 없으면 `MessageJobProcessor`가 생성 시점에 예외를 던집니다. 이 메서드는 작업이 여전히 그 attempt로 처리 중인지 확인하는 것과 함께 작업의 `data`를 원자적으로 교체해야 하고, 그렇지 않으면 `JobCheckpointLostError`(`@k-msg/messaging/queue`)로 reject해야 하며, `leaseMs`가 있으면 lease를 연장해야 합니다. `complete()`와 `fail()`도 `JobSettleOptions.attempt`를 지키면 오래된 워커가 작업을 넘겨받은 워커의 작업을 정리하지 못합니다. KV 큐와 R2 큐는 지원하지 않습니다. R2의 읽기-쓰기 확인은 두 isolate가 모두 통과할 수 있고, KV는 오래된 값을 읽을 수 있습니다.

달라지는 점:

- **수신자는 한 명씩 순서대로 발송합니다.** `concurrency`는 수신자가 아니라 작업 수를 제한합니다. 큰 목록은 여러 작업과 워커로 나누세요.
- **`RATE_LIMIT_EXCEEDED`만 자동으로 재시도**하며, rate limit에 걸린 수신자에 대해서만 재시도합니다. `INVALID_REQUEST`, 인증, 잔액 부족, provider 5xx 등 나머지 실패는 해당 수신자에게는 최종 실패이고 재시도하지 않습니다. 재시도가 중복 발송이 될 수 있기 때문입니다. 전송 오류나 끝나지 않은 receipt는 결과를 알 수 없는 상태(`OUTCOME_UNKNOWN`)이므로 provider와 대조해서 확인하세요. 재시도를 강제하려고 receipt를 지우지 마세요.
- **`job.error`와 `job:failed`는 요약입니다.** 실패한 수신자 수와, 첫 번째 실패의 위치 및 에러 코드만 담습니다(예: `1 recipient(s) failed or have an unknown outcome (first: recipient 3, INVALID_REQUEST); ...`). 전화번호나 provider 메시지는 들어가지 않습니다. 수신자별 상세는 `getJob(id).data`의 receipt에 있습니다.
- **작업 크기에 제한이 있습니다.** checkpoint마다 작업 행 전체를 다시 쓰므로 수신자 수의 제곱에 비례해 쓰기량이 늘고, 행은 데이터베이스 한도(D1: 2 MB)에 맞아야 합니다. `maxRecipientsPerJob`(기본 1000)와 `maxJobBytes`(기본 1,000,000, receipt 몫 포함)를 넘으면 `queueMessage()`, `queueBulkMessages()`, `scheduleMessage()`가 `MessageJobTooLargeError`를 던집니다. 수신자 1,000명짜리 작업은 총 약 95 MB를 쓰고 행 크기는 약 130 KB에 머뭅니다. 더 큰 행을 받는 데이터베이스에서만 한도를 올리세요.
- **`__kmsgDelivery`는 예약된 키입니다.** receipt는 큐에 들어간 요청의 이 키 아래에 저장됩니다. 이 키가 있는 요청은 거부하고, 다른 작업이 쓴 receipt는 무시하므로 신뢰할 수 없는 입력으로 수신자를 발송 완료로 표시할 수 없습니다. 재시작과 재시도 사이에도 이 필드를 보존하세요.
- **checkpoint마다 lease가 연장됩니다.** 그래서 `leaseMs`는 목록 전체가 아니라 한 번의 발송 시간보다만 길면 됩니다.
- 호출자가 지정한 `providerOptions.requestId`와 `correlationId`는 그대로 provider에 전달되며 작업 ID보다 우선합니다. 수신자별 발송을 구분하는 값은 provider가 받는 `messageId`이고, 같은 수신자를 재시도해도 이 값은 그대로입니다.

- `MessageRetryHandler`는 provider 기능 공백을 메우는 애플리케이션 레벨 retry orchestrator입니다. 실제 재전송은 호출자가 `execute(attempt, item)` 콜백으로 주입해야 하며, 핸들러는 retry 타이밍과 정책, 큐 상태만 관리합니다.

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

## 기본 사용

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
});

await kmsg.send({ to: "01012345678", text: "hello" });
```

### SMS와 LMS

`type`을 생략하면 `KMsg`는 `defaults.sms.autoLmsBytes`(기본 90바이트)보다 긴 텍스트를 LMS로 보냅니다. ASCII 문자는 1바이트, 한글 등 그 밖의 문자는 2바이트로 셉니다. `estimateSmsBytes()`도 같은 방식으로 세므로, 보내기 전에 입력을 검사할 때 쓸 수 있습니다:

```ts
import { estimateSmsBytes } from "@k-msg/messaging";

if (estimateSmsBytes(text) > 2_000) {
  // 일반적인 LMS 한도보다 깁니다.
}
```

## 전화번호

`send()`는 provider를 고르기 전에 `to`와 (값이 있으면) `from`을 정규화하므로, 모든 provider가 같은 번호를 받습니다. 공백, 하이픈, 점, 괄호를 지우고, 전각 숫자를 바꾸고, 한국 국제 형식을 국내 형식으로 바꿉니다. `+82 10-1234-5678`, `82-10-1234-5678`, `+82 010 1234 5678`은 모두 `01012345678`이 됩니다. 빈 `from`은 지워지므로 provider에 설정된 발신번호가 쓰입니다.

정규화 후 허용하는 번호:

| 형식         | 패턴                                 | `to` | `from` |
| ------------ | ------------------------------------ | ---- | ------ |
| 휴대전화     | `01[016789]` + 7–8자리               | 허용 | 허용   |
| 서울 유선    | `02` + 7–8자리                       | 허용 | 허용   |
| 그 밖의 유선 | `0[3-6][1-5]` + 7–8자리              | 허용 | 허용   |
| 대표번호     | `15XX`/`16XX`/`18XX` + 4자리 (8자리) | 불가 | 허용   |
| 인터넷전화   | `070` + 7–8자리                      | 불가 | 허용   |
| 평생번호     | `050X` + 7–8자리                     | 불가 | 허용   |

팩스 번호는 050X나 070 번호인 경우가 많으므로 `FAX`의 수신번호는 `from` 열을 따릅니다.

그 밖의 번호는 provider를 호출하기 전에 `send()`가 `KMsgError` `INVALID_REQUEST`로 실패합니다. `details.field`는 `"to"` 또는 `"from"`이고, `details.reason`은 `EMPTY`, `INVALID_CHARACTERS`, `INVALID_FORMAT`, `SENDER_ONLY_NUMBER`(대표번호, 070, 050X 번호를 `to`로 쓴 경우), `UNSUPPORTED_COUNTRY` 중 하나입니다. 메시지에는 번호가 들어가지 않습니다. 이 실패는 어느 provider도 받지 않는 발송과 같은 방식으로 알려집니다. `onBeforeSend`가 실행된 뒤 `onError`와 `onFinal`이 호출됩니다. 대량 발송에서는 그 항목만 실패합니다.

국제 번호: 국가번호가 82가 아닌 `+` 번호는 `UNSUPPORTED_COUNTRY`로 실패합니다. SOLAPI는 해외로 보낼 수 있습니다. 타입을 지정한 발송에 `options.country`(예: `"1"`)를 주면 `to`는 4–14자리 숫자인지만 검사하고 국내 번호 부분만 보냅니다(`country: "1"`과 `+1 415-555-0100`은 `4155550100`이 됩니다). IWINV와 Aligo는 한국 번호로만 보내므로, 이런 발송은 요청 전에 `UNSUPPORTED_COUNTRY`로 거절합니다. SOLAPI의 `defaultCountry`가 82가 아니어도 `KMsg`는 이를 알 수 없으니, 발송마다 `options.country`를 지정하세요.

`@k-msg/core`의 `normalizePhoneNumber()`도 같은 규칙을 적용하므로, 예를 들어 입력 폼을 검사할 때 쓸 수 있습니다:

```ts
import { normalizePhoneNumber } from "@k-msg/core";

normalizePhoneNumber("+82 10-1234-5678");
// { ok: true, value: "01012345678", type: "mobile", country: "82" }
normalizePhoneNumber("1588-1234", { kind: "sender" });
// { ok: true, value: "15881234", type: "representative", country: "82" }
normalizePhoneNumber("1588-1234");
// { ok: false, reason: "SENDER_ONLY_NUMBER", message: "..." }
```

## 라우팅

`routing.byType`으로 메시지 타입별 provider를 정할 수 있습니다. provider 자격 증명 없이 라우팅을 시험하려면 `MockProvider`마다 다른 id를 주세요:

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

설정 객체를 생성자 밖에서 만들 때는 내보낸 `KMsgConfig`, `KMsgRoutingConfig`, `KMsgDefaultsConfig`, `RoutingStrategy` 타입을 쓸 수 있습니다.

## 대량 발송

배열을 넘기면 provider별로 묶어 최대 50건(provider의 배치 한도가 더 작으면 그 값) 단위로 보내고, 메시지마다 `Result`를 돌려줍니다.

## 타임아웃과 취소

provider 호출은 기본적으로 한 번에 30초로 제한됩니다. 설정의 `timeoutMs`로 바꾸거나, `send()`와 `sendOrThrow()`의 두 번째 인자로 그 호출에만 다르게 줄 수 있고, `0`이나 `Infinity`면 끕니다.

```ts
const kmsg = new KMsg({ providers: [provider], timeoutMs: 10_000 });

const result = await kmsg.send(
  { to: "01012345678", text: "hello" },
  { timeoutMs: 5_000 }, // 이 호출에만
);
if (result.isFailure && result.error.code === "NETWORK_TIMEOUT") {
  // provider가 그래도 발송할 수 있으니, 다시 보내기 전에 상태를 확인하세요.
}
```

두 번째 인자에는 provider로 전달되는 `AbortSignal`과 `fetch` 구현도 넘길 수 있습니다. `KMsg`는 넘긴 signal이 중단되거나 타임아웃이 지나면 중단되는 signal을 provider에 줍니다. 타임아웃이면 발송은 재시도 가능한 `NETWORK_TIMEOUT`(`details.timeoutMs`)으로, 직접 중단하면 `REQUEST_ABORTED`로 실패하며, 둘 중 어느 쪽이 먼저 일어났는지로 구분합니다. 예외는 SOLAPI입니다. SDK가 요청을 이미 보낸 뒤의 중단이나 타임아웃은 SDK가 메시지를 그래도 보낼 수 있어서 `details.requestSent: true`인 `REQUEST_ABORTED`가 됩니다.

- 타임아웃은 provider 호출마다 적용됩니다. 배치에서는 배치 전체가 아니라 메시지마다 적용되고, 옵션은 배치가 함께 씁니다. 훅과 영속화 시간은 포함하지 않습니다.
- 타임아웃된 요청도 provider에 이미 닿아 발송될 수 있습니다. [멱등 발송](#멱등-발송)을 쓰면 그 키는 결과를 알 수 없는 발송으로 유지되어(기본값 `onUnknownOutcome: "hold"`), 같은 키로 재시도해도 다시 보내지 않습니다.
- provider가 지원하는 항목은 `provider.transportCapabilities`(`abortSignal`, `injectableFetch`)에 선언되어 있습니다. signal을 무시하는 provider는 타임아웃이 되면(타임아웃이 켜져 있을 때는 넘긴 signal이 중단되어도) `KMsg`가 더 기다리지 않고 나중 결과를 버립니다. 요청 자체는 계속 진행되어 메시지가 발송될 수 있습니다.
- 잡 큐 프로세서(`JobProcessor`)는 provider를 직접 호출하므로 `KMsg`의 타임아웃이 적용되지 않습니다. `BulkSender`는 `KMsg`로 보내므로 적용됩니다.

## 멱등 발송

발송에 `idempotencyKey`를 주고 저장소를 설정하면, 재시도해도 메시지가 두 번
나가지 않습니다.

```ts
import { InMemoryIdempotencyStore, KMsg } from "@k-msg/messaging";

const kmsg = new KMsg({
  providers: [provider],
  idempotency: { store: new InMemoryIdempotencyStore() }, // ttlMs 기본 24시간
});

const result = await kmsg.send({
  to: "01012345678",
  text: "[K-OTP] 인증번호 123456",
  idempotencyKey: `otp:${requestId}`,
});
```

`ttlMs` 안에 같은 키로 다시 보내면:

| 첫 발송                                                                                                                  | 두 번째 발송                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 성공                                                                                                                     | 첫 결과(같은 `messageId`)를 `IDEMPOTENT_REPLAY` 경고와 함께 돌려줍니다. 아무것도 보내지 않고 훅도 실행하지 않습니다                                                          |
| 아직 진행 중                                                                                                             | `IDEMPOTENCY_CONFLICT`, `details.reason: "IN_PROGRESS"`로 실패합니다                                                                                                         |
| 거절됨 (`INVALID_REQUEST`, `AUTHENTICATION_FAILED`, `INSUFFICIENT_BALANCE`, `TEMPLATE_NOT_FOUND`, `RATE_LIMIT_EXCEEDED`) | 다시 보냅니다. 거절되면 키가 풀립니다                                                                                                                                        |
| 안 보내졌다는 증거 없이 실패 (`PROVIDER_ERROR`, 네트워크 오류, 타임아웃)                                                 | `IDEMPOTENCY_CONFLICT`, `details.reason: "OUTCOME_UNKNOWN"`과 첫 `messageId`로 실패하므로 발송 상태를 확인할 수 있습니다. `onUnknownOutcome: "release"`면 대신 다시 보냅니다 |
| 다른 요청 (다른 내용, 수신자, 템플릿 등)                                                                                 | `IDEMPOTENCY_CONFLICT`, `details.reason: "KEY_REUSED"`로 실패합니다                                                                                                          |

저장소가 없으면 키는 무시됩니다. 키는 `send()`와 `send([...])`에 적용되며, 잡
큐 프로세서의 발송에는 적용되지 않습니다.

`InMemoryIdempotencyStore`는 프로세스 로컬입니다. 프로세스가 재시작하면 키가
사라지고 다른 프로세스나 인스턴스와 공유되지 않으므로, 다른 인스턴스로 가거나
재시작 뒤에 온 재시도는 다시 발송됩니다. 테스트나 오래 도는 단일 프로세스에
맞습니다. 여러 인스턴스가 보내거나 재시작 뒤에도 키가 남아야 한다면 공유
저장소로 `IdempotencyStore`를 구현하세요(영구 저장소는 아직 제공하지 않습니다).
`claim`은 원자적이어야 하고(충돌 시 아무것도 하지 않고 만료된 행만 바꾸는 insert,
또는 Durable Object 같은 단일 작성자 객체), 레코드는 epoch 밀리초 시각을 쓰는 순수
JSON입니다. 구현한 저장소는
[`idempotency-store-contract.ts`](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/test-utils/idempotency-store-contract.ts)의
계약 테스트(`describeIdempotencyStoreContract`)로 확인하세요. 점유하지 못하는 저장소는
아무것도 보내기 전에 `UNKNOWN_ERROR`(`details.reason:
"IDEMPOTENCY_STORE_UNAVAILABLE"`)로 실패하고, 결과를 기록하지 못하는 저장소는 로그만
남기고 발송 결과를 그대로 둡니다.

## ALIMTALK 대체 문자

`failover.fallbackContent`와 `failover.fallbackTitle`에도 SMS 텍스트처럼 `#{변수}`를 쓸 수 있고, 메시지의 `variables`로 채워집니다. `fallbackChannel`을 생략하면 `KMsg`가 채워진 텍스트 길이로 정합니다: `defaults.sms.autoLmsBytes`보다 길면 `lms`, 아니면 `sms`. tracking 기반 API 대체 발송도 이 채널을 따르고, 채널이 없는 레코드(`KMsg`를 거치지 않은 발송)는 90바이트를 넘으면 LMS로 보냅니다. 멈춘 폴링(signal abort 또는 `close()`)은 새 대체 발송을 시작하지 않습니다. 레코드는 폴링이 가져간 그대로 남고, 이미 실패를 저장했다면 그 상태로 되돌려 놓으므로 다음 폴링이 보냅니다. `apiFailover.sender`의 두 번째 인자에 있는 `signal`을 발송에 넘기면 `close()`가 진행 중인 발송을 기다리지 않고, 그렇게 취소된 발송은 실패한 시도로 기록됩니다.

```ts
await kmsg.send({
  type: "ALIMTALK",
  to: "01012345678",
  templateId: "ORDER_SHIPPED",
  variables: { name: "김철수", orderId: "A-1024" },
  failover: {
    enabled: true,
    fallbackTitle: "배송 시작",
    // 알림톡이 실패하면 "김철수님, 주문번호 A-1024 상품이 발송되었습니다."로 보냅니다.
    fallbackContent: "#{name}님, 주문번호 #{orderId} 상품이 발송되었습니다.",
  },
});
```

## Delivery Tracking

상태가 바뀔 때마다 처리하려면(예: webhook 알림) `onStatusChange`를 넘깁니다. 폴링이 끝난 뒤 저장된 레코드로 호출되고, 콜백이 예외를 던져도 폴링은 계속되며 에러는 `onStatusChangeError`(없으면 `console.error`)로 전달됩니다. 전달은 최선 노력(best effort) 방식입니다. 콜백이 예외를 던진 변경은 다시 시도하지 않고, 프로세스가 멈추기 직전에 저장된 변경은 보고되지 않을 수 있으니, 하나도 놓치면 안 된다면 저장된 레코드와 대조하세요. 같은 저장소를 여러 서비스가 폴링하면 같은 변경이 두 번 이상 보고될 수도 있으니 메시지 id와 상태로 멱등하게 처리하세요. `await tracking.runOnce()`는 그 폴링의 변경이 모두 전달된 뒤에 끝나므로, 이를 기다리는 cron이나 요청 핸들러가 알림보다 먼저 끝나지 않습니다. 콜백 안에서 `runOnce()`를 다시 호출할 수도 있는데, 이때는 변경이 콜백 다음 순서로 전달되므로 대기열에 들어간 시점에 끝납니다. `@k-msg/provider`의 `MockProvider`는 보낸 메시지를 `DELIVERED`로 보고하므로(`setDeliveryStatus`로 변경) 실제 자격 증명 없이도 tracking을 돌려볼 수 있습니다.

```ts
import {
  createDeliveryTrackingHooks,
  DeliveryTrackingService,
  InMemoryDeliveryTrackingStore,
} from "@k-msg/messaging/tracking";
import { KMsg } from "@k-msg/messaging";

const tracking = new DeliveryTrackingService({
  providers,
  store: new InMemoryDeliveryTrackingStore(),
});

const kmsg = new KMsg({
  providers,
  hooks: createDeliveryTrackingHooks(tracking),
});

// 주기적으로 폴링하거나
tracking.start();
// cron 등에서 한 번씩 실행
await tracking.runOnce();
```

`runOnce()`는 저장할 수 있는 갱신을 모두 저장합니다. 스토어가 한 레코드의 갱신을 거부하면(예: 컬럼에 들어가지 않는 값) 나머지는 그대로 저장되고, 거부된 레코드는 다음 백오프 지연 뒤에 다시 확인되며, 그 뒤 `runOnce()`가 실패 목록을 담은 `AggregateError`로 reject됩니다.

### 시간 제한이 있는 폴링

`runOnce()`는 `send()`와 같은 두 번째 인자를 받아 상태 조회마다 전달합니다. 그 `signal`은 폴링 자체의 한도이기도 합니다: signal이 abort되면 새 조회를 시작하지 않고, 진행 중인 조회는 취소하며, 그때까지 받은 상태를 저장하고 반환합니다. 끝내지 못한 레코드는 다음 폴링 대상으로 남습니다.

```ts
// 예: 30초 안에 끝나야 하는 크론 트리거에서
await tracking.runOnce({ signal: AbortSignal.timeout(25_000) });
```

### 한 스토어를 여러 곳에서 폴링할 때

인스턴스가 여럿이거나 크론 실행이 겹쳐 여러 서비스가 한 스토어를 쓰면, 폴링은 가져간 레코드를 임대(lease)합니다. 다음 확인 시각을 저장할 때까지 다른 폴링은 그 레코드를 건너뛰므로, 같은 메시지를 동시에 두 번 조회하거나 대체 발송하지 않습니다. 폴링은 레코드를 아직 임대하고 있을 때만 결과를 저장하므로, 임대 시간을 넘긴 폴링이 더 새로운 결과를 덮어쓰지 않습니다. 일찍 멈춘 폴링은 끝내지 못한 레코드의 임대를 돌려줍니다. SQL 스토어와 `InMemoryDeliveryTrackingStore`는 임대를 지원하고, KV·R2·Durable Object 스토어는 지원하지 않습니다. 직접 만든 스토어는 `leaseDue`, `patchLeased`와 필요하면 `releaseLeases`를 구현하면 됩니다. MySQL에서는 임대에 트랜잭션이 필요합니다: `BunSqlDeliveryTrackingStore`는 트랜잭션을 쓰고, `HyperdriveDeliveryTrackingStore`에 넘긴 client에 `transaction` 함수가 없으면 임대하지 않고 폴링하며 `patchLeased()`는 reject됩니다. 프로세스가 죽는 등으로 돌려주지 못한 임대는 `polling.leaseMs`(5분) 뒤에 풀리고, `leaseMs: 0`이면 임대하지 않습니다. 스토어가 레코드를 돌려주기도 전에 끝난 임대는 아무것도 잡고 있지 않으므로, 그 폴링은 레코드를 남겨 두고 `runOnce()`는 reject됩니다. 이런 일이 되풀이되면 `leaseMs`를 늘리세요.

### 종료

`close()`는 타이머를 멈추고, 진행 중인 폴링(아직 스토어를 준비하는 폴링 포함)을 signal이 abort된 것처럼 멈춘 뒤 그 폴링이 받은 상태를 저장하기를 기다렸다가 스토어를 닫습니다. `onStatusChange`로 전달 중인 상태 변경은 기다리지 않고, 진행 중인 대체 발송은 sender가 받은 signal을 발송에 넘기지 않는 한 기다립니다. `start()`로 돌린 폴링이 실패하면 `@k-msg/core` logger로 한 번 기록하고 다음 주기에 다시 폴링합니다. 폴링이 아직 진행 중일 때 온 주기는 건너뜁니다.

```ts
process.once("SIGTERM", () => {
  void tracking.close();
});
```

### 기록 오류

`createDeliveryTrackingHooks`의 hook은 provider가 접수한 메시지를 기록합니다. 기록에 실패해도 발송은 성공이지만 그 메시지는 폴링되지 않습니다. 이 오류는 `onRecordError`로 가고, 없으면 `KMsg`의 `onHookError`(그것도 없으면 `console.error`)로 갑니다. `onError`는 실패한 발송만, hook context와 함께 받습니다.

```ts
const kmsg = new KMsg({
  providers,
  hooks: createDeliveryTrackingHooks(tracking, {
    onRecordError: (error, { context }) => {
      console.error(`${context.messageId} 메시지는 추적되지 않습니다`, error);
    },
  }),
});
```

### Bun(SQLite) 예시

```ts
import { DeliveryTrackingService } from "@k-msg/messaging/tracking";
import { SqliteDeliveryTrackingStore } from "@k-msg/messaging/adapters/bun";

const tracking = new DeliveryTrackingService({
  providers,
  store: new SqliteDeliveryTrackingStore({ dbPath: "./kmsg.sqlite" }),
});
```

### Cloudflare(D1/KV/R2/DO) 예시

```ts
import { DeliveryTrackingService } from "@k-msg/messaging/tracking";
import {
  createD1DeliveryTrackingStore,
  createKvDeliveryTrackingStore,
} from "@k-msg/messaging/adapters/cloudflare";

const d1Store = createD1DeliveryTrackingStore(env.DB);
const kvStore = createKvDeliveryTrackingStore(env.KMSG_KV);

const tracking = new DeliveryTrackingService({
  providers,
  store: d1Store, // 필요 시 kvStore / R2 / DO 스토어로 교체
});
```

### SQL 스키마 (D1/Postgres/MySQL)

`createD1DeliveryTrackingStore()`와 `HyperdriveDeliveryTrackingStore`는 동일한 논리 스키마를 사용합니다.
`DeliveryTrackingService.init()` 호출 시 테이블/인덱스가 자동 생성됩니다.

스토어 인스턴스는 첫 쿼리 전에 이 `CREATE ... IF NOT EXISTS` 문을 매번 실행하므로, Worker에서는 요청마다 실행됩니다. 마이그레이션으로 스키마를 만든다면(예: `buildDeliveryTrackingSchemaSql()` 출력) `initializeSchema: false`로 건너뛰세요. SQLite, Bun.SQL 스토어도 같은 옵션을 받습니다([마이그레이션으로 스키마 만들기](#마이그레이션으로-스키마-만들기) 참고).

SQL 큐(`createD1JobQueue()`, `createDrizzleJobQueue()`, `HyperdriveJobQueue`)도 같은 방식으로 `kmsg_jobs` 테이블과 인덱스를 만들며, 같은 옵션을 받습니다. 마이그레이션에서는 `buildJobQueueSchemaSql()` 출력으로 이 스키마를 만들 수 있습니다. `HyperdriveJobQueue`의 두 번째 인자로는 테이블 이름이나 `{ tableName, initializeSchema }`를 넘깁니다.

```ts
const store = createD1DeliveryTrackingStore(env.DB, {
  initializeSchema: false,
});
const queue = createD1JobQueue(env.DB, { initializeSchema: false });
```

Tracking 테이블/인덱스 기본값은 어댑터 스키마 스펙에서 생성됩니다:

<!-- tracking-schema-summary:start -->
- Tracking 테이블 기본값: `kmsg_delivery_tracking` (`tableName`으로 override 가능)
- 기본 키: `message_id`
- 주요 컬럼: `provider_id`, `provider_message_id`, `type`, `to`, `from`, `status`
- 시간 컬럼: `requested_at`, `status_updated_at`, `next_check_at`, `sent_at`, `delivered_at`, `failed_at`, `last_checked_at`, `scheduled_at`
- 부가 컬럼: `attempt_count`, `provider_status_code`, `provider_status_message`, `last_error`, `metadata`
- `raw` 컬럼은 기본 비활성(`storeRaw: false`)이며, 필요 시 `storeRaw: true`로 활성화됩니다.
- 인덱스: `idx_kmsg_delivery_due(status, next_check_at)`
- 인덱스: `idx_kmsg_delivery_provider_msg(provider_id, provider_message_id)`
- 인덱스: `idx_kmsg_delivery_requested_at(requested_at)`
<!-- tracking-schema-summary:end -->

DB별 차이:

- D1(SQLite): JSON 계열 컬럼을 `TEXT`로 저장
- Postgres: JSON 계열 컬럼을 `JSONB` 문서로 저장하므로 SQL에서 읽을 수 있습니다(`last_error->>'code'`). `typeStrategy: { json: "text" }`이면 `TEXT`로 저장. `JSONB`는 NUL 문자와 짝 없는 서로게이트를 담을 수 없어 U+FFFD로 저장합니다
- MySQL: JSON 계열 컬럼을 `JSON`으로 저장(`typeStrategy: { json: "text" }`이면 `TEXT`). MySQL은 `TEXT` 컬럼에 인덱스를 만들 수 없으므로, 기본 키와 인덱스 컬럼은 `typeStrategy`와 관계없이 `VARCHAR`입니다:
  - `message_id`, `provider_id`, `provider_message_id`, 필드 암호화 시 `to_hash`와 `from_hash`: `VARCHAR(255)` (`messageId: "uuid"`이면 `message_id`는 `VARCHAR(36)`)
  - `status`, 필드 암호화 시 `retention_class`: `VARCHAR(64)`
- `provider_status_message`와 `metadata_enc`(암호화된 메타데이터)는 모든 DB에서 `TEXT`입니다. 나머지 짧은 텍스트 컬럼은 `typeStrategy.shortText`를 따릅니다(Postgres/MySQL 기본값 `VARCHAR(64)`). 단, MySQL의 인덱스 컬럼은 예외입니다

Queue 테이블 (`HyperdriveJobQueue` / `createD1JobQueue` 사용 시): `kmsg_jobs`

- 기본 키: `id`
- 주요 컬럼: `type`, `data`, `status`, `priority`, `attempts`, `max_attempts`, `delay`
- 시간 컬럼: `created_at`, `process_at`, `completed_at`, `failed_at`
- 부가 컬럼: `error`, `metadata`
- lease(`leaseMs`)로 처리 중인 작업의 `process_at`에는 lease가 끝나는 시각이 들어갑니다(아래 SQL 작업 큐 참고).

Queue 인덱스:

- `idx_kmsg_jobs_dequeue(status, priority, process_at, created_at)`
- `idx_kmsg_jobs_id(id)`

SQLite와 D1은 데이터베이스 안에서, Postgres는 스키마 안에서 인덱스 이름이 겹치면 안 됩니다. 같은 곳에 두 번째 큐 테이블을 두려면 별도의 이름이 필요하며, 그렇지 않으면 `CREATE INDEX IF NOT EXISTS`가 첫 번째 테이블의 인덱스를 보고 건너뜁니다. 큐(와 `buildJobQueueSchemaSql()`)에는 `indexNames`를, `buildCloudflareSqlSchemaSql()`, `initializeCloudflareSqlSchema()`, `renderDrizzleSchemaSource()`에는 `queueIndexNames`를 넘기세요.

```ts
const otpQueue = createD1JobQueue(env.DB, {
  tableName: "otp_jobs",
  indexNames: { dequeue: "idx_otp_jobs_dequeue", id: "idx_otp_jobs_id" },
});
```

`delay`는 밀리초를 담으므로 Postgres와 MySQL에서는 `BIGINT`입니다(SQLite는 64비트인 `INTEGER`). 이전 버전은 이 컬럼을 32비트 `INTEGER`로 만들었기 때문에, 2^31ms(약 24.9일) 이상 지연된 작업은 insert가 범위 초과(out of range)로 실패해 큐에 넣을 수 없었습니다. `CREATE TABLE IF NOT EXISTS`는 이미 있는 테이블을 바꾸지 않으므로 컬럼을 직접 넓히세요:

```sql
-- Postgres
ALTER TABLE kmsg_jobs ALTER COLUMN delay TYPE BIGINT;

-- MySQL: MODIFY는 컬럼 정의를 새로 쓰므로 NOT NULL과 기본값을 유지하세요
ALTER TABLE kmsg_jobs MODIFY delay BIGINT NOT NULL DEFAULT 0;
```

strict 모드가 아닌 MySQL은 이런 지연을 대신 2147483647로 저장했습니다. `process_at`은 `BIGINT`이므로 작업은 제시간에 실행되고, 작업이 보고하는 `delay` 값만 틀립니다.

### Cloudflare 스키마 유틸 API

```ts
import {
  buildCloudflareSqlSchemaSql,
  buildDeliveryTrackingSchemaSql,
  buildJobQueueSchemaSql,
  initializeCloudflareSqlSchema,
  renderDrizzleSchemaSource,
} from "@k-msg/messaging/adapters/cloudflare";

// SQL DDL 문자열 생성
const ddl = buildCloudflareSqlSchemaSql({
  dialect: "postgres",
  target: "both",
});

// 런타임 스키마 초기화 (duplicate/exists 계열만 무시)
await initializeCloudflareSqlSchema(client, { target: "both" });

// Drizzle 스키마 TypeScript 소스 생성
const drizzleSource = renderDrizzleSchemaSource({
  dialect: "postgres",
  target: "both",
});
```

같은 옵션이면 Drizzle 스키마는 SQL DDL과 같은 컬럼 타입, 키, 인덱스를 선언합니다.

### 마이그레이션으로 스키마 만들기

SQL tracking 스토어가 처음 사용할 때 실행하는 `CREATE ... IF NOT EXISTS` 문은 테이블이 이미 있어도 `CREATE` 권한이 필요하므로, 최소 권한 역할에서는 `permission denied for schema public`이나 `must be owner of table`로 실패합니다. 운영 환경에서는 마이그레이션으로 테이블을 만들고 이 문장들을 끄세요:

```ts
import {
  buildDeliveryTrackingSchemaSql,
  HyperdriveDeliveryTrackingStore,
} from "@k-msg/messaging/adapters/cloudflare";

// 출력을 마이그레이션으로 커밋하세요. 스토어와 같은 옵션으로 만들어야
// 둘이 어긋나지 않습니다.
const migration = buildDeliveryTrackingSchemaSql({ dialect: "postgres" });

const store = new HyperdriveDeliveryTrackingStore(client, {
  initializeSchema: false,
});
```

`createD1DeliveryTrackingStore`, `createDrizzleDeliveryTrackingStore`, `SqliteDeliveryTrackingStore`, `BunSqlDeliveryTrackingStore`도 같은 옵션을 받습니다. 이 옵션을 쓰면 스키마의 기준은 마이그레이션입니다.

#### 이전 버전이 만든 테이블 업그레이드

- Postgres와 MySQL에서 `provider_status_message`가 `VARCHAR(64)`였기 때문에, 더 긴 provider 메시지는 상태 갱신을 실패시켰습니다. 컬럼을 넓히세요:

  ```sql
  -- Postgres
  ALTER TABLE kmsg_delivery_tracking ALTER COLUMN provider_status_message TYPE TEXT;
  -- MySQL
  ALTER TABLE kmsg_delivery_tracking MODIFY provider_status_message TEXT;
  ```

- Postgres에서 postgres.js나 Bun.SQL로 쓴 행은 각 `JSONB` 값을 JSON 텍스트가 담긴 JSON 문자열로 저장했고, SQL JSON 연산자로는 읽을 수 없습니다.
  - `last_error`, `metadata`, `metadata_hashes`, 큐의 `metadata`는 항상 객체이므로, 스토어와 큐가 이전 문자열을 담긴 객체로 읽습니다. 이전 행을 SQL로 조회하려면 변환하세요:

    ```sql
    UPDATE kmsg_delivery_tracking
    SET last_error = (last_error #>> '{}')::jsonb
    WHERE jsonb_typeof(last_error) = 'string';

    UPDATE kmsg_delivery_tracking
    SET metadata = (metadata #>> '{}')::jsonb
    WHERE jsonb_typeof(metadata) = 'string';
    ```

    필드 암호화를 쓰면 `metadata_hashes`도 같은 방식으로 변환하세요.
  - `raw`와 큐의 `data`에는 문자열을 포함해 어떤 JSON 값이든 들어갈 수 있어 저장된 그대로 읽으므로, 이전 행의 값은 JSON 텍스트로 돌아옵니다. 이전 버전을 실행하는 프로세스를 멈춘 뒤(변환된 행을 읽지 못합니다) 이 버전을 시작하기 전에, 같은 `UPDATE`로 `raw`와 `kmsg_jobs`의 `data`, `metadata`를 한 번 변환하세요. postgres.js나 Bun.SQL이 쓴 행에만 실행하세요. 그런 행은 모두 JSON 문자열입니다. 큐는 대신 이전 버전이 작업을 모두 끝낸 뒤 올려도 됩니다.

- MySQL에서는 기본 `typeStrategy`로 SQL 스키마를 만들 수 없었으므로(오류 1170), 기존 테이블은 `typeStrategy: { messageId: "varchar", id: "varchar" }`로 만들었거나 Drizzle 스키마로 만들었습니다. 둘 다 그대로 동작합니다:
  - 그 `typeStrategy`의 SQL 스키마는 `metadata_enc`(아래)를 빼면 바뀌지 않았습니다. 계속 넘겨도 되고 빼도 됩니다. 빼면 필드 암호화를 쓰는 새 테이블에서 인덱스가 없는 컬럼이 `VARCHAR(255)` 대신 `TEXT`가 되고, 기존 테이블은 어느 쪽이든 동작합니다.
  - 이전 버전의 Drizzle 스키마는 모든 id 컬럼을 `varchar(255)`로, JSON 컬럼을 `text`로 선언했습니다. 이제 `typeStrategy`를 따르므로 drizzle-kit이 마이그레이션을 만듭니다: JSON 컬럼은 `json`이 되고, 필드 암호화 시 인덱스가 없는 컬럼(`to_enc`, `to_masked`, `from_enc`, `from_masked`, `metadata_enc`, `crypto_kid`)은 `text`가 됩니다. 저장된 값은 그대로 변환됩니다. 나머지 테이블을 그대로 두려면 `renderDrizzleSchemaSource()`와 스토어에 `typeStrategy: { id: "varchar", json: "text" }`를 넘기세요.
- `metadata_enc`는 `typeStrategy.id`를 따랐기 때문에, Postgres와 MySQL에서 `id: "varchar"`이면 `VARCHAR(255)`였고 위 두 종류의 MySQL 테이블에서도 그렇습니다. 메타데이터 암호화(`fields.metadata: "encrypt"`)를 쓰면 255자보다 긴 암호화 메타데이터가 거부됩니다(MySQL 오류 1406, Postgres `value too long`). 메타데이터 JSON이 110자 정도면 넘습니다. 이제 이 컬럼은 `typeStrategy`와 관계없이 `TEXT`입니다. 기존 테이블은 넓히세요:

  ```sql
  -- Postgres
  ALTER TABLE kmsg_delivery_tracking ALTER COLUMN metadata_enc TYPE TEXT;
  -- MySQL
  ALTER TABLE kmsg_delivery_tracking MODIFY metadata_enc TEXT;
  ```

### Drizzle 어댑터 팩토리

```ts
import {
  createDrizzleDeliveryTrackingStore,
  createDrizzleJobQueue,
} from "@k-msg/messaging/adapters/cloudflare";

const trackingStore = createDrizzleDeliveryTrackingStore({
  dialect: "postgres",
  db, // execute()/transaction()를 제공하는 drizzle db
});

const queue = createDrizzleJobQueue({
  dialect: "postgres",
  db,
});
```

### KV/R2/Durable Object 작업 큐

`createDurableObjectJobQueue`, `createKvJobQueue`, `createR2JobQueue`는 각 작업(job)을 `keyPrefix`(기본값 `kmsg/jobs`) 아래에 JSON으로 저장합니다. `MessageJobProcessor`로 메시지 작업을 처리할 수 있는 것은 Durable Object 큐뿐이며, checkpoint가 객체 안에서 직렬화되기 때문입니다. KV 큐와 R2 큐는 `supportsCheckpoints: false`를 보고합니다.

- `leaseMs`를 지정하면 `dequeue()`는 반환하는 작업을 그 시간 동안 점유(lease)합니다. 지정하지 않으면 처리 도중 워커가 멈춘 작업(예: 배포)은 영원히 `processing`으로 남습니다. 점유한 작업이 제시간에 완료도 실패도 되지 않으면, 다음 `dequeue()`가 잃어버린 시도를 실패로 계산하고(`error: "LEASE_EXPIRED"`, `JOB_LEASE_EXPIRED`로 export) 작업을 다시 처리 대상으로 만들거나, 남은 시도가 없으면 실패시킨 뒤 `onLeaseExpired(job)`를 호출합니다. 이 콜백은 반환할 작업을 점유하기 전에 호출되므로, 콜백이 오래 걸려도 그 작업의 lease가 줄어들지 않습니다.
  - lease 없이 이미 `processing`인 작업(예: 이전 버전이 가져간 작업)은 `dequeue()`가 처음 볼 때 lease를 받습니다.
  - lease는 `checkpoint()`만 연장하며, 메시지 작업은 수신자마다 발송 전에 이를 호출합니다. `leaseMs`는 checkpoint 사이에 걸릴 수 있는 가장 긴 시간(메시지 작업은 한 번의 발송)보다 길게 잡으세요. 호출자가 `complete()`나 `fail()`에 `{ attempt }`를 넘기지 않으면(`MessageJobProcessor`는 넘깁니다), lease가 끝난 뒤에도 원래 워커가 작업을 완료하거나 실패시킬 수 있고, 그 사이 다른 워커가 같은 작업을 가져갈 수 있습니다.
  - `dequeue({ running })`은 호출한 쪽이 아직 실행 중인 작업을 건드리지 않습니다. 다시 내주지도 않고, lease를 잃어버린 시도로 계산하지도 않습니다. `JobProcessor`는 실행 중인 작업을 이 옵션으로 넘기므로, lease보다 오래 걸리는 핸들러를 같은 프로세서가 두 번 실행하지 않습니다.
- `nextDueAt()`은 `dequeue()`가 다음에 할 일이 생기는 시각(대기 작업의 예정 시각이나 lease 종료 시각)을 반환하므로, 폴링 대신 그 시각에 알람을 걸 수 있습니다. 과거 시각이면 lease가 끝난 작업을 실패 처리하는 일이라도 `dequeue()`에 할 일이 있다는 뜻이니, `size()`를 확인하지 말고 `dequeue()`를 호출하세요.
- `complete(jobId, result)`는 `result`(예: provider 메시지 ID)를 작업에 남깁니다. JSON으로 담을 수 없거나 storage에 비해 너무 큰 결과는 로그를 남기고 버리며, 완료 처리 자체는 실패하지 않습니다. `fail()`은 완료된 작업을 다시 열지 않습니다.
- `cleanupTerminal({ olderThan })`은 `olderThan` 이전에 끝난 작업만 지우므로, 끝난 작업을 한동안 조회할 수 있습니다.
- Durable Object에서는 작업마다 `get()`을 하지 않고 storage 목록 조회가 돌려준 값을 한 페이지씩 읽습니다. 그래도 `dequeue()`는 저장된 작업을 모두 읽으므로 끝난 작업은 주기적으로 정리하세요.

예를 들어 알람에서 발송하는 Durable Object:

```ts
import { DurableObject } from "cloudflare:workers";
import { createDurableObjectJobQueue } from "@k-msg/messaging/adapters/cloudflare";

export class SendQueue extends DurableObject<Env> {
  private readonly queue = createDurableObjectJobQueue<SendInput>(
    this.ctx.storage,
    // 발송은 10초 후 타임아웃되므로 1분이면 충분합니다.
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

    // 끝난 작업은 하루 동안 조회할 수 있게 둡니다.
    await this.queue.cleanupTerminal({
      olderThan: new Date(Date.now() - 24 * 60 * 60_000),
    });
    const next = await this.queue.nextDueAt();
    if (next) await this.ctx.storage.setAlarm(next);
  }
}
```

### SQL 작업 큐

`HyperdriveJobQueue`(`createD1JobQueue()`와 `createDrizzleJobQueue()`가 반환)와 `SQLiteJobQueue`(`@k-msg/messaging/adapters/bun`)도 위 큐와 같은 `leaseMs`, `onLeaseExpired` 옵션을 받고 `nextDueAt()`, `cleanupTerminal({ olderThan })`을 제공합니다. `leaseMs`를 지정하지 않으면 lease는 꺼져 있습니다.

- lease에는 새 컬럼이 필요 없습니다. lease로 처리 중인 작업의 `process_at`(과 `processAt`)에는 lease가 끝나는 시각이 들어가며, `leaseExpiresAt`도 같은 값입니다.
- `dequeue()`는 끝난 lease를 정리하고 다음 작업을 가져오며, 다른 `dequeue()`가 같은 작업을 가져가거나 같은 lease를 정리하지 않게 합니다. 위 큐와 마찬가지로 `running`에 있는 작업은 그대로 두고, 반환할 작업을 점유하기 전에 `onLeaseExpired`를 호출합니다.
  - Postgres: 다른 워커가 잠근 행은 건너뛰는(`FOR UPDATE SKIP LOCKED`) 한 문장으로 처리합니다. `onLeaseExpired`가 있으면 lease를 정리하는 문장과, 콜백이 끝난 뒤 작업을 가져오는 문장으로 나눕니다.
  - SQLite와 D1: 두 문장으로 처리하며, 각 문장은 SQLite의 쓰기 잠금 아래에서 원자적으로 실행됩니다.
  - MySQL: 바꾸는 행을 잠그는 트랜잭션으로 처리하며, 격리 수준과 관계없이 동작합니다. client에 `transaction()`을 제공하세요. 없으면 두 워커가 동시에 정리한 lease가 양쪽에 보고될 수 있고, lease 없이는 한 작업이 두 워커에게 갈 수 있습니다.
- `leaseMs`를 설정할 때 이미 `processing`인 작업(이전 버전이나 `leaseMs` 없는 큐가 가져간 작업)은 lease가 끝난 작업과 구별되지 않아, 다음 `dequeue()`가 곧바로 다시 처리 대상으로 만듭니다. lease 없이 동작하는 워커가 작업을 처리하고 있지 않을 때 lease를 켜고, 한 테이블을 쓰는 큐는 모두 같은 설정을 쓰세요.
- `fail()`은 완료된 작업을 다시 열지 않고 시도 횟수를 SQL에서 올리므로, 그 사이 lease 만료로 계산된 시도도 그대로 남습니다.
- `complete(jobId, result)`는 `result`를 남기지 않습니다. 테이블에 담을 컬럼이 없습니다.

예를 들어 Cron Trigger에서 발송하는 Worker:

```ts
import { createD1JobQueue } from "@k-msg/messaging/adapters/cloudflare";

export default {
  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    const queue = createD1JobQueue<SendInput>(env.DB, {
      initializeSchema: false,
      // 발송은 10초 후 타임아웃되므로 1분이면 충분합니다.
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

    // 끝난 작업은 하루 동안 조회할 수 있게 둡니다.
    await queue.cleanupTerminal({
      olderThan: new Date(Date.now() - 24 * 60 * 60_000),
    });
  },
};
```

이제 이 패키지의 모든 큐가 `nextDueAt()`과 `cleanupTerminal(options)`을 제공하며, 직접 만드는 큐를 위해 `JobQueue` 인터페이스는 둘을 선택 메서드로 선언합니다. `Job`에는 `leaseExpiresAt`이 있고, `@k-msg/messaging/queue`는 `JOB_LEASE_EXPIRED`와 `JobLeaseOptions`, `JobQueueCleanupOptions` 타입을 export합니다.

### Tracking 스키마 커스터마이즈

`storeRaw` 기본값은 `false`입니다. provider 원본 payload 저장이 꼭 필요할 때만 `true`로 켜세요.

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

// `client`는 Postgres용 CloudflareSqlClient입니다 (예: Hyperdrive 연결).
const store = new HyperdriveDeliveryTrackingStore(client, trackingOptions);
const ddl = buildDeliveryTrackingSchemaSql({
  dialect: "postgres",
  ...trackingOptions,
});
const spec = getDeliveryTrackingSchemaSpec(trackingOptions);
```

`typeStrategy.timestamp`는 시간 컬럼(`requested_at`, `next_check_at` 등 `*_at` 컬럼)의 타입을 정합니다:

| `timestamp`       | Postgres      | MySQL    | SQLite / D1 |
| ----------------- | ------------- | -------- | ----------- |
| `bigint` (기본값) | `BIGINT`      | `BIGINT` | `INTEGER`   |
| `integer`         | `BIGINT`      | `BIGINT` | `INTEGER`   |
| `date`            | `TIMESTAMPTZ` | `BIGINT` | `INTEGER`   |

스토어는 숫자 시간 컬럼에 epoch 밀리초를, `TIMESTAMPTZ` 컬럼에 `Date`를 씁니다. epoch 밀리초(현재 약 1.8 × 10¹²)에는 64비트가 필요합니다. SQLite의 `INTEGER`는 64비트이지만 Postgres와 MySQL의 `INTEGER`는 32비트이므로, `integer`는 `bigint`의 별칭입니다.

이전 버전은 Postgres와 MySQL에서 `integer`에 32비트 `INTEGER` 컬럼을 만들었고, 이 컬럼은 모든 insert를 범위 초과(out of range)로 거부합니다. `CREATE TABLE IF NOT EXISTS`는 이미 있는 테이블을 바꾸지 않으므로, 시간 컬럼을 직접 넓히세요. `tableName`과 `columnMap`을 바꿨다면 그 이름을 쓰세요:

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

-- MySQL: MODIFY는 컬럼 정의를 새로 쓰므로 원래 NOT NULL이던 컬럼은 NOT NULL을 유지하세요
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

strict 모드가 아닌 MySQL은 이 insert를 거부하지 않고 모든 시간을 2147483647로 저장했으며, 이 값은 1970-01-25로 읽힙니다. 컬럼을 넓혀도 이 값은 그대로 남습니다. 폴링은 아직 최종 상태가 아닌 이런 행을 provider에 묻지 않고 `UNKNOWN`(`TRACKING_TIMEOUT`)으로 바꿉니다. `requested_at`이 `maxTrackingDurationMs`보다 오래전으로 읽히기 때문입니다. 원래 시간은 복구할 수 없으므로, 같은 마이그레이션에서 이 행을 지우거나 직접 보관한 발송 기록으로 되살리세요:

```sql
-- strict 모드가 아닌 MySQL: 시간이 2147483647로 잘린 행
DELETE FROM kmsg_delivery_tracking WHERE requested_at = 2147483647;
```

`renderDrizzleSchemaSource()`로 만든 Drizzle 스키마를 쓰고 있다면 다시 생성하세요. 이제 `integer`에서도 시간 컬럼이 `bigint(..., { mode: "number" })`입니다.

### Drizzle 지원 버전

| `@k-msg/messaging` | 지원 `drizzle-orm` |
| ------------------ | ------------------ |
| `0.19.x`           | `^0.44.0           |     | ^0.45.0 |     | >=1.0.0-beta <1.0.0` |

이 라인의 호환성은 CI `drizzle-compat` 매트릭스로 검증합니다:

<!-- drizzle-compat-matrix:start -->
- `drizzle-orm@0.44.7`
- `drizzle-orm@0.45.2`
- `drizzle-orm@beta`
<!-- drizzle-compat-matrix:end -->

