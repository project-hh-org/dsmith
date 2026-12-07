# Privacy policy

Last updated: 2026-12-08

This policy covers the `dsmith` CLI, the dsmith MCP server (`dsmith mcp`, `@dsmith-dev/mcp-server`) and the other `@dsmith-dev/*` packages, published by project-hh.com.

The published version of this policy is at https://s3.ap-northeast-2.amazonaws.com/dsmith.project-hh.com/privacy.html.

## What we collect

Nothing. dsmith has no telemetry, analytics, crash reporting, accounts or API keys. It does not send your code, file names, analysis results or usage data to us or to anyone else.

## What dsmith does on your computer

- It runs locally and reads the files of the repository you point it at, to find hardcoded style values and components.
- It writes its results inside that repository: `.dsmith/` (analysis cache, reports, decisions) and, only for commands that are meant to write, files such as `design-system/`, `AGENTS.md`, `.mcp.json` or ESLint settings. `--dry-run` writes nothing.
- It runs the local `git` command read-only (history and status) to explain decisions, and `migrate` can create a branch and commit in your repository when you confirm it.
- The MCP server talks to your AI tool over stdio only. It opens no network ports and makes no network requests. Its six tools are read-only.

## Third parties

Installing dsmith with `npx` or a package manager downloads it from the npm registry, under npm's own terms and privacy policy. When you connect the MCP server to an AI tool, what that tool sends to its model provider is governed by that tool's policy, not this one.

## Contact

Questions: dahee@project-hh.com. Security reports: see [SECURITY.md](SECURITY.md).
