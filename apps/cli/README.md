# k-msg CLI (`apps/cli`)

This CLI uses the unified `k-msg` package (KMsg + Providers) and a prompt-first runtime for interactive setup flows.

## Install (curl only)

```bash
curl -fsSL https://k-otp.github.io/k-msg/cli/install.sh | bash
k-msg --help
```

Installer environment variables:

- `K_MSG_CLI_VERSION`: override target version (default: latest Pages script version)
- `K_MSG_CLI_INSTALL_DIR`: target directory override (default: auto-detect active `k-msg` directory when writable, otherwise `~/.local/bin`)
- `K_MSG_CLI_BASE_URL`: override release base URL (default: `https://github.com/k-otp/k-msg/releases/download/cli-v<version>`)
- `K_MSG_CLI_SETUP_COMPLETIONS`: set `false` to skip automatic shell completion setup (default: `true`)
- `K_MSG_CLI_SHELL`: override shell detection for completion setup (`zsh|bash|fish`)

The project now standardizes user-facing CLI installation on the curl installer path.
Other install paths are intentionally undocumented here.

By default, the installer also auto-configures shell completion for detected `zsh`, `bash`, or `fish`.
It resolves shell init files by context:

- `zsh`: `${ZDOTDIR:-$HOME}/.zshrc`
- `bash`: `~/.bashrc` plus login profile (`~/.bash_profile` or `~/.profile`)
- `fish`: `~/.config/fish/completions/k-msg.fish`

## Run (local/dev)

```bash
# Prepare CLI runtime metadata
bun run --cwd apps/cli generate

# Validate shell completion output (strict)
bun run --cwd apps/cli doctor:completions

# Build native binary
bun run --cwd apps/cli build
./apps/cli/dist/k-msg --help

# Build Bun-runtime JS bundle (optional)
bun run --cwd apps/cli build:js
bun --cwd apps/cli dist/k-msg.js --help

# Or run TS directly (dev)
bun --cwd apps/cli src/k-msg.ts --help
```

## Shell Completions

If installed via curl installer, completion is configured automatically for your detected shell.
Use manual setup only when you want custom paths or a non-default shell setup.
Installer-generated completion also covers the `kmsg` alias.

```bash
# Print completion script
k-msg completions bash
k-msg completions zsh
k-msg completions fish
k-msg completions powershell

# Completion protocol callback (used by shell scripts)
k-msg complete -- ""
```

Shell init examples:

```bash
# bash
k-msg completions bash > ~/.bash_completion.d/k-msg
source ~/.bash_completion.d/k-msg

# zsh
k-msg completions zsh > "${HOME}/.zfunc/_k-msg"
fpath+=("${HOME}/.zfunc")
autoload -Uz compinit && compinit
```

## Config (`k-msg.config.json`)

Default config path:

- macOS/Linux: `${XDG_CONFIG_HOME:-~/.config}/k-msg/k-msg.config.json`
- Windows: `%APPDATA%\\k-msg\\k-msg.config.json`
- Fallback: `./k-msg.config.json` (used when home path file does not exist)

Override:

```bash
k-msg --config /path/to/k-msg.config.json providers list
k-msg providers list --config /path/to/k-msg.config.json
```

`--config` can be passed either before the command path or as a command-local option.

Example file: `apps/cli/k-msg.config.example.json`

Schema URLs:

- Latest: `https://raw.githubusercontent.com/k-otp/k-msg/main/apps/cli/schemas/k-msg.config.schema.json`
- Versioned (`v1`): `https://raw.githubusercontent.com/k-otp/k-msg/main/apps/cli/schemas/k-msg.config.v1.schema.json`

Initialize config:

```bash
# default: interactive wizard on a TTY, mock-only template in non-interactive shells
k-msg config init

# force a local mock-only starter config
k-msg config init --template mock-only

# force the full multi-provider template
k-msg config init --template full

# add providers incrementally
# interactive TTY: runs prompt-based setup
k-msg config provider add
k-msg config provider add iwinv

# explicit interactive mode requires a TTY
k-msg config init --template interactive
```

