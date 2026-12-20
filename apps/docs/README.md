# k-msg Docs Runbook

Korean version: `README_ko.md`

This is the contributor and operations runbook for the `k-msg` docs site (`https://k-msg.and.guide`).

- Framework: Astro + Starlight
- Default locale: `ko` (Korean), secondary locale: `en`
- Root route: `/` (Korean root locale), English route: `/en/`
- Build output: `apps/docs/dist`

## 1. Quick Start

Run from repository root:

1. Use the Bun version pinned in the root `packageManager` field.
2. Install dependencies: `bun install --frozen-lockfile`
3. Start docs dev server: `bun run docs:dev`
4. Build docs: `bun run docs:build`
5. Run merge gate checks: `bun run docs:check`

## 2. Source-of-Truth Rules

Manually maintained files:

- `apps/docs/src/content/docs/cli.mdx`
- `apps/docs/src/content/docs/en/cli.mdx`
- `apps/docs/src/content/docs/snippets.mdx`
- `apps/docs/src/content/docs/en/snippets.mdx`
- `apps/docs/snippets/**` (code example source)

Generated files:

- `apps/docs/src/content/docs/guides/**` (Korean root locale)
- `apps/docs/src/content/docs/en/guides/**`
- `apps/docs/src/content/docs/api/**` (root locale API source)
- `apps/docs/src/content/docs/en/api/**`
- `apps/docs/src/generated/cli/help.md`
- `apps/docs/src/generated/cli/schema.md`
- `apps/docs/typedoc.entrypoints.json`
- `apps/docs/public/llms.txt`

Rules:

1. Do not edit generated files directly.
2. If `packages/*`, `apps/cli/*`, or `examples/*` changes, run `bun run docs:generate`.
3. Keep code examples in `apps/docs/snippets/**` only.

## 3. Documentation Automation

`bun run docs:generate` runs the following in order:

1. `scripts/docs/collect-entrypoints.ts`

- Reads package `exports` and builds TypeDoc entrypoints
- Output: `apps/docs/typedoc.entrypoints.json`

2. `scripts/docs/generate-cli-help.ts`

- Captures CLI help output from `apps/cli/src/k-msg.ts`
- Output: `apps/docs/src/generated/cli/help.md`

3. `scripts/docs/generate-schema-docs.ts`

- Generates docs from `apps/cli/schemas/*.json`
- Output: `apps/docs/src/generated/cli/schema.md`

4. `scripts/docs/generate-guides.ts`

- Generates guide pages from repo/package/example `README*.md`
- Output: `apps/docs/src/content/docs/guides/**`, `apps/docs/src/content/docs/en/guides/**`, `index.md`

5. `scripts/docs/generate-llms-txt.ts`

- Generates the [llms.txt](https://llmstxt.org) summary for LLM tools from the sidebar order, page titles and descriptions, `KMSG_MESSAGE_TYPES`, and the provider onboarding specs
- Fails when a linked page does not exist, or when a provider in `providerOnboardingSpecs` has no line in the generator
- Output: `apps/docs/public/llms.txt` (served at `https://k-msg.and.guide/llms.txt`; `docs:check:site-shell` checks the build output has it)

All generators support `--check`.

Note:

- `bun run scripts/docs/run-generate.ts --check` intentionally skips `scripts/docs/generate-cli-help.ts` and `scripts/docs/generate-schema-docs.ts`.
- `apps/docs/src/generated/cli/help.md` and `apps/docs/src/generated/cli/schema.md` are generated during docs build (`docs:build` / Pages deploy), not enforced by `docs:check`.
- `apps/docs/src/generated/cli/help.md` and `apps/docs/src/generated/cli/schema.md` are not tracked in Git.

`bun run docs:build` also runs:

- `scripts/docs/ensure-git-history.ts` (before docs generation)
- In CI/Pages shallow clones, it attempts to deepen git history for accurate sitemap `lastmod`
- Default policy is fail-open (warn and continue). Set `DOCS_REQUIRE_GIT_HISTORY=1` for strict mode.

## 4. API Docs Generation

Config files:

- `apps/docs/astro.config.mjs`
- `apps/docs/typedoc.tsconfig.json`
- `apps/docs/plugins/sync-typedoc-locales.mjs`

Flow:

1. `starlight-typedoc` generates API docs from `typedoc.entrypoints.json`
2. Source output path: `src/content/docs/api/**`
3. Locale sync plugin copies output to `en/api`
4. `gitRevision: "main"` reduces source-link drift

## 5. Contributor Workflow

When code changes (`packages/*`, `apps/cli/*`, `examples/*`):

1. Update code
2. Run `bun run docs:generate`
3. Review generated changes
4. Run `bun run docs:check`
5. Commit and push

When only docs text changes:

1. Update docs text
2. Run `bun run docs:generate` if needed
3. Run `bun run docs:check`
4. Commit and push

## 6. CI Gate

Workflow:

- `.github/workflows/ci.yml` -> `docs-check` job

Path filters:

- `packages/**`
- `apps/cli/**`
- `examples/**`
- `apps/docs/**`
- `scripts/docs/**`
- `package.json`
- `bun.lock`

Verification command:

- `bun run docs:check`
- `bun run docs:check:site-shell` (included in `docs:check`)
- `bun run docs:check:sitemap-lastmod` (included in `docs:check`)
- Failing checks block PR merge

## 7. Cloudflare Pages

- Project name: `k-msg`
- Production branch: `main`
- Build command: `bun install --frozen-lockfile && bun run docs:build`
- Output directory: `apps/docs/dist`
- Custom domain: `k-msg.and.guide`
- PR Preview: enabled

Note:

- `astro build` generates `sitemap-index.xml` in `apps/docs/dist`.
- Sitemap metadata is customized with `lastmod`, `changefreq`, and `priority` in `apps/docs/astro.config.mjs`.
- `apps/docs/public/robots.txt` advertises the canonical sitemap URL.

## 8. Troubleshooting

If sitemap `/api/` pages show the same `lastmod` value:

1. Check build logs for `scripts/docs/ensure-git-history.ts`
2. Confirm one of these appears:

- `ok: git history prepared via: ...`
- `ok: repository already has full history`

3. If only warning logs appear, the build likely stayed shallow; `lastmod` precision may degrade
4. To enforce strict behavior in CI/Pages, set `DOCS_REQUIRE_GIT_HISTORY=1`
