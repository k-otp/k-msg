# CI Helper Scripts

## `check-bundle-size.sh`

Guards published ESM artifact size regressions with fixed byte thresholds.

- Script path: `scripts/ci/check-bundle-size.sh`
- CI job: `bundle-size` in `.github/workflows/ci.yml`
- Scope: `@k-msg/core`, `@k-msg/template` (subpaths), `@k-msg/messaging`, `@k-msg/provider`, `k-msg`
- Enforces both `raw` and `gzip` thresholds per artifact.
- Runs the send-only forbidden import guard, `scripts/ci/forbidden-imports.ts`:
  - `zod` and `drizzle-orm`, including their subpaths such as `zod/mini`
    (messaging sender and provider send-only bundles)
  - `@k-msg/template` (provider send-only bundles)
- The guard reads import specifiers with Bun's parser and inlined modules from
  each artifact's linked sourcemap, so a string that mentions a package is not
  a match. It needs no external tool, and an artifact it cannot read (missing
  file or sourcemap) fails the guard. `bun test ./scripts/ci/forbidden-imports.test.ts`
  builds fixture bundles to prove each kind of violation is detected.

### Threshold Update Policy

Use this order before changing limits:

1. Reproduce locally with `./scripts/ci/check-bundle-size.sh`.
2. Confirm growth is intentional and not a dependency inlining regression.
3. Prefer code-splitting/subpath import fixes over raising limits.
4. Raise only impacted artifact limits, keep a narrow delta.
5. Include measured before/after bytes in PR description.

## `npm-pack-smoke.sh`

Validates publishable package tarballs with `npm pack --dry-run --json`.