### `env:` substitution

Any string value like `"env:NAME"` is replaced with the `NAME` environment variable at runtime.
If the env var is missing/empty, commands that need that provider will fail with exit code `2`.
For a first local smoke test, prefer `k-msg config init --template mock-only`.

### Provider send value guide

When you are unsure which values must be prepared before send, use this checklist:

1. Configure provider credentials with `env:` references.
2. Run `k-msg providers doctor` to verify account/config readiness and read the provider-specific `reason` / `next` checklist lines.
3. For AlimTalk, run `k-msg alimtalk preflight` with the provider/template/channel you will use, then follow any `reason` / `next` guidance before live sends.
4. Send only after preflight passes.

Credential examples:

```bash
# Aligo
export ALIGO_API_KEY="..."
export ALIGO_USER_ID="..."
export ALIGO_SENDER_KEY="..."   # Kakao senderKey
export ALIGO_SENDER="0212345678" # SMS/LMS sender

# IWINV
export IWINV_API_KEY="..."          # AlimTalk key
export IWINV_SMS_API_KEY="..."      # SMS/LMS/MMS key
export IWINV_SMS_AUTH_KEY="..."     # SMS/LMS/MMS secret
export IWINV_SMS_COMPANY_ID="..."   # status/balance context
export IWINV_SENDER_NUMBER="0212345678"

# SOLAPI
export SOLAPI_API_KEY="..."
export SOLAPI_API_SECRET="..."
export SOLAPI_DEFAULT_FROM="0212345678"
export SOLAPI_KAKAO_PF_ID="..."     # Kakao profileId(pfId)
```

Required values by provider/channel:

| Provider | Channel       | Required config keys      | Required send-time values                                                                                                                      | Notes                                                                                                                                                                        |
| -------- | ------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aligo`  | `SMS/LMS/MMS` | `apiKey`, `userId`        | `to`, `text`, sender (`--from` or `aligo.config.sender`)                                                                                       | MMS also needs image input                                                                                                                                                   |
| `aligo`  | `ALIMTALK`    | `apiKey`, `userId`        | `to`, `template-id`, `vars`, senderKey (`--sender-key`/`--channel` alias/`aligo.config.senderKey`), sender (`--from` or `aligo.config.sender`) | `preflight` validates channel/template access; the message is the template body with `vars` filled in by name                                                                |
| `iwinv`  | `SMS/LMS/MMS` | `smsApiKey`, `smsAuthKey` | `to`, `text`, sender (`--from` or `iwinv.config.smsSenderNumber`/`senderNumber`)                                                               | MMS requires image binary input; `apiKey` is only needed for AlimTalk (`config provider add` fills it in by default, so remove it and the `ALIMTALK` route for SMS-only use) |
| `iwinv`  | `ALIMTALK`    | `apiKey`                  | `to`, `template-id`, `vars`                                                                                                                    | `vars` are matched to the template's `#{name}` placeholders by name. If failover/reSend is enabled, sender callback is required (`--from` or sender number in config)        |
| `solapi` | `SMS/LMS/MMS` | `apiKey`, `apiSecret`     | `to`, `text`, sender (`--from` or `solapi.config.defaultFrom`)                                                                                 | MMS also needs image input                                                                                                                                                   |
| `solapi` | `ALIMTALK`    | `apiKey`, `apiSecret`     | `to`, `template-id`, `vars`, profileId/pfId (`--sender-key`/channel alias or `solapi.config.kakaoPfId`)                                        | SOLAPI identifies the channel by pfId; no `plusId` is needed                                                                                                                 |
| `mock`   | all           | none                      | minimal message fields (`to`, `text` or `template-id`/`vars`)                                                                                  | Local test provider                                                                                                                                                          |

### Provider onboarding expectations

