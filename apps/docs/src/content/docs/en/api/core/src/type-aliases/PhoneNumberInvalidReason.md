---
editUrl: false
next: false
prev: false
title: "PhoneNumberInvalidReason"
---

> **PhoneNumberInvalidReason** = `"EMPTY"` \| `"INVALID_CHARACTERS"` \| `"INVALID_FORMAT"` \| `"SENDER_ONLY_NUMBER"` \| `"UNSUPPORTED_COUNTRY"`

Defined in: [packages/core/src/phone.ts:35](https://github.com/k-otp/k-msg/blob/main/packages/core/src/phone.ts#L35)

Why a number was rejected:

- `EMPTY`: nothing but whitespace and separators.
- `INVALID_CHARACTERS`: something other than digits, separators and one
  leading `+`.
- `INVALID_FORMAT`: digits that match none of the accepted formats.
- `SENDER_ONLY_NUMBER`: a representative (15XX/16XX/18XX), 070 or 050X
  number used as a recipient.
- `UNSUPPORTED_COUNTRY`: a `+` number with a country code other than 82,
  and no `country` option saying the send is international.
