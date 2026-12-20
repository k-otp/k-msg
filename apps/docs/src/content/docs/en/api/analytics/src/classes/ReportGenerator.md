---
editUrl: false
next: false
prev: false
title: "ReportGenerator"
---

Defined in: [packages/analytics/src/services/report.generator.ts:8](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/services/report.generator.ts#L8)

## Constructors

### Constructor

> **new ReportGenerator**(`config`): `ReportGenerator`

Defined in: [packages/analytics/src/services/report.generator.ts:11](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/services/report.generator.ts#L11)

#### Parameters

##### config

[`AnalyticsConfig`](/en/api/analytics/src/interfaces/analyticsconfig/)

#### Returns

`ReportGenerator`

## Methods

### exportToCSV()

> **exportToCSV**(`report`): `Promise`\<`string`\>

Defined in: [packages/analytics/src/services/report.generator.ts:166](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/services/report.generator.ts#L166)

보고서를 CSV 형식으로 내보내기

#### Parameters

##### report

[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)

#### Returns

`Promise`\<`string`\>

***

### exportToJSON()

> **exportToJSON**(`report`): `Promise`\<`string`\>

Defined in: [packages/analytics/src/services/report.generator.ts:185](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/services/report.generator.ts#L185)

보고서를 JSON 형식으로 내보내기

#### Parameters

##### report

[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)

#### Returns

`Promise`\<`string`\>

***

### generateCustomReport()

> **generateCustomReport**(`name`, `dateRange`, `filters`, `metricTypes`): `Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>

Defined in: [packages/analytics/src/services/report.generator.ts:141](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/services/report.generator.ts#L141)

커스텀 보고서 생성

#### Parameters

##### name

`string`

##### dateRange

###### end

`Date`

###### start

`Date`

##### filters

`Record`\<`string`, `any`\>

##### metricTypes

[`MetricType`](/en/api/analytics/src/enumerations/metrictype/)[]

#### Returns

`Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>

***

### generateDailySummary()

> **generateDailySummary**(`date`): `Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>

Defined in: [packages/analytics/src/services/report.generator.ts:18](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/services/report.generator.ts#L18)

일일 요약 보고서 생성

#### Parameters

##### date

`Date`

#### Returns

`Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>

***

### generateMonthlyReport()

> **generateMonthlyReport**(`year`, `month`): `Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>

Defined in: [packages/analytics/src/services/report.generator.ts:73](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/services/report.generator.ts#L73)

월간 보고서 생성

#### Parameters

##### year

`number`

##### month

`number`

#### Returns

`Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>

***

### generateProviderReport()

> **generateProviderReport**(`providerId`, `dateRange`): `Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>

Defined in: [packages/analytics/src/services/report.generator.ts:103](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/services/report.generator.ts#L103)

프로바이더별 성능 보고서

#### Parameters

##### providerId

`string`

##### dateRange

###### end

`Date`

###### start

`Date`

#### Returns

`Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>

***

### generateTemplateUsageReport()

> **generateTemplateUsageReport**(`dateRange`): `Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>

Defined in: [packages/analytics/src/services/report.generator.ts:122](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/services/report.generator.ts#L122)

템플릿 사용량 보고서

#### Parameters

##### dateRange

###### end

`Date`

###### start

`Date`

#### Returns

`Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>

***

### generateWeeklyReport()

> **generateWeeklyReport**(`weekStartDate`): `Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>

Defined in: [packages/analytics/src/services/report.generator.ts:47](https://github.com/k-otp/k-msg/blob/main/packages/analytics/src/services/report.generator.ts#L47)

주간 보고서 생성

#### Parameters

##### weekStartDate

`Date`

#### Returns

`Promise`\<[`AnalyticsReport`](/en/api/analytics/src/interfaces/analyticsreport/)\>
