---
npm/@k-msg/analytics: patch
npm/@k-msg/channel: patch
npm/@k-msg/core: patch
npm/@k-msg/messaging: patch
npm/@k-msg/provider: patch
npm/@k-msg/template: patch
npm/@k-msg/webhook: patch
npm/k-msg: patch
---

Type declarations now resolve under TypeScript's `moduleResolution: "node16"` / `"nodenext"` without `skipLibCheck`. Relative imports in the published `.d.ts` files carry explicit `.js` extensions, which fixes the `TS2834` / `TS2307` errors and the arethetypeswrong "Internal resolution error" reports.

Packages that ship CommonJS (every package except the ESM-only `@k-msg/webhook`) also publish `.d.cts` declarations and select them per condition (`exports[*].import.types` → `.d.ts`, `exports[*].require.types` → `.d.cts`), so `require()` consumers no longer get ESM types ("masquerading as ESM"). `bundler` resolution is unchanged, and the JavaScript output is the same.
