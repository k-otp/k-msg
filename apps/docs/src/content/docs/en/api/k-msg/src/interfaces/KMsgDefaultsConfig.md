---
editUrl: false
next: false
prev: false
title: "KMsgDefaultsConfig"
---

Defined in: [packages/messaging/src/k-msg.ts:101](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L101)

Configuration for default values applied to outgoing messages.

These defaults are merged with message-specific options during normalization,
allowing you to reduce boilerplate for commonly repeated fields.

## Properties

### kakao?

> `optional` **kakao?**: `object`

Defined in: [packages/messaging/src/k-msg.ts:116](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L116)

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

Defined in: [packages/messaging/src/k-msg.ts:126](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L126)

Naver Talk (NSA) defaults.

#### talkId?

> `optional` **talkId?**: `string`

Default Naver Talk ID.

***

### rcs?

> `optional` **rcs?**: `object`

Defined in: [packages/messaging/src/k-msg.ts:134](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L134)

RCS defaults.

#### brandId?

> `optional` **brandId?**: `string`

Default RCS brand ID.

***

### sms?

> `optional` **sms?**: `object`

Defined in: [packages/messaging/src/k-msg.ts:105](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/k-msg.ts#L105)

SMS/LMS-specific defaults.

#### autoLmsBytes?

> `optional` **autoLmsBytes?**: `number`

If type is omitted (SMS default input), upgrade to LMS when estimated bytes exceed this value.

##### Default

```ts
90
```
