# Contributing to k-msg

Thanks for helping improve k-msg. This is a Bun monorepo:

- `packages/*`: the published libraries (`k-msg` and `@k-msg/*`)
- `apps/cli`: the `k-msg` CLI (`@k-msg/cli`)
- `apps/docs`: the documentation site (<https://k-msg.and.guide>)
- `examples/*`: standalone example apps

## Setup

1. Install Bun 1.4.5. The version is pinned in `package.json`
   (`packageManager`) and in `.github/workflows/ci.yml` (`BUN_VERSION`), and
   `check:ci` stops on any other Bun. With [mise](https://mise.jdx.dev), run
   commands as `mise exec bun@1.4.5 -- bun ...`, or pin it for the checkout
   with `mise use bun@1.4.5`.
2. Install dependencies from the lockfile:

   ```bash
   bun install --frozen-lockfile
   ```

The published packages support Node.js `>=20.19.0`; some checks run Node, so
have a current Node.js on your `PATH` too.

## Checks

Run the canonical check before you open a pull request. CI runs the same
command:

```bash
bun run check:ci
```

It checks the Bun version, type-checks, builds every package, validates the
package artifacts, and runs the unit and integration tests and the CLI tests
and build.

- **Lint and format**: CI runs Biome with `bun run check --diagnostic-level=error`.
  Format only the files you changed with
  `./node_modules/.bin/biome check --write <files>`; `bun run format` rewrites
  the whole repository.
- **Tests**: `bun run test:unit` and `bun run test:integration` run every
  package; `bun test` inside `packages/<name>` runs one package. The SQL
  adapter integration tests in `packages/messaging` need `KMSG_TEST_POSTGRES_URL`
  and `KMSG_TEST_MYSQL_URL` and are skipped when those are unset. Add tests
  with your change.
- **Docs**: if you change `packages/*`, `apps/cli`, `examples/*`, `apps/docs`
  or `scripts/docs`, run `bun run docs:check`. Package READMEs generate pages
  on the docs site: after editing one, run `bun run docs:generate` and commit
  the generated files.

The scripts behind the CI-only checks are described in
[`scripts/ci/README.md`](scripts/ci/README.md).

## Changesets

A change to a published package (`packages/*` or `apps/cli`) needs a
Sampo changeset in `.sampo/changesets/`. Create one with the Sampo CLI
(`sampo add`), or write the file yourself:

```text
---
npm/@k-msg/core: minor
npm/k-msg: patch
---

What changed, written for the people who use the package.
```

Before 1.0, new exports and behavior changes are `minor` and fixes are
`patch`. Changes to docs, tests or CI only need no changeset. The libraries
are versioned in lockstep (see `.sampo/config.toml`).

## Releases

Do not bump versions or edit `CHANGELOG.md` files by hand. After changesets
land on `main`, the release workflow keeps a single `sampo/release` pull
request up to date with the version bumps and changelogs; merging that pull
request publishes the packages to npm. See [`.sampo/README.md`](.sampo/README.md).

## Pull requests

- Branch from `main` and open the pull request against `main`.
- Link the issue it fixes and fill in the pull request template.
- Report security vulnerabilities privately as described in
  [`SECURITY.md`](SECURITY.md), not in issues or pull requests.

By contributing, you agree that your contributions are licensed under the
[MIT License](LICENSE).