CLI readiness checks describe the vendor prerequisite path. They do **not** create or manage a generic channel approval state.

| Provider | Vendor prerequisite path                    | What CLI checks                                                                         | Recommended next command                               |
| -------- | ------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `iwinv`  | Manual console approval                     | config keys, manual evidence record, template probe, sender fallback config             | `k-msg providers doctor` -> `k-msg alimtalk preflight` |
| `aligo`  | API-backed Kakao channel path               | config keys, channel/template capabilities, Kakao list probe, plusId inference guidance | `k-msg providers doctor` -> `k-msg alimtalk preflight` |
| `solapi` | External vendor metadata + explicit binding | config keys, pfId/profileId binding, template probe result when available               | `k-msg providers doctor` -> `k-msg alimtalk preflight` |
| `mock`   | Local fixture only                          | basic capability checks and seed template path                                          | `k-msg providers doctor` -> `k-msg alimtalk preflight` |

## Commands

- `k-msg config init|show|validate` (`init` uses prompt-based setup in interactive TTYs)
- `k-msg config provider add [type]` (interactive TTY uses prompt-based provider setup)
- `k-msg providers list|health|doctor`
- `k-msg sms send [--interactive]`
- `k-msg alimtalk preflight|send [--interactive]`
- `k-msg completions <bash|zsh|fish|powershell>`
- `k-msg send --input <json> | --file <path> | --stdin` (advanced/raw JSON only)
- `k-msg db schema print|generate`
- `k-msg db tracking migrate plan|apply|status|retry`
- `k-msg kakao channel binding list|resolve|set|delete`
- `k-msg kakao channel api categories|list|auth|add`
- `k-msg kakao template list|get|create|update|delete|request`

Template command internals:

- `kakao template *` commands route through `TemplateLifecycleService` from `@k-msg/template`.
- `create/update` validate `name/content/buttons` using `validateTemplatePayload` + `parseTemplateButtons` before provider API calls.

## DB schema generator

Generate canonical SQL DDL and/or Drizzle schema source from the same
`@k-msg/messaging/adapters/cloudflare` schema utilities.

```bash
# Print both drizzle+sql to stdout
k-msg db schema print --dialect postgres

# Print only SQL for queue schema
k-msg db schema print --dialect postgres --target queue --format sql

# Generate both files in cwd
k-msg db schema generate --dialect postgres

# Generate SQL only to a custom path
k-msg db schema generate \
  --dialect mysql \
  --target tracking \
  --format sql \
  --out-dir ./db \
  --sql-file tracking.sql

# The tracking table of a store created with
# { tableName: "otp_tracking", typeStrategy: { timestamp: "date" } }
k-msg db schema print \
  --dialect postgres \
  --target tracking \
  --format sql \
  --tracking-table otp_tracking \
  --timestamp-type date
```

Flags:

- `--dialect <postgres|mysql|sqlite>`: required
- `--target <tracking|queue|both>`: default `both`
- `--format <drizzle|sql|both>`: default `both`
- Pass the options your store or queue uses, so the schema matches it:
  - `--message-id-type <text|uuid|varchar>`, `--id-type <text|varchar>`, `--short-text-type <text|varchar>`, `--timestamp-type <bigint|integer|date>`, `--json-type <auto|text>`: the tracking store's `typeStrategy` (defaults `text`, `text`, `varchar`, `bigint`, `auto`). On MySQL, the primary key and the indexed columns are `VARCHAR` whatever these say, since MySQL cannot index `TEXT`
  - `--tracking-table <name>` (default `kmsg_delivery_tracking`) and `--queue-table <name>` (default `kmsg_jobs`)
  - `--store-raw`: adds the tracking `raw` column, as `storeRaw: true` does (default `false`)
