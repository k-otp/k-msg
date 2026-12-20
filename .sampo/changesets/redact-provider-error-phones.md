---
npm/@k-msg/provider: patch
---

SOLAPI and Aligo errors now redact phone numbers, as IWINV errors already did. Phone-like digit runs in the error message, `providerErrorText` and string fields of `details` become `***` (control characters are stripped and the text is cut to 500 characters), and the `to`/`from` fields of SOLAPI's `failedMessageList` and the receiver fields in Aligo's `details.raw` are masked, so `JSON.stringify(error)` and `error.toJSON()` no longer carry recipient or sender numbers. Codes, counts and message ids are kept.
