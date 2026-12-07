---
npm/@k-msg/cli: patch
---

Updates the bundled `gunshi` and `@gunshi/plugin-completion` to 0.37.3. Commands, options and help output are unchanged. The scripts printed by `k-msg completions <shell>` pick up upstream fixes: fish passes each word to the completion callback as its own argument instead of joining and `eval`-ing them, and zsh and PowerShell no longer send a second empty word when completing after a space.
