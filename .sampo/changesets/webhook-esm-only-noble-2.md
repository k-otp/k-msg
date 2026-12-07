---
npm/@k-msg/webhook: minor
---

`@k-msg/webhook` is now ESM-only and needs Node.js 20.19 or later.

- **Breaking:** the CommonJS build is gone. `require("@k-msg/webhook")` no longer resolves. Use `import` (ESM), or dynamic `import()` from CommonJS code. Bun and worker runtimes are unaffected.
- `@noble/hashes` moves from 1.x to 2.5, which is ESM-only and declares Node.js >= 20.19. The package now declares `"engines": { "node": ">=20.19.0" }`.
- Webhook signatures are unchanged: HMAC-SHA256 and HMAC-SHA1 produce the same digests.
