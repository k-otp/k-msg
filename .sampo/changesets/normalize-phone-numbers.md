---
npm/@k-msg/core: minor
npm/@k-msg/messaging: minor
npm/@k-msg/provider: minor
---

Phone numbers are now normalized and validated in one place.

- `@k-msg/core` exports `normalizePhoneNumber(value, { kind, country })`. It strips spaces, hyphens, dots and parentheses, converts full-width digits, turns `+82`/`82` numbers into the domestic `0`-prefixed form, and checks Korean formats: mobile `01[016789]` and landline `02`/`0[3-6][1-5]` numbers (7–8 more digits) for recipients and senders, plus representative (15XX/16XX/18XX), 070 and 050X numbers for senders. It returns `{ ok: true, value, type, country }` or `{ ok: false, reason, message }`.
- Behavior change in `@k-msg/messaging`: `KMsg.send()` now normalizes `to` and `from` (both the typeless SMS input and typed `SendOptions`) and rejects an invalid number with `KMsgError` `INVALID_REQUEST` (`details.field`: `"to"` or `"from"`, `details.reason`) before any provider is called, after `onBeforeSend` and through `onError`/`onFinal`, like a send no provider can take. Inputs that used to reach a provider as given (for example `+82 10-1234-5678`, which IWINV sent as `821012345678` and SOLAPI as `+821012345678`) are now sent as `01012345678`, and inputs that a provider used to reject or send as is (`""`, `abc`, a representative number as a recipient, a `+` number with another country code) now fail in `KMsg`. In a batch only the invalid item fails. A blank `from` is dropped so the provider's configured sender applies. `RecipientSchema.phoneNumber` follows the same recipient rules instead of `/^[0-9]{10,11}$/`.
- International sends: a `+` number with a country code other than 82 is rejected with `UNSUPPORTED_COUNTRY`, except that SOLAPI sends abroad when `options.country` names the country; `to` is then sent as the national number. A SOLAPI `defaultCountry` other than 82 now needs `options.country` on each send made through `KMsg`.
- `@k-msg/provider`: IWINV, SOLAPI and Aligo apply the same rules to `to`, `options.from` and their configured sender when called directly, instead of their own transformations (Aligo used to pass the input through unchanged). IWINV and Aligo refuse a send whose `options.country` is not 82 with `UNSUPPORTED_COUNTRY`.
