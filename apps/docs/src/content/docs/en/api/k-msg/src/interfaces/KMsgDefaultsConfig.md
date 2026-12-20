---
editUrl: false
next: false
prev: false
title: "KMsgDefaultsConfig"
---

Defined in: [packages/messaging/src/k-msg.ts:105](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L105)

Configuration for default values applied to outgoing messages.

These defaults are merged with message-specific options during normalization,
allowing you to reduce boilerplate for commonly repeated fields.

## Properties

### kakao?

> `optional` **kakao?**: `object`

Defined in: [packages/messaging/src/k-msg.ts:120](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L120)

Kakao (ALIMTALK/FRIENDTALK) defaults.

#### plusId?

> `optional` **plusId?**: `string`

Default Kakao Plus friend ID.

#### profileId?

> `optional` **profileId?**: `string`

Default Kakao profile ID (pfId) for template-based messages.

***

### naver?

> `optional` **naver?**: `object`

Defined in: [packages/messaging/src/k-msg.ts:130](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L130)

Naver Talk (NSA) defaults.

#### talkId?

> `optional` **talkId?**: `string`

Default Naver Talk ID.

***

### rcs?

> `optional` **rcs?**: `object`

Defined in: [packages/messaging/src/k-msg.ts:138](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L138)

RCS defaults.

#### brandId?

> `optional` **brandId?**: `string`

Default RCS brand ID.

***

### sms?

> `optional` **sms?**: `object`

Defined in: [packages/messaging/src/k-msg.ts:109](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L109)

SMS/LMS-specific defaults.

#### autoLmsBytes?

> `optional` **autoLmsBytes?**: `number`

If type is omitted (SMS default input), upgrade to LMS when estimated bytes exceed this value.

##### Default

```ts
90
```