- Not covered by the flags:
  - `columnMap`, `indexNames` and field-crypto (`fieldCryptoSchema`) schemas. For those, build the schema in code with `buildCloudflareSqlSchemaSql()` or `renderDrizzleSchemaSource()` from `@k-msg/messaging/adapters/cloudflare`, passing the store's own options.
  - Index names stay the defaults (`idx_kmsg_delivery_*`, `idx_kmsg_jobs_*`) when a table is renamed. A second table in the same database (or Postgres schema) then skips its `CREATE INDEX IF NOT EXISTS` and gets no indexes, so give it its own `indexNames` in code.
- `generate` only:
  - `--out-dir <path>` default current directory
  - `--drizzle-file <name>` default `kmsg.schema.ts`
  - `--sql-file <name>` default `kmsg.schema.sql`
  - `--force` default `false` (without it, generation fails if file exists)

## Tracking migration orchestrator

Field crypto migration commands are designed for resumable legacy->secure transitions.

```bash
k-msg db tracking migrate plan --sqlite-file ./local.db
k-msg db tracking migrate apply --sqlite-file ./local.db
k-msg db tracking migrate status --sqlite-file ./local.db
k-msg db tracking migrate retry --sqlite-file ./local.db
```

Operational notes:

- state is persisted in DB meta tables plus local snapshots under `.kmsg/migrations`
- `retry` only replays failed chunks; resume a run that stopped on a read error with `apply`
- `apply` and `retry` encrypt with the tracking store's keys from `KMSG_FIELD_CRYPTO_KEYS` and `KMSG_ACTIVE_KID` (see `docs/security/migration-cli-runbook.md`)
- use `status` before changing rollout flags (`compatPlainColumns`)

## Recommended AlimTalk flow

1. Run provider-level diagnostics.
2. Run AlimTalk preflight for the selected provider/channel/template.
3. Run send after preflight passes.

```bash
k-msg providers doctor
k-msg alimtalk preflight --provider iwinv --template-id TPL_001 --channel main
k-msg alimtalk send --provider iwinv --template-id TPL_001 --to 01012345678 --vars '{"name":"Jane"}'
```

Notes:

- For IWINV, Kakao channel onboarding is manual in vendor console. Keep the manual evidence record in config updated.
- For providers with `required_if_no_inference`, preflight fails when `plusId` is missing and inference cannot resolve it.
- `providers doctor` and `alimtalk preflight` print `reason:` and `next:` lines so the failing prerequisite and follow-up action are visible in text mode.

## Send

### SMS

```bash
k-msg sms send --to 01012345678 --text "hello"
```

Interactive prompt flow for missing fields:

```bash
k-msg sms send --interactive
```

`--interactive` is opt-in, requires a TTY, and fills only missing fields. It does not change the raw JSON `k-msg send` contract.

### AlimTalk

Terminology: the CLI uses **Kakao Channel** and **senderKey** (never “profile”).

```bash
k-msg alimtalk send \
  --to 01012345678 \
  --template-id TPL_001 \
  --vars '{"name":"Jane"}' \
  --channel main \
  --plus-id @my_channel
```

Interactive prompt flow for missing fields:

```bash
k-msg alimtalk send --interactive
```

The interactive path prefers Kakao channel aliases first and only asks for manual `senderKey` / `plusId` input when alias/default bindings do not resolve them.

Failover options:

```bash
k-msg alimtalk send \
  --to 01012345678 \
  --template-id TPL_001 \
  --vars '{"name":"Jane"}' \
  --failover true \
  --fallback-channel sms \
  --fallback-content "Fallback SMS text" \
  --fallback-title "Fallback LMS title"
```

When providers return send warnings (for example failover partial/unsupported), CLI prints `WARNING ...` lines in text mode and includes them in `--json` output.

### Preflight

```bash
k-msg alimtalk preflight \
  --provider iwinv \
  --template-id TPL_001 \
  --channel main \
  --sender-key your_sender_key \
  --plus-id @my_channel
```

`preflight` runs onboarding checks (manual/config/capability/api probes) and template lookup before send.
Use it as an explicit readiness gate; `alimtalk send --interactive` does not auto-run preflight for you.

