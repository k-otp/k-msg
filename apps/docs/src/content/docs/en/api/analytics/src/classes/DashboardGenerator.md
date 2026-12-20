---
editUrl: false
next: false
prev: false
title: "DashboardGenerator"
---

Defined in: [packages/analytics/src/reports/dashboard.ts:86](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/reports/dashboard.ts#L86)

## Constructors

### Constructor

> **new DashboardGenerator**(`config?`): `DashboardGenerator`

Defined in: [packages/analytics/src/reports/dashboard.ts:115](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/reports/dashboard.ts#L115)

#### Parameters

##### config?

`Partial`\<[`DashboardConfig`](/en/api/analytics/src/interfaces/dashboardconfig/)\> = `{}`

#### Returns

`DashboardGenerator`

## Methods

### addWidget()

> **addWidget**(`widget`): `void`

Defined in: [packages/analytics/src/reports/dashboard.ts:220](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/reports/dashboard.ts#L220)

위젯 추가

#### Parameters

##### widget

[`DashboardWidget`](/en/api/analytics/src/interfaces/dashboardwidget/)

#### Returns

`void`

***

### generateDashboard()

> **generateDashboard**(`timeRange`, `filters?`, `metrics?`): `Promise`\<[`DashboardData`](/en/api/analytics/src/interfaces/dashboarddata/)\>

Defined in: [packages/analytics/src/reports/dashboard.ts:123](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/reports/dashboard.ts#L123)

대시보드 데이터 생성

#### Parameters

##### timeRange

###### end

`Date`

###### start

`Date`

##### filters?

`Record`\<`string`, `any`\> = `{}`

##### metrics?

[`AggregatedMetric`](/en/api/analytics/src/interfaces/aggregatedmetric/)[] = `[]`

#### Returns

`Promise`\<[`DashboardData`](/en/api/analytics/src/interfaces/dashboarddata/)\>

***

### removeWidget()

> **removeWidget**(`widgetId`): `boolean`

Defined in: [packages/analytics/src/reports/dashboard.ts:227](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/reports/dashboard.ts#L227)

위젯 제거

#### Parameters

##### widgetId

`string`

#### Returns

`boolean`

***

### streamDashboard()

> **streamDashboard**(`timeRange`, `filters?`): `AsyncGenerator`\<[`DashboardData`](/en/api/analytics/src/interfaces/dashboarddata/)\>

Defined in: [packages/analytics/src/reports/dashboard.ts:164](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/reports/dashboard.ts#L164)

실시간 대시보드 스트림

#### Parameters

##### timeRange

###### end

`Date`

###### start

`Date`

##### filters?

`Record`\<`string`, `any`\> = `{}`

#### Returns

`AsyncGenerator`\<[`DashboardData`](/en/api/analytics/src/interfaces/dashboarddata/)\>

***

### updateConfig()

> **updateConfig**(`config`): `void`

Defined in: [packages/analytics/src/reports/dashboard.ts:213](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/reports/dashboard.ts#L213)

대시보드 구성 업데이트

#### Parameters

##### config

`Partial`\<[`DashboardConfig`](/en/api/analytics/src/interfaces/dashboardconfig/)\>

#### Returns

`void`

***

### updateWidget()

> **updateWidget**(`widgetId`, `metrics`, `timeRange`, `filters?`): `Promise`\<[`WidgetData`](/en/api/analytics/src/interfaces/widgetdata/) \| `null`\>

Defined in: [packages/analytics/src/reports/dashboard.ts:181](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/reports/dashboard.ts#L181)

특정 위젯 데이터 업데이트

#### Parameters

##### widgetId

`string`

##### metrics

[`AggregatedMetric`](/en/api/analytics/src/interfaces/aggregatedmetric/)[]

##### timeRange

###### end

`Date`

###### start

`Date`

##### filters?

`Record`\<`string`, `any`\> = `{}`

#### Returns

`Promise`\<[`WidgetData`](/en/api/analytics/src/interfaces/widgetdata/) \| `null`\>
