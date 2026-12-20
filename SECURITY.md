# Security Policy

## Supported versions

Security fixes go into the latest minor release line and ship as a new patch
or minor release. Older minor lines do not receive backports.

| Package                              | Supported versions          |
| ------------------------------------ | --------------------------- |
| `k-msg` and the `@k-msg/*` libraries | Latest minor version on npm |
| `@k-msg/cli`                         | Latest minor version on npm |

For example, while `0.37` is the latest minor version of the libraries, fixes
are released as `0.37.x` or later, not for `0.36.x`.

## Reporting a vulnerability

Please do not report security vulnerabilities in public issues, pull requests
or discussions.

Report them privately through GitHub's private vulnerability reporting:

1. Open <https://github.com/k-otp/k-msg/security/advisories/new> (the
   **Report a vulnerability** button on the repository's **Security** tab).
2. Describe the issue, the affected packages and versions, and how to
   reproduce it. A minimal proof of concept helps.

Only the maintainers can see the report. We will acknowledge it, keep you
updated in the advisory while we work on a fix, and credit you in the
published advisory unless you prefer otherwise.

## Scope

In scope: the published packages (`k-msg`, `@k-msg/*`, `@k-msg/cli`) and the
code in this repository. Vulnerabilities in a messaging provider's own API or
SDK (for example SOLAPI, IWINV or Aligo) should go to that provider; tell us
too if k-msg should work around them.
