---
editUrl: false
next: false
prev: false
title: "RecipientSchema"
---

> `const` **RecipientSchema**: `ZodMiniObject`\<\{ `metadata`: `ZodMiniOptional`\<`ZodMiniRecord`\<`ZodMiniString`\<`string`\>, `ZodMiniUnknown`\>\>; `phoneNumber`: `ZodMiniString`\<`string`\>; `variables`: `ZodMiniOptional`\<`ZodMiniRecord`\<`ZodMiniString`\<`string`\>, `ZodMiniUnion`\<readonly \[`ZodMiniString`\<`string`\>, `ZodMiniNumber`\<`number`\>, `ZodMiniDate`\<`Date`\>\]\>\>\>; \}, `$strip`\>

Defined in: [packages/messaging/src/types/message.schema.ts:16](https://github.com/k-otp/k-msg/blob/main/packages/messaging/src/types/message.schema.ts#L16)

`phoneNumber` follows the recipient rules `KMsg.send()` applies
(`normalizePhoneNumber` from `@k-msg/core`): a Korean mobile or landline
number, formatted or not. The value is not rewritten; `KMsg` normalizes it
when it sends.
