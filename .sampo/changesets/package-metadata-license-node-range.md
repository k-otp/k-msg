---
npm/k-msg: patch
npm/@k-msg/core: patch
npm/@k-msg/provider: patch
npm/@k-msg/template: patch
npm/@k-msg/messaging: patch
npm/@k-msg/analytics: patch
npm/@k-msg/channel: patch
npm/@k-msg/webhook: patch
npm/@k-msg/cli: patch
---

Package metadata and packaging:

- Every package now ships the MIT `LICENSE`, its `CHANGELOG.md` and its Korean README (`README_ko.md`).
- Every package declares the same supported Node.js range, `engines.node` `>=20.19.0`. The libraries other than `@k-msg/webhook` declared none before, and `@k-msg/cli` declared `>=18`. CI loads every library's ESM exports on Node.js 20.19.0.
- `k-msg` no longer declares an optional `react` peer dependency. No k-msg code uses React.
- `homepage` points to the documentation site, https://k-msg.and.guide.
