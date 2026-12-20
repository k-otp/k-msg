---
npm/@k-msg/channel: patch
---

Mark `@k-msg/channel/toolkit` as experimental. Its exports carry `@experimental` JSDoc, and the README says it is an in-memory reference implementation: state is lost on restart and not shared between processes, and `BusinessVerifier` scores requests from local format checks without calling a business registry or OCR service. Comments that promised a "real implementation" now describe what the code actually does. Behavior is unchanged.
