---
editUrl: false
next: false
prev: false
title: "normalizePhoneNumber"
---

> **normalizePhoneNumber**(`value`, `options?`): [`PhoneNumberNormalization`](/en/api/core/src/type-aliases/phonenumbernormalization/)

Defined in: [packages/core/src/phone.ts:179](https://github.com/k-otp/k-msg/blob/main/packages/core/src/phone.ts#L179)

Normalizes and validates a phone number.

The input may contain spaces, hyphens, dots and parentheses (ASCII or
full-width) and full-width digits. A Korean number in international form
(`+82 10-1234-5678`, `82-10-1234-5678`, `+82 010 1234 5678`) becomes its
domestic `0`-prefixed form (`01012345678`); a representative number keeps
no `0` (`+82 1588 1234` → `15881234`).

Accepted formats after normalization:

| Format | Pattern | Recipient | Sender |
| --- | --- | --- | --- |
| Mobile | `01[016789]` + 7–8 digits | yes | yes |
| Seoul landline | `02` + 7–8 digits | yes | yes |
| Other landline | `0[3-6][1-5]` + 7–8 digits | yes | yes |
| Representative | `15XX`/`16XX`/`18XX` + 4 digits (8 digits) | no | yes |
| Internet phone | `070` + 7–8 digits | no | yes |
| Personal number | `050X` + 7–8 digits | no | yes |

A `+` number with another country code is rejected with
`UNSUPPORTED_COUNTRY` unless `options.country` names that country.

## Parameters

### value

`unknown`

### options?

[`NormalizePhoneNumberOptions`](/en/api/core/src/interfaces/normalizephonenumberoptions/) = `{}`

## Returns

[`PhoneNumberNormalization`](/en/api/core/src/type-aliases/phonenumbernormalization/)

## Example

```ts
normalizePhoneNumber("+82 10-1234-5678");
// { ok: true, value: "01012345678", type: "mobile", country: "82" }
normalizePhoneNumber("1588-1234", { kind: "sender" });
// { ok: true, value: "15881234", type: "representative", country: "82" }
normalizePhoneNumber("1588-1234");
// { ok: false, reason: "SENDER_ONLY_NUMBER", message: "..." }
```
