---
editUrl: false
next: false
prev: false
title: "KMsgErrorCode"
---

Defined in: [packages/core/src/errors.ts:3](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L3)

## Enumeration Members

### AUTHENTICATION\_FAILED

> **AUTHENTICATION\_FAILED**: `"AUTHENTICATION_FAILED"`

Defined in: [packages/core/src/errors.ts:5](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L5)

***

### CRYPTO\_CONFIG\_ERROR

> **CRYPTO\_CONFIG\_ERROR**: `"CRYPTO_CONFIG_ERROR"`

Defined in: [packages/core/src/errors.ts:22](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L22)

***

### CRYPTO\_DECRYPT\_FAILED

> **CRYPTO\_DECRYPT\_FAILED**: `"CRYPTO_DECRYPT_FAILED"`

Defined in: [packages/core/src/errors.ts:24](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L24)

***

### CRYPTO\_ENCRYPT\_FAILED

> **CRYPTO\_ENCRYPT\_FAILED**: `"CRYPTO_ENCRYPT_FAILED"`

Defined in: [packages/core/src/errors.ts:23](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L23)

***

### CRYPTO\_HASH\_FAILED

> **CRYPTO\_HASH\_FAILED**: `"CRYPTO_HASH_FAILED"`

Defined in: [packages/core/src/errors.ts:25](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L25)

***

### CRYPTO\_POLICY\_VIOLATION

> **CRYPTO\_POLICY\_VIOLATION**: `"CRYPTO_POLICY_VIOLATION"`

Defined in: [packages/core/src/errors.ts:26](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L26)

***

### IDEMPOTENCY\_CONFLICT

> **IDEMPOTENCY\_CONFLICT**: `"IDEMPOTENCY_CONFLICT"`

Defined in: [packages/core/src/errors.ts:21](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L21)

A send reused an idempotency key whose earlier send is still in flight,
ended with an unknown outcome, or carried a different request.
`details.reason` says which: `IN_PROGRESS`, `OUTCOME_UNKNOWN` or
`KEY_REUSED`.

***

### INSUFFICIENT\_BALANCE

> **INSUFFICIENT\_BALANCE**: `"INSUFFICIENT_BALANCE"`

Defined in: [packages/core/src/errors.ts:6](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L6)

***

### INVALID\_REQUEST

> **INVALID\_REQUEST**: `"INVALID_REQUEST"`

Defined in: [packages/core/src/errors.ts:4](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L4)

***

### MESSAGE\_SEND\_FAILED

> **MESSAGE\_SEND\_FAILED**: `"MESSAGE_SEND_FAILED"`

Defined in: [packages/core/src/errors.ts:14](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L14)

***

### NETWORK\_ERROR

> **NETWORK\_ERROR**: `"NETWORK_ERROR"`

Defined in: [packages/core/src/errors.ts:9](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L9)

***

### NETWORK\_SERVICE\_UNAVAILABLE

> **NETWORK\_SERVICE\_UNAVAILABLE**: `"NETWORK_SERVICE_UNAVAILABLE"`

Defined in: [packages/core/src/errors.ts:11](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L11)

***

### NETWORK\_TIMEOUT

> **NETWORK\_TIMEOUT**: `"NETWORK_TIMEOUT"`

Defined in: [packages/core/src/errors.ts:10](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L10)

***

### PROVIDER\_ERROR

> **PROVIDER\_ERROR**: `"PROVIDER_ERROR"`

Defined in: [packages/core/src/errors.ts:13](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L13)

***

### RATE\_LIMIT\_EXCEEDED

> **RATE\_LIMIT\_EXCEEDED**: `"RATE_LIMIT_EXCEEDED"`

Defined in: [packages/core/src/errors.ts:8](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L8)

***

### REQUEST\_ABORTED

> **REQUEST\_ABORTED**: `"REQUEST_ABORTED"`

Defined in: [packages/core/src/errors.ts:12](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L12)

***

### TEMPLATE\_NOT\_FOUND

> **TEMPLATE\_NOT\_FOUND**: `"TEMPLATE_NOT_FOUND"`

Defined in: [packages/core/src/errors.ts:7](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L7)

***

### UNKNOWN\_ERROR

> **UNKNOWN\_ERROR**: `"UNKNOWN_ERROR"`

Defined in: [packages/core/src/errors.ts:27](https://github.com/k-otp/k-msg/blob/main/packages/core/src/errors.ts#L27)
