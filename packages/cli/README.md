# dsmith

**Find hardcoded styles, turn them into design tokens, and keep new code (including AI-written code) on your design system.**

[![npm version](https://img.shields.io/npm/v/dsmith.svg)](https://www.npmjs.com/package/dsmith)
[![license: MIT](https://img.shields.io/npm/l/dsmith.svg)](https://github.com/project-hh-org/dsmith/blob/main/LICENSE)
[![node](https://img.shields.io/node/v/dsmith.svg)](https://www.npmjs.com/package/dsmith)
[![M8ven Score](https://m8ven.ai/badge/mcp/project-hh-org/dsmith)](https://m8ven.ai/mcp/project-hh-org/dsmith?s=readme)

Website: https://dsmith.project-hh.com

![dsmith flow: detect and count hardcoded values, draft tokens, hand the rules to AI agents through AGENTS.md, and block new hardcoded values in CI](https://raw.githubusercontent.com/project-hh-org/dsmith/main/docs/assets/dsmith-flow-en.gif)

dsmith is a CLI for codebases that already ship. It reads your repository, measures how many colors, spacing, radius and font-size values are hardcoded, drafts design tokens from what it finds, rewrites those values as token references, and blocks new hardcoded values in CI. It also gives AI coding agents the rules and lookups they need to use your tokens and components instead of inventing new ones.

```sh
npx dsmith audit
```

No install, no account, no configuration. Everything runs locally.

## Why dsmith

- **Starts from your real code.** Tokens are drafted from the values your product already uses, not from a blank template.
- **Safe by default.** Every writing command has a plan-only mode. `migrate` changes nothing until you pass `--apply`, works on a new branch, and can be reverted.
- **One rule engine everywhere.** `migrate`, the ESLint plugin, the CI check and the MCP server all use the same matching logic, so what one fixes the others don't flag.
- **Built for AI agents.** One section in `AGENTS.md` tells Claude Code, Codex, Cursor or Gemini which tokens and components to use. In our benchmark it raised token usage in agent-written UI from 4.8% to 96.5% ([details](#results)).

## Quick start

```sh
npx dsmith detect     # styling setup, existing design system, starting state
npx dsmith audit      # hardcoded values, duplicate components, token candidates
npx dsmith init       # draft tokens (W3C JSON, CSS variables, TS) and component scaffolds
npx dsmith ai         # component catalog + design-system rules in AGENTS.md
npx dsmith migrate    # plan the rewrite to tokens (add --apply --branch <name> to apply)
npx dsmith guard init --ci github   # ESLint rules + a GitHub Actions check for new hardcoding
```

Reports go to `.dsmith/reports/`. Add `--json` to any command for machine-readable output, and `--dry-run` to see what a writing command would change.

## Commands

| Command | What it does | Writes |
| --- | --- | --- |
| `detect` | Identifies styling methods, an existing design system and the repo's starting state | `.dsmith/detect.json` |
| `audit` | Counts hardcoded values, finds duplicate or locally redefined components, proposes token candidates | `.dsmith/reports/audit-<date>.md` |
| `decide` | Shows a decision card for each duplicate component or near-identical color group and records your choice | `.dsmith/decisions.json` |
| `init` | Drafts a design system from the audit: tokens in three formats, component scaffolds, coverage | `design-system/` |
| `ai` | Builds a component catalog and updates the design-system section of `AGENTS.md` | `.dsmith/catalog.json`, `AGENTS.md` |
| `install` | Sets up your AI tools: `AGENTS.md` by default, `--skills` for slash commands, `--mcp` for the MCP server | Tool config files |
| `migrate` | Replaces hardcoded values with token references and decided duplicates with design-system components | Source files, on a new branch |
| `guard` | Adds ESLint rules and a pull-request check that fail on new hardcoded values | `eslint.config.*`, workflow, `.dsmith/guard.json` |
| `mcp` | Runs the MCP server over stdio. Your AI tool starts it | Nothing |

## Supported styling

| Styling | What dsmith reads |
| --- | --- |
| Tailwind CSS (v3, v4) | Utility classes in `className`, including arbitrary values |
| CSS and SCSS | Declarations in `.css` and `.scss` files |
| Inline styles | JSX `style={{ … }}` objects |
| styled-components | Tagged templates and object styles |
| Emotion | `css`, `@emotion/styled` and the JSX `css` prop |
| MUI | `sx={{ … }}` objects, including responsive values and theme paths |
| React Native | `StyleSheet.create`, style props, `Platform.select`, Reanimated animated styles |
| JS theme objects | `export const colors = { … }` modules are read as tokens, on web and React Native |

CSS Modules are detected and reported but not analyzed yet.

## AI coding agents

```sh
npx dsmith install                 # AGENTS.md design-system section (recommended)
npx dsmith install --mcp           # + MCP server
npx dsmith install --mcp --skills  # + slash commands (/ds, /ds-check, /ds-migrate, …)
```

`install` detects Claude Code, Codex, Cursor and Gemini CLI and writes each tool's own format. It only touches its own marked blocks, never overwrites files you edited without `--force`, and a second run changes nothing.

### MCP server

Six read-only tools: `resolve_token`, `lint_snippet`, `search_component`, `get_component`, `explain_decision` and `list_decisions`. Each declares all four MCP tool hints. Responses are capped at about 1,500 tokens.

```json
{
  "mcpServers": {
    "dsmith": { "command": "npx", "args": ["-y", "dsmith", "mcp"] }
  }
}
```

## Results

On a sample app that already had design tokens and components, Claude Code (Sonnet) built UI from the same 12 prompts, 3 times each: once as a baseline and once after `npx dsmith install`. The generated code was scored for token usage.

| | Baseline | With `dsmith install` |
| --- | --- | --- |
| Token usage, average per prompt (dsmith scorer) | 4.8% | 96.5% |
| Token usage, average per prompt (independent scorer) | 2.5% | 87.5% |
| Components used from outside the design system | 17 | 0 |
| Type errors | 0 | 0 |

The difference in token usage is +91.8 points (95% CI +85.9 to +97.0). This is one model, one agent and one repository, and the UI was not rendered. Methods and limits are in the [benchmark report](https://github.com/project-hh-org/dsmith/blob/main/benchmarks/results/2026-11-08-legacy-demo-final.md).

## Output language

Messages are in English by default. Use `--lang ko` for Korean, or set `DSMITH_LANG=ko` or `"lang": "ko"` in `.dsmith/config.json`. Without any of these, dsmith follows the system locale. Generated files are always in English.

## Requirements

- Node.js 20 or later
- git 2.23 or later for `migrate --branch` and `guard --ci`
- ESLint flat config for the ESLint rules (`guard --ci` works without ESLint)

## Privacy and security

dsmith collects nothing: no telemetry, analytics or accounts. It reads and writes only inside the repository you run it in, and the MCP server makes no network requests. See the [privacy policy](https://dsmith.project-hh.com/privacy.html) and [security policy](https://github.com/project-hh-org/dsmith/blob/main/SECURITY.md).

## Links

- [Website](https://dsmith.project-hh.com)
- [Full documentation](https://github.com/project-hh-org/dsmith#readme)
- [Changelog](https://github.com/project-hh-org/dsmith/blob/main/packages/cli/CHANGELOG.md)
- [Issues](https://github.com/project-hh-org/dsmith/issues)

## License

MIT © Dahee Hwang
