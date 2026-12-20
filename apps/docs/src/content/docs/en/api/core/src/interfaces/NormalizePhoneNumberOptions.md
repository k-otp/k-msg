---
editUrl: false
next: false
prev: false
title: "NormalizePhoneNumberOptions"
---

Defined in: [packages/core/src/phone.ts:42](https://github.com/k-otp/k-msg/blob/main/packages/core/src/phone.ts#L42)

## Properties

### country?

> `optional` **country?**: `string`

Defined in: [packages/core/src/phone.ts:53](https://github.com/k-otp/k-msg/blob/main/packages/core/src/phone.ts#L53)

The country calling code of the number, as in
`SendOptions.options.country` (`"82"`, `"+82"`, `"1"`). Unset or 82 means
a Korean number. Any other code means an international send: the number
is then only stripped to its digits (a leading `+<country>` is dropped)
and must have 4 to 14 of them, because only the provider knows that
country's formats.

***

### kind?

> `optional` **kind?**: [`PhoneNumberKind`](/en/api/core/src/type-aliases/phonenumberkind/)

Defined in: [packages/core/src/phone.ts:44](https://github.com/k-otp/k-msg/blob/main/packages/core/src/phone.ts#L44)

Defaults to `"recipient"`.
