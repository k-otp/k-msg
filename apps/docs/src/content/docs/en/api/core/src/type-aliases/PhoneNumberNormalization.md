---
editUrl: false
next: false
prev: false
title: "PhoneNumberNormalization"
---

> **PhoneNumberNormalization** = \{ `country`: `string`; `ok`: `true`; `type`: [`PhoneNumberType`](/en/api/core/src/type-aliases/phonenumbertype/); `value`: `string`; \} \| \{ `message`: `string`; `ok`: `false`; `reason`: [`PhoneNumberInvalidReason`](/en/api/core/src/type-aliases/phonenumberinvalidreason/); \}

Defined in: [packages/core/src/phone.ts:56](https://github.com/k-otp/k-msg/blob/main/packages/core/src/phone.ts#L56)

## Union Members

### Type Literal

\{ `country`: `string`; `ok`: `true`; `type`: [`PhoneNumberType`](/en/api/core/src/type-aliases/phonenumbertype/); `value`: `string`; \}

#### country

> **country**: `string`

The country calling code, without `+` (`"82"` for Korean numbers).

#### ok

> **ok**: `true`

#### type

> **type**: [`PhoneNumberType`](/en/api/core/src/type-aliases/phonenumbertype/)

#### value

> **value**: `string`

The normalized number: digits only, in the domestic `0`-prefixed form
for Korean numbers (`01012345678`, `0212345678`, `15881234`), or the
national digits without the country code for an international send.

***

### Type Literal

\{ `message`: `string`; `ok`: `false`; `reason`: [`PhoneNumberInvalidReason`](/en/api/core/src/type-aliases/phonenumberinvalidreason/); \}

#### message

> **message**: `string`

Describes the reason; it never contains the number.

#### ok

> **ok**: `false`

#### reason

> **reason**: [`PhoneNumberInvalidReason`](/en/api/core/src/type-aliases/phonenumberinvalidreason/)
