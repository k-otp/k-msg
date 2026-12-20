# k-msg 로드맵 (체크리스트)

> 마지막 검증: 2026-12-07
> 이 문서는 확정 일정표가 아니라, 수시로 수정 가능한 작업 체크리스트입니다.

## 검증 요약 (코드 기준)

### 구현됨

- [x] `KMsg` 통합 진입점 + `send()`
- [x] `send([...])` 배치 전송, 재시도와 동시성 제한은 `BulkMessageSender`
- [x] 기본 라우팅: `providerId`, `routing.byType`, `defaultProviderId`, `first | round_robin`
- [x] 타입 기반 메시지 모델 (SMS/LMS/MMS/ALIMTALK/FRIENDTALK/NSA/VOICE/FAX/RCS)
- [x] ALIMTALK failover 옵션 표준화 + warning 코드
- [x] Tracking 기반 API failover 플로우 (`DeliveryTrackingService`)
- [x] 큐/재시도 기반 (`SQLiteJobQueue`, `MessageRetryHandler`)
- [x] 기본 provider: Solapi / IWINV / Aligo / Mock
- [x] provider 에러 메타데이터(`providerErrorCode`, `providerErrorText`, `httpStatus`, `retryAfterMs`) + 재시도 분류(`ErrorUtils.classifyForRetry`, `ErrorRetryPolicy`)
- [x] 전송 라이프사이클 훅(`onBeforeSend`, `onSuccess`, `onError`, `onQueued`, `onRetryScheduled`, `onFinal`)
- [x] 전송 상태 조회에 provider 자체 fallback 결과 반영(`DeliveryFallbackResult`, `fallbackGraceMs`)
- [x] RCS 전송: SOLAPI RCS 타입, IWINV RCS 템플릿(`RCS_TPL`), `RcsFailoverOptions`
- [x] 작업 큐 lease + attempt fencing (SQLite, SQL/Drizzle, KV, R2, Durable Object 큐)
- [x] tracking/webhook 저장소 field crypto v1 + 마이그레이션 CLI(`k-msg db tracking migrate`)
- [x] webhook 런타임(`WebhookRuntimeService`, Cloudflare D1 어댑터, `verifyWebhookRequest`)
- [x] Bun / Node / Cloudflare 런타임 어댑터(`k-msg/adapters/*`)
- [x] provider 온보딩 스펙 + `k-msg providers doctor`
- [x] 멱등 발송: `idempotencyKey`, `KMsgConfig.idempotency`, `IdempotencyStore` 계약, `InMemoryIdempotencyStore`
- [x] provider 호출 타임아웃: `KMsgConfig.timeoutMs`(기본 30초)와 호출별 `timeoutMs`

### 부분 구현 / 보강 필요

- [ ] 관측성 계약 표준화(trace/span/event 스키마) — 부분: 전송 훅과 webhook 이벤트 타입은 있음, trace/span 스키마는 없음
- [ ] 동적 라우팅 정책(품질/비용/헬스 기반)
- [ ] 공통 템플릿 라이프사이클(`draft/review/publish`) — 부분: `TemplateLifecycleService`가 생성/수정/삭제/목록/provider 검수 요청을 제공, draft/publish 상태는 없음
- [ ] 운영 KPI/리포팅 시나리오 표준화 — 부분: `DeliveryTrackingAnalyticsService`가 tracking 레코드 기반 리포트 제공
- [ ] 공유 idempotency 저장소(D1/SQL/KV)와 잡 큐 경로의 키 적용 — 부분: 프로세스 로컬 `InMemoryIdempotencyStore`만 제공(공유 저장소는 `IdempotencyStore` 계약을 구현), `KMsg.send` 경로만

### 미구현

- [ ] 공통 `KMsg` API의 `schedule()` 계약
- [ ] 정책 DSL 라우팅 모델
- [ ] 템플릿 버전/승인 워크플로우
- [ ] SLO/Error budget 운영 문서

---

## 후보 작업 목록 (수정용)

### P1 (가까운 우선순위)

- [ ] 에러 taxonomy 정리(재시도 가능/불가, 사용자/시스템 원인) — 부분: 재시도 가능/불가 분류는 구현, 사용자/시스템 원인 구분은 없음
- [x] 최소 관측성 필드/이벤트 이름 확정(`HookContext`, `KMsgObserverHook`, webhook `message.*` 이벤트)
- [x] idempotency 저장소 인터페이스 + TTL/충돌 규칙 초안(`IdempotencyStore`, `ttlMs`, `KEY_REUSED`)
- [ ] 문서에서 "현재 지원"과 "계획" 범위 명확 분리

### P2 (P1 안정화 이후)

- [ ] 기존 라우팅 위에 정책 기반 라우팅 레이어 추가
- [ ] 채널/프로바이더 공통 fallback 정책 모델 정리 — 부분: AlimTalk과 RCS가 같은 failover 옵션 형태를 공유
- [ ] 운영용 배치 결과 집계 포맷 표준화

### P3 (확장 항목)

- [ ] `schedule` API + 타임존/재시도 정책
- [ ] 템플릿 워크플로우 추상화
- [x] provider 온보딩 SDK/가이드 + `k-msg doctor` 구상(`getProviderOnboardingSpec`, provider README 온보딩 매트릭스, `k-msg providers doctor`)

---

## 의사결정 규칙

- [ ] 기존 `send()` 사용 코드는 하위호환 유지
- [ ] 기능 추가 시 문서/테스트/샘플 동시 반영
- [ ] 릴리스 전 체크리스트를 코드 기준으로 재검증
