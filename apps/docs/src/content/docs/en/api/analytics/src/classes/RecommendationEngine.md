---
editUrl: false
next: false
prev: false
title: "RecommendationEngine"
---

Defined in: [packages/analytics/src/insights/recommendation.engine.ts:88](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/insights/recommendation.engine.ts#L88)

## Constructors

### Constructor

> **new RecommendationEngine**(`config?`): `RecommendationEngine`

Defined in: [packages/analytics/src/insights/recommendation.engine.ts:126](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/insights/recommendation.engine.ts#L126)

#### Parameters

##### config?

`Partial`\<[`RecommendationConfig`](/en/api/analytics/src/interfaces/recommendationconfig/)\> = `{}`

#### Returns

`RecommendationEngine`

## Methods

### dismissRecommendation()

> **dismissRecommendation**(`recommendationId`, `reason?`): `boolean`

Defined in: [packages/analytics/src/insights/recommendation.engine.ts:197](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/insights/recommendation.engine.ts#L197)

추천 무시

#### Parameters

##### recommendationId

`string`

##### reason?

`string`

#### Returns

`boolean`

***

### generateRecommendations()

> **generateRecommendations**(`metrics`): `Promise`\<[`Recommendation`](/en/api/analytics/src/interfaces/recommendation/)[]\>

Defined in: [packages/analytics/src/insights/recommendation.engine.ts:134](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/insights/recommendation.engine.ts#L134)

메트릭 기반 추천 생성

#### Parameters

##### metrics

[`AggregatedMetric`](/en/api/analytics/src/interfaces/aggregatedmetric/)[]

#### Returns

`Promise`\<[`Recommendation`](/en/api/analytics/src/interfaces/recommendation/)[]\>

***

### getRecommendationsByCategory()

> **getRecommendationsByCategory**(`category`): [`Recommendation`](/en/api/analytics/src/interfaces/recommendation/)[]

Defined in: [packages/analytics/src/insights/recommendation.engine.ts:176](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/insights/recommendation.engine.ts#L176)

특정 카테고리 추천 조회

#### Parameters

##### category

`string`

#### Returns

[`Recommendation`](/en/api/analytics/src/interfaces/recommendation/)[]

***

### getRecommendationStats()

> **getRecommendationStats**(): `object`

Defined in: [packages/analytics/src/insights/recommendation.engine.ts:209](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/insights/recommendation.engine.ts#L209)

추천 통계

#### Returns

`object`

##### byCategory

> **byCategory**: `Record`\<`string`, `number`\>

##### byImpact

> **byImpact**: `Record`\<`string`, `number`\>

##### byPriority

> **byPriority**: `Record`\<`string`, `number`\>

##### total

> **total**: `number`

***

### markRecommendationAsImplemented()

> **markRecommendationAsImplemented**(`recommendationId`): `boolean`

Defined in: [packages/analytics/src/insights/recommendation.engine.ts:185](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/insights/recommendation.engine.ts#L185)

추천 실행 상태 업데이트

#### Parameters

##### recommendationId

`string`

#### Returns

`boolean`