- Script path: `scripts/ci/npm-pack-smoke.sh`
- Release hook: `Pre-publish npm pack smoke checks` in `.github/workflows/release.yml`
- Ensures:
  - package tarball generation succeeds
  - every `exports`, `main`, `module`, and `types` artifact is present
  - package tarball excludes sourcemap files (`.map`)
  - built ESM and CommonJS entrypoints pass the package artifact contract
    below
  - the packed type declarations pass [`check-package-types.mjs`](#check-package-typesmjs)

## `check-package-artifacts.mjs`

Validates the built files that are referenced by each publishable package
manifest.

- Script path: `scripts/ci/check-package-artifacts.mjs`
- Artifact loader: `scripts/ci/load-package-artifact.mjs`
- Unit tests: `scripts/ci/package-artifacts-lib.test.mjs`
- Canonical gate: `bun run check:package-artifacts` (included in `check:ci`)
- Enforces:
  - root `main`, `module`, and `types` fields agree with the matching root
    `exports` conditions
  - every public artifact target exists
  - every `import` target is named `.mjs` and every `require` target `.cjs`
  - every runtime target loads in a fresh Node process, with `import()` for
    `import` targets and `require()` for `require` targets, has at least one
    export, and every export reads as a defined value
  - the `import` and `require` targets of each export subpath expose the
    same export names
  - no runtime target inlines a package that the manifest lists in
    `dependencies`, `optionalDependencies`, or `peerDependencies`
    (see [Inlined dependencies](#inlined-dependencies))
  - every export target is included by `npm pack --dry-run`

Published packages keep `"type": "module"`, so each runtime artifact carries
its format in its extension: `.mjs` for the `import` condition and `.cjs` for
the separately built CommonJS `require` condition. Node loads a `.js` file in
a `"type": "module"` package as ESM, so a CommonJS build named `.js` throws
`ReferenceError: module is not defined in ES module scope` under `require()`.

`@k-msg/messaging/adapters/bun` and `k-msg/adapters/bun` import `bun:sqlite`,
which Node cannot load. `BUN_ONLY_EXPORTS` in `package-artifacts-lib.mjs`
lists them, and the gate only syntax-checks their artifacts with
`node --check`.

### Inlined dependencies

npm installs a package's `dependencies`, `optionalDependencies`, and
`peerDependencies` for the consumer, so an artifact that also inlines one
ships a second copy. An error thrown by an inlined copy of `@k-msg/core`
fails `instanceof KMsgError` in the consumer's code, and the consumer's
`setGlobalLogger()` never reaches the inlined logger. A package's
`build:esm` and `build:cjs` scripts must therefore pass `--external` for its
runtime dependencies, for example `--external '@k-msg/*' --external 'zod'`.

The gate reads which packages a runtime target inlines from its linked
sourcemap, so a package with runtime dependencies must build with
`--sourcemap`. A source under `node_modules/<name>/` belongs to that package,
and any other source to the package of its nearest `package.json`. Bun 1.4.2
through 1.4.5 write the sources of an entry built into a subdirectory of the outdir
relative to the outdir instead of to the map, so the gate resolves each
source against the map's directory and then each parent up to the package
directory, and reports a source it cannot find rather than guess its owner.

`INLINED_DEPENDENCIES` in `package-artifacts-lib.mjs` lists what
`@k-msg/analytics`, `@k-msg/channel`, and `@k-msg/template` still inline.
The entries are defects to fix, not exemptions: remove one once the
package's build marks the dependency external. The gate rejects an entry
that no artifact inlines.

### Bun build baseline

Bun `1.3.10` through `1.4.0` emit broken bundles for entrypoints that only
re-export (`export { x } from "./x"`) in packages that declare
`"sideEffects": false`. Bun's barrel import optimization treats such an
entrypoint as a barrel, skips the re-exported modules, and still emits the
export clause ([oven-sh/bun#40578](https://github.com/oven-sh/bun/issues/40578)).
Source tests and TypeScript checks still pass. The ESM output exports
undeclared identifiers, which Node rejects when it parses the file; the
CommonJS output is broken the same way but only throws a `ReferenceError` when
an export is read, which this gate catches because it reads every export. No
`--minify*` or `--splitting` flag avoids it. Bun
`1.4.1` fixed it ([oven-sh/bun#40580](https://github.com/oven-sh/bun/pull/40580)),
and Bun `1.4.5` is the verified builder pinned in package manifests and
workflows.

Do not advance the Bun baseline until the candidate version passes all of:

1. `bun run build:all`
2. `bun run check:package-artifacts`
3. `bash ./scripts/ci/npm-pack-smoke.sh`
4. `bash ./scripts/ci/check-bundle-size.sh`

Run every command with the same candidate Bun binary that the release workflow
will use.

## `check-package-types.mjs`

Checks the type declarations of every publishable package as consumers
install them, so they resolve under `moduleResolution` `node16`/`nodenext`
(from ESM and CommonJS) and `bundler` without `skipLibCheck`.

- Script path: `scripts/ci/check-package-types.mjs`
- Helpers and their tests: `scripts/ci/package-types-lib.mjs`,
  `scripts/ci/package-types-lib.test.mjs`
- Canonical gate: `bun run check:package-types` (included in `check:ci`,
  after `build:all`), also run by `npm-pack-smoke.sh` before publishing
- Local run: `bun run build:all && bun run check:package-types`; pass
  `--keep` to `node scripts/ci/check-package-types.mjs` to keep the temp
  directory with the tarballs and the consumer project
- Packs each package with `bun pm pack` (as `scripts/publish-oidc.sh` does),
  then fails when:
  - [arethetypeswrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io)
    (`attw <tarball> --profile node16`) reports any problem for node16 from
    ESM, node16 from CommonJS, or bundler resolution
  - [publint](https://publint.dev) (`publint run <tarball> --strict`) reports
    an error or a warning, such as `types` interpreted as ESM under the
    `require` condition; suggestions are printed but do not fail
  - an export subpath does not select `.d.ts` for `import` and a matching
    `.d.cts` for `require` (`require.types`)
  - a consumer project with the tarballs extracted into `node_modules` fails
    to type-check with `strict` and `skipLibCheck: false`, under
    `module`/`moduleResolution` `nodenext` from `esm.ts` (every non-Bun-only
    export) and `cjs.cts` (every `require` export), or under `bundler`
    resolution from `bundler.ts` (every export, with Bun's types), or when
    TypeScript does not load the `.d.cts` a `require()` import selects
- Third-party dependencies of the consumer (`zod`, `@types/node`, ...) are
  linked from the workspace install; the gate needs no network.

Ignored results, and why:

- `node10` resolution (the `node16` profile leaves it out). It ignores
  `exports`, so subpaths such as `k-msg/core` cannot resolve under it; the
  supported modes are listed in the root README.
- `cjs-resolves-to-esm` for `ESM_ONLY_PACKAGES` (`@k-msg/webhook`). It ships
  ESM only by design, and arethetypeswrong reports a `require()` of it as
  "ESM (dynamic import only)". The helpers reject a listed package that has a
  `require` condition and an unlisted package that lacks one.

`tsc` emits only `.d.ts` for `.ts` sources, so each CommonJS-shipping
package's `build:types` runs `scripts/toolchain/emit-cjs-declarations.ts`
after `tsc` to write the `.d.cts` siblings. Relative imports in package
sources carry explicit `.js` extensions, which Biome's `useImportExtensions`
rule enforces under `packages/*/src`, so the emitted declarations resolve
under node16/nodenext.

## `package-metadata.test.mjs`

Checks the metadata that every published package shares. A package is
published when its `package.json` under `packages/` or `apps/` is not
`"private": true` (today the eight libraries and `@k-msg/cli`).

- Script path: `scripts/ci/package-metadata.test.mjs` (`node --test`)
- Canonical gate: `bun run check:package-artifacts` (included in `check:ci`)
- Enforces:
  - the root `LICENSE` is the MIT license, and every manifest declares
    `"license": "MIT"`
  - every published package directory holds a byte-identical copy of the
    root `LICENSE`. npm and `bun pm pack` only ship a license file that sits in
    the package directory, and committed copies keep the tarball independent
    of pack-time lifecycle scripts, which `bun pm pack`, `npm pack` and
    `npm publish <tarball>` do not all run the same way. After changing the
    root `LICENSE`, copy it again:
    `for d in packages/*/ apps/cli/; do cp LICENSE "$d"; done`
  - `files` lists `README.md`, `CHANGELOG.md`, `LICENSE`, and `README_ko.md`
    where it exists, and `npm pack --dry-run` (every package) and
    `bun pm pack --dry-run` (the libraries, which `scripts/publish-oidc.sh`
    packs with Bun) include them
  - every published package declares the same `engines.node` range, which
    `check-engines-floor.mjs` then tests
  - `homepage` in the root and every published `package.json` is
    `https://k-msg.and.guide`

## `check-engines-floor.mjs`

Loads every `import` export of each publishable package that declares
`engines.node` (every package under `packages/`, `>=20.19.0`) on that floor
version, since `check:package-artifacts` runs on the current Node only.
`@k-msg/cli` declares the same range but has no exports; its `bin` launcher
is not loaded here.

- Script path: `scripts/ci/check-engines-floor.mjs`
- CI steps: `Setup Node at the engines floor` and `Load ESM exports on the
  engines floor`, last in the `ci` job, after `check:ci` builds the packages
- Local run: `mise exec node@20.19.0 -- node scripts/ci/check-engines-floor.mjs`
  after `bun run build:all`
- Each artifact loads in a fresh process through `load-package-artifact.mjs`;
  `BUN_ONLY_EXPORTS` are skipped.
- Fails when an import throws, an export reads as `undefined`, an artifact is
  missing, or the running Node is not the declared floor. When a floor
  changes, update `node-version` in that setup-node step to match.

## `check-readme-install.ts`

Checks that the install commands in each README install every package that
its quick start needs, so a reader who copies them gets a working first
example.

- Script path: `scripts/ci/check-readme-install.ts`
- Tests: `scripts/ci/check-readme-install.test.ts`, which also runs the check
  on this repository
- Canonical gate: the test runs in the `bun test` step of `check:ci`
- Local run: `bun run scripts/ci/check-readme-install.ts`
- READMEs: `README.md`, `README_ko.md`, and every `packages/*/README.md` and
  `packages/*/README_ko.md` that has a `## Installation`, `## Install` or
  `## 설치` section. The root and `packages/k-msg` READMEs must have one.
- Quick start area: the code blocks from the top of the README to the end of
  the first `##` section titled like "Quick Start" (`빠른 시작`,
  `Basic Usage`, `기본 사용`), or, without one, the first `##` section after
  the install section. Blocks further down may assume extra packages.
- Required packages: every bare import in the area's TypeScript and
  JavaScript blocks (type-only imports excluded; a block that does not parse
  falls back to matching `from "x"` and `import("x")`), plus every optional
  peer dependency that the imported workspace entry point loads. The script
  maps an export such as `@k-msg/provider/solapi` to its source file
  (`./dist/solapi/index.mjs` -> `src/solapi/index.ts`) and follows static
  imports, across workspace packages, to the optional peers in
  `peerDependenciesMeta` (`solapi`). npm 7+, pnpm and Bun install regular
  dependencies and required peers with the package, so those are not
  required.
- Every package manager shown (`npm install`, `bun add`, `pnpm add`,
  `yarn add`) must install all required packages across its commands in the
  area, so a separate `npm install solapi` block counts.

## `check-release-lockfile.ts`

Checks that the Bun the release workflow runs Sampo with (`SAMPO_BUN_VERSION`
in `.github/workflows/release.yml`) refreshes workspace versions in
`bun.lock`. Sampo bumps versions, runs `bun update --lockfile-only --no-save`
and fails the release when the lockfile still records the old ones; Bun 1.4.5
leaves them unchanged, which stopped release PR updates after the Bun 1.4.5
toolchain bump.

- Script path: `scripts/ci/check-release-lockfile.ts`
- CI step: `Release lockfile refresh (Sampo's Bun)` in the `ci` job
- Copies the manifests and `bun.lock` to a temp dir, bumps `packages/core`,
  and runs `bun x bun@$SAMPO_BUN_VERSION update --lockfile-only --no-save`.
- When changing `SAMPO_BUN_VERSION` (or dropping it for `BUN_VERSION`), run
  `bun run scripts/ci/check-release-lockfile.ts` first.

## `check-biome-budget.ts`

CI runs Biome with `--diagnostic-level=error`, so warnings never fail it. This
script keeps them from growing: it counts warning and info diagnostics per rule
and fails when a rule exceeds its count in `biome-warning-budget.json`, or when
a rule with no budget reports anything.

- Script path: `scripts/ci/check-biome-budget.ts` (test:
  `check-biome-budget.test.ts`), run by `check:ci`
- Rules that were cleared are set to `error` in `biome.json` instead
  (`noUnusedImports`, `noUnusedVariables`, `useTemplate`, `useOptionalChain`,
  `useMathMinMax`, `noGlobalIsNan`, `noGlobalIsFinite`, `noPrototypeBuiltins`);
  `.astro` files are exempt from the two unused-code rules because Biome does
  not see template usage.
- After fixing warnings, lower the budget with
  `bun run scripts/ci/check-biome-budget.ts --write`. Do not raise it to make a
  change pass; fix the new warning instead.