### Advanced JSON send

`k-msg send` is an advanced command for raw `SendInput` JSON (object or array).
For common workflows, prefer `k-msg sms send` and `k-msg alimtalk send`.

```bash
k-msg send --input '{"to":"01012345678","text":"hello"}'
```

Single preview without sending:

```bash
k-msg send --input '{"to":"01012345678","text":"hello"}' --dry-run
```

Batch preview without sending:

```bash
k-msg send --input '[{"to":"01011112222","text":"hello 1"},{"to":"01033334444","text":"hello 2"}]' --dry-run
```

`providers doctor` and `send --dry-run` have different roles:

- `k-msg providers doctor`: provider/account/capability readiness checks
- `k-msg send --dry-run`: request payload preview/validation (no provider send)

Boolean flag semantics (applies to `--json`, `--verbose`, `--dry-run`, `--stdin`, `--failover`, `--force`):

- `--flag` -> `true`
- `--flag true` -> `true`
- `--flag false` -> `false`
- `--no-flag` -> `false`
- Invalid boolean values (for example `--dry-run maybe`) fail with exit code `2`

Resolution precedence for overlapping values is:

- `CLI flag > environment variable > config file > built-in default`

## Kakao Channel

```bash
# config/provider-hint binding management (works for api/manual/none providers)
k-msg kakao channel binding list
k-msg kakao channel binding resolve --channel main
k-msg kakao channel binding set --alias main --provider aligo-main --sender-key SENDER_KEY --plus-id @my_channel
k-msg kakao channel binding delete --alias old-channel

# provider API operations (api-mode providers only, e.g. aligo/mock)
k-msg kakao channel api categories --provider aligo-main
k-msg kakao channel api list --provider aligo-main
k-msg kakao channel api auth --provider aligo-main --plus-id @my_channel --phone 01012345678
k-msg kakao channel api add \
  --provider aligo-main \
  --plus-id @my_channel \
  --auth-num 123456 \
  --phone 01012345678 \
  --category-code 001001001 \
  --save main
```

Legacy notice: `k-msg kakao channel categories|list|auth|add` were removed. The CLI now prints guidance to the new `binding` / `api` command groups.

## Kakao Template (IWINV/Aligo)

Channel scope (Aligo): use `--channel <alias>` or `--sender-key <value>`.

```bash
k-msg kakao template list
k-msg kakao template get --template-id TPL_001
k-msg kakao template create --name "Welcome" --content "Hello #{name}" --channel main
k-msg kakao template update --template-id TPL_001 --name "Updated"
k-msg kakao template delete --template-id TPL_001

# inspection request is provider-dependent (supported by Aligo)
k-msg kakao template request --template-id TPL_001 --channel main
```

## Output / Exit Codes

- `--json`: print machine-readable JSON
- AI environments: JSON output is auto-enabled
  when an agent is detected (`CLAUDECODE`, `CURSOR_AGENT`, `CODEX_CI` /
  `CODEX_SHELL` / `CODEX_THREAD_ID`, `MCP_SERVER_NAME` / `MCP_SESSION_ID` /
  `MCP_TOOL_NAME`)
- Force text output in AI environments with `--json false` (or `--no-json`)
- exit code:
  - `0`: success
  - `2`: input/config error
  - `2`: interactive prompt cancelled (`Ctrl+C`)
  - `3`: provider/network error
  - `4`: unsupported capability (for example, provider does not support `balance`)

## Manual Check Config Example

`k-msg.config.json` can store manual onboarding evidence used by `doctor/preflight`.
These records are notes/evidence for external vendor steps, not a CLI-managed approval state:

```json
{
  "onboarding": {
    "manualChecks": {
      "iwinv": {
        "channel_registered_in_console": {
          "done": true,
          "checkedAt": "2026-02-16T09:00:00+09:00",
          "note": "Approved in IWINV console",
          "evidence": "internal-ticket-1234"
        }
      }
    }
  }
}
```
