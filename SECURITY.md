# Security policy

## Supported versions

Only the latest published `0.x` minor of `dsmith` and `@dsmith-dev/*` receives security fixes.

## Reporting a vulnerability

Please do not open a public issue. Report it privately through GitHub's [private vulnerability reporting](https://github.com/project-hh-org/dsmith/security/advisories/new) for this repository, or email dahee@project-hh.com.

Include the affected package and version, steps to reproduce, and the impact you expect. You should get a first answer within 7 days.

## Scope

- The MCP server (`dsmith mcp`, `@dsmith-dev/mcp-server`) exposes read-only tools only. It does not write or delete source files, open network connections, or read credentials. A tool that does any of these is a vulnerability.
- `dsmith migrate`, `init`, `install` and `guard` write files in the repository you run them in, by design. `--dry-run` writes nothing.
- Dev-only dependencies (test and build tools) are not shipped to users, but we still update them when advisories are published.
