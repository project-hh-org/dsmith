<div align="center">

# dsmith

**A CLI that keeps AI on your design system.** It finds hardcoded colors, spacing, radius and font sizes, turns them into design tokens, and stops AI agents and CI from adding new hardcoded values.

[![npm](https://img.shields.io/npm/v/dsmith?label=npm&color=cb3837)](https://www.npmjs.com/package/dsmith)
[![npm downloads](https://img.shields.io/npm/dm/dsmith?color=cb3837)](https://www.npmjs.com/package/dsmith)
[![CI](https://github.com/project-hh-org/dsmith/actions/workflows/ci.yml/badge.svg)](https://github.com/project-hh-org/dsmith/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Node](https://img.shields.io/node/v/dsmith)](https://www.npmjs.com/package/dsmith)
<br>
[![M8ven Score](https://m8ven.ai/badge/mcp/project-hh-org/dsmith)](https://m8ven.ai/mcp/project-hh-org/dsmith?s=readme)
[![Agensi skill](https://img.shields.io/badge/Agensi-skill%20·%20free-6d28d9)](https://agensi.io/skills/dsmith-keep-ai-agents-on-your-design-system)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.project--hh--org%2Fdsmith-000000)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.project-hh-org/dsmith)

[Website](https://dsmith.project-hh.com) · [npm](https://www.npmjs.com/package/dsmith) · [Agensi](https://agensi.io/skills/dsmith-keep-ai-agents-on-your-design-system) · [M8ven](https://m8ven.ai/mcp/project-hh-org/dsmith) · [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.project-hh-org/dsmith) · [Glama](https://glama.ai/mcp/servers/@project-hh-org/dsmith) · [Privacy policy](https://dsmith.project-hh.com/privacy.html)

</div>

![dsmith flow: detect and count hardcoded values in existing code, draft tokens, hand the rules to AI agents through AGENTS.md, and block new hardcoded values in CI](docs/assets/dsmith-flow-en.gif)

<sub>File names and code in the animation are examples. Source animation: [docs/assets/dsmith-flow-en.html](docs/assets/dsmith-flow-en.html)</sub>

## Quick start

Run the published package with no install (Node 20 or later).

```
npx dsmith audit      # diagnose hardcoded values → .dsmith/reports/
npx dsmith init       # draft tokens (W3C JSON, CSS variables, TS constants)
npx dsmith install    # write design-system rules into AGENTS.md → AI agents use your tokens
npx dsmith migrate    # plan hardcoded → token replacements (--apply to apply)
npx dsmith guard init --ci github   # block new hardcoded values in pull requests
```

`pnpm dlx dsmith …` works too. With the default `install` alone, the share of AI-written style values that used tokens went from 4.8% to 96.5% on the same prompts ([benchmarks](#benchmarks)).

## Where to find dsmith

| Channel | What | Link |
| --- | --- | --- |
| npm | The `dsmith` CLI and `@dsmith-dev/*` packages (ESLint plugin, MCP server, core and more) | [npmjs.com/package/dsmith](https://www.npmjs.com/package/dsmith) · [@dsmith-dev/eslint-plugin](https://www.npmjs.com/package/@dsmith-dev/eslint-plugin) |
| Agensi | Free skill on the AI agent skill marketplace: a procedure that keeps agents on your design system | [dsmith: keep AI agents on your design system](https://agensi.io/skills/dsmith-keep-ai-agents-on-your-design-system) |
| M8ven | MCP server Trust Index listing; the badge above shows the current grade | [m8ven.ai/mcp/project-hh-org/dsmith](https://m8ven.ai/mcp/project-hh-org/dsmith) |
| Official MCP Registry | Listed as `io.github.project-hh-org/dsmith`, published automatically on every release | [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.project-hh-org/dsmith) |
| Glama | MCP server directory listing | [glama.ai/mcp/servers/@project-hh-org/dsmith](https://glama.ai/mcp/servers/@project-hh-org/dsmith) |
| MCP | A stdio server (6 tools) registered in Claude Code, Codex, Cursor or Gemini CLI with `npx dsmith install --mcp` | [AI tool integration](#ai-tool-integration) |
| Website | Product page (English and Korean) | [dsmith.project-hh.com](https://dsmith.project-hh.com) |

## Commands

The name: dsmith (DS + smith, a tool that forges and refines design systems). It takes a codebase that already ships and walks its design system (DS) from diagnosis to generation, cleanup, operation and AI integration.

```
detect    # read the repo: styling approach, whether a DS exists, starting state → .dsmith/detect.json
audit     # hardcoded value distribution, duplicate components, token candidates → .dsmith/reports/audit-<date>.md
install   # ensure the DS section in AGENTS.md (default); --skills adds slash commands (/ds …), --mcp registers the MCP server → .dsmith/install.json
mcp       # MCP server (stdio); your AI tool starts it, you never run it by hand
decide    # view decision cards for duplicate and locally redefined components (--list/--explain), record a choice (--item/--choose) → .dsmith/decisions.json
init      # draft a DS from the audit: W3C token files, CSS variables, TS constants, component scaffolds, coverage → design-system/
ai        # build a component catalog from the DS and update the DS section of AGENTS.md → .dsmith/catalog.json
migrate   # replace hardcoded values with token references and decided duplicates with DS components (plan only by default) → .dsmith/migrations/
guard     # ESLint rules and PR diff checks so hardcoded values don't grow back → .dsmith/guard.json
```

> **Status:** implemented: `detect`, `audit`, `install`, `mcp`, `decide`, `init`, `ai`, `migrate`, `guard`. Planned: `usage` (usage dashboard). See the [design spec](docs/superpowers/specs/2026-10-31-ds-cli-design.md).

**Output language.** Messages are in English by default. Add `--lang ko` for Korean, or set it once with the `DSMITH_LANG` environment variable or `"lang": "ko"` in `.dsmith/config.json`. Without any of these, dsmith follows the system locale. Files dsmith writes into the repo (tokens, scaffolds, AGENTS.md sections) are always in English.

When developing this repo, run the built binary directly. Releases happen automatically through GitHub Actions when the release PR (`chore: 버전 올림`) is merged; the procedure is in [docs/release.md](docs/release.md).

```
pnpm install && pnpm -r build
node packages/cli/dist/bin.js detect --root <repo>
node packages/cli/dist/bin.js audit --root <repo>
```

## Drafting a DS (init · ai)

`audit → decide → init → ai`. A repo with no DS (state 0) gets a draft from `init`; a repo with a DS (states 1 and 2) only needs `ai` to build the catalog.

| Output | Location | Contents |
| --- | --- | --- |
| Token files | `design-system/tokens.{json,css,ts}` | `json` is W3C Design Tokens 2025.10, `css` is `:root` CSS variables, `ts` is TS constants. All three hold the same number of tokens |
| Component scaffolds | `design-system/components/<Name>.tsx` | New files only. Covers decided items (or, with `--all`, the top `--top` recommendations) |
| Component catalog | `.dsmith/catalog.json` | Components, props (including allowed values), deprecations and tokens read from a local DS directory, an npm package's `.d.ts`, or `init` output |
| AI rules | `<!-- dsmith:ds:start -->` … `<!-- dsmith:ds:end -->` in `AGENTS.md` | DS location, common components, deprecations, token files, MCP tool hints. Other lines are left alone |

```
npx dsmith init --dry-run    # show files to write, diffs, token count and coverage only
npx dsmith init --all        # scaffold the recommendations without decisions (top --top, default 10)
npx dsmith ai                # catalog and the DS section of AGENTS.md
```

- Coverage is the share of hardcoded values that can be replaced by a token, equal to the number of `migrate` candidates. The summary splits it into identical/exact (the `migrate` default) and close (`--close` only). If nothing imports the written `tokens.css`, it says so. Color and font-size tokens are generated straight from the hardcoded values, so coverage in practice reflects spacing and radius.
- Write rules: token files edited by a person are not overwritten without `--force`. Scaffolds are never overwritten, even with `--force`. `--dry-run` writes nothing, `.dsmith/` included. A second run changes nothing.
- An npm-package DS (for example `@mui/material`) needs `node_modules` installed to read its `.d.ts`. Without it, `ai` tells you so.
- The MCP server reads `.dsmith/catalog.json` first when it exists: `get_component` answers with `source: "catalog"` (props, allowed values, deprecations, usage examples), `search_component` also finds DS components that aren't used yet, and `resolve_token` returns catalog tokens with `source: "catalog"`. Without a catalog it answers from the usage index as before.
- Claude Code does not read `AGENTS.md` when `CLAUDE.md` exists. Add a line `@AGENTS.md` to `CLAUDE.md` (`ai` tells you when it's needed).

### Correcting detection (`overrides`)

If detection is wrong, add `overrides` to `<repo>/.dsmith/detect.json`. They survive re-detection and are applied on top of the new result (`state`, `activeExtractors`, `ds`, `exclude`).

```json
{
  "overrides": { "state": 2, "exclude": ["legacy/**"] }
}
```

### Excluding paths (`--exclude`, `overrides.exclude`)

Excluded by default: `node_modules`, `dist`, `.next`, `build`, `coverage`, `.dsmith`, minified stylesheets (`*.min.css`, `*.min.scss`), `vendor/`. `public/` is not excluded by default because some apps keep hand-written CSS there. Pass more paths with `--exclude <glob...>` on `detect` or `audit` (repeatable, this run only) or with `overrides.exclude` (saved); both add to the defaults rather than replacing them.

```
node packages/cli/dist/bin.js audit --root <repo> --exclude "public/**" "legacy/**"
```

## Applying and defending (migrate · guard)

After `init` and `ai`, `migrate` moves existing hardcoded values to tokens and `guard` keeps them from coming back. The order is `… → ai → migrate → guard`.

### migrate

```
npx dsmith migrate                                   # plan only; writes no files (including .dsmith)
npx dsmith migrate --apply --branch ds/migrate-tokens # apply on a new branch as one commit
npx dsmith migrate --revert <id>                     # revert from the record
npx dsmith migrate --list                            # list migration records
npx dsmith migrate --rename-prefix [--apply]         # rename old-style token names (--color-*) to the --ds- prefix: plan → apply, revert with --revert
```

- Candidates follow the same rules as `init` coverage. Candidates = planned + skipped (by reason) + out of scope + close excluded, and the output shows that equation. Values with no nearby token (far values) and dynamic values are counted separately as "out of range", not as candidates. Human output, `--json` and `.dsmith/reports/migrate-<date>.md` show the same numbers.
- By default only identical and exact matches are replaced. Close matches (within ±2px or the color ΔE threshold) are only counted, and included with `--close`, because the rendered value can change.
- Skipped: translucent colors, shorthand properties with several values, negative values and zero, SCSS variables, values that can't become a token reference, non-UTF-8 files. Reasons appear in the plan output and in `plan.skipped` in `--json`. Narrow the scope with `--files <glob>`, `--category <color|spacing|radius|font-size>`, `--only <tokens|components>`.
- Decided duplicate components (`decide`) get their imports moved to the DS. When prop names or values differ, give a mapping with `decide --map <from>:<to>` (`prop=value:prop=value` when values change too); without one, or for dynamic values, that usage is held back (`mapping-missing`). When the target component's props can't be read (for example, its npm package isn't installed), calls using props other than `children`, `className`, `style`, `key`, `ref`, `id`, `data-*` and `aria-*` are held back as `target-props-unknown`. Local definitions are not deleted, only annotated.
- The `var(--…)` references that migrate writes only resolve if `design-system/tokens.css` from `init` is loaded globally. If nothing imports it, the plan and apply output and the report say so (`plan.tokens.loaded`); importing it from a global entry such as `app/layout.tsx`, `src/main.tsx` or `globals.css` clears the notice. It only warns and never blocks applying. `init` shows the same notice.
- Tailwind: `init` also writes a preset (v3 `tailwind.preset.*`, v4 `@theme` CSS). If it's wired into the Tailwind config, values become class names (`bg-ds-blue-400`); if not, arbitrary values (`bg-[color:var(--ds-color-blue-400)]`), and it tells you so.
- Every file is re-parsed and re-extracted to verify; a file that fails is not written. Hashes are compared right before writing, and files that changed after planning are skipped. If files changed after the audit, `plan.stale` says so and asks you to audit again.
- `--branch` needs git 2.23 or later, a git author (`user.name`, `user.email`), no uncommitted changes, target files not matched by `.gitignore`, and a branch name that doesn't exist yet. If the token files the replaced `var()` and presets point to (`plan.tokens.files`), or a wired preset file, are uncommitted or modified, it stops with an error before writing (commit them first, or include them in the same commit with `--with-tokens`; `.dsmith/` is always excluded). The result is one of three: committed / left uncommitted because some files failed (it prints the revert command) / branch discarded because nothing applied. It never pushes or opens a PR.
- Exit code 1: files rolled back, files changed after planning, write failures, or a partial `--revert` (files modified after applying are skipped).
- Token names: CSS variables from a new `init` use the `--ds-` prefix (`--ds-color-blue-400`), so they don't collide with Tailwind 4's default theme variables (`--color-*`, `--text-*`, `--radius-*`). Repos that already ran `init` keep their names (old style, with a warning on Tailwind 4). To move off the old style, `dsmith migrate --rename-prefix` changes the `var()` references in code and the token files together (revertible).

### guard

```
npx dsmith guard init --ci github            # snapshot, ESLint config, GitHub Actions workflow
npx dsmith guard --ci --base origin/main     # check only what the PR introduced
```

- `guard init` writes `.dsmith/guard.json` (a snapshot of tokens, DS components and policy) and inserts a `configs.recommended` block from `@dsmith-dev/eslint-plugin` into `eslint.config.*`. With `--ci github` it also writes `.github/workflows/dsmith-guard.yml` (permissions `contents: read`, `pull-requests: write`, `fetch-depth: 0`). Blocks edited by a person are not overwritten without `--force`. Commit `.dsmith/guard.json`.
- When it can't edit the ESLint config, it gives the reason and code to paste (`snippet`): `legacy` (eslintrc; only flat config is supported), `unsupported-shape`, `needs-ts-parser` (TS files but no TS parser in the config), `not-eslint` (biome, oxlint), `no-config`. `guard --ci` still works in these cases.
- The ESLint rules (`dsmith/no-hardcoded-style`, `prefer-ds-component`, `no-deprecated-component`) only check JS/TS files; `guard --ci` checks CSS and SCSS. If `.dsmith/guard.json` is missing or broken, the rules pass silently. With `eslint --cache`, run once without the cache after changing `guard.json` (`packages/eslint-plugin/README.md`).
- `guard --ci --base <ref>` counts only new hardcoded values, non-DS components and deprecated components in files changed since the merge-base. Renamed files are compared with their old path, and subdirectory `--root` and monorepos work. Policy (allow lists, `failOn`) is read from the merge-base's `guard.json`, not from the PR. Exit code 1 when new hardcoded or deprecated usage passes the policy threshold.
- `--comment` finds a single PR comment by its marker and updates it. Without a token, or on a fork PR returning 403, it only warns and keeps the exit code. If token files changed after `guard init`, `staleSnapshot` lists their names; new token files not in the snapshot show as `+<file>`.

### One rule engine

The rules `migrate` uses to pick candidates, what the ESLint plugin reports, what `guard --ci` counts and what MCP `lint_snippet` answers all come from the same functions in `@dsmith-dev/core` (`evaluateFile`, `bestReplacement`). When several tokens share a value (a theme's `white`, `surface` and `textInverse` all being `#ffffff`), it picks a name that fits the property's role: background colors prefer names with `bg`, `background`, `surface`…, text colors `text`, `fg`, `on`…, border colors `border`, `outline`, `divider`…; then tokens with no role word, then tokens named for another role, then file order. Names starting with `on`, like `onSurface`, count as text. React Native `shadowColor` and `tintColor` are classed with `color`, so they can pick text-role names. As a result, what migrate replaced is not counted as new by guard, and what ESLint reports is counted by guard at the same place with the same value. `packages/cli/test/e2e-migrate-guard.test.ts` runs `init → migrate → guard` end to end on `examples/legacy-demo` to lock this in.

Showcase: [docs/showcase/legacy-demo.md](docs/showcase/legacy-demo.md)

## Benchmarks

`benchmarks/` (a private workspace, not published) runs the same 12 UI-generation prompts through the same agent under two conditions and scores the files it writes with the rule engine above (`evaluateFile`).

<!-- bench:line -->
**Current default install (2026-11-08, 12 prompts × 3 repeats, claude -p, same build):** mean token usage went from 4.8% at baseline to 96.5% with `install` (default, AGENTS.md DS section only), a difference of +91.8 points (95% CI [+85.9, +97.0]). `install --mcp --skills` scored 88.3% (−8.2 points against the default, 95% CI [−19.5, +0.3], not significant). Non-DS components per repeat went from 17 to 0, the independent scorer from 2.5% to 87.5%, and type errors stayed at 0. See [benchmarks/results/2026-11-08-legacy-demo-final.md](benchmarks/results/2026-11-08-legacy-demo-final.md). The two paragraphs below are the earlier measurements that led here: they showed that MCP and slash commands reduced the AGENTS.md effect, so the `install` default became AGENTS.md only and the MCP and command wording was revised.

Benchmark (12 prompts × 2 conditions × 3 repeats, claude -p, 2026-11-07): mean token usage 5.9% → 69.4% (+63.5 points, 95% CI [+42.0, +82.6], sign test p=0.0117), non-DS components per repeat 6.0 → 0.0 (prompt-level sign test n=5, p=0.0625), independent scorer mean usage 3.0% → 64.7% (+61.8 points, 95% CI [+42.7, +78.5], sign test p=0.0020), type errors 0 → 0. See [benchmarks/results/2026-11-07-legacy-demo-k3.md](benchmarks/results/2026-11-07-legacy-demo-k3.md). Nothing was rendered, and this is one model and one repo (see the report for limits).

Separating MCP and AGENTS.md (12 prompts × 3 repeats, claude -p, 2026-11-07 and 08): mean token usage was 5.9% at baseline, 90.5% with the AGENTS.md section only, 18.7% with MCP only, and 69.4% with both (plus slash commands). See [benchmarks/results/2026-11-08-legacy-demo-2x2.md](benchmarks/results/2026-11-08-legacy-demo-2x2.md). Measured again on the same day, "both" still scored below the AGENTS.md section alone (61.9%, −28.7 points, 95% CI [−48.2, −11.1], lower on 10 of 11 prompts, sign test p=0.0117; independent scorer −21.8 points). See [benchmarks/results/2026-11-08-legacy-demo-sameday.md](benchmarks/results/2026-11-08-legacy-demo-sameday.md). Most of the effect comes from the AGENTS.md section, and adding the MCP server and slash commands reduces it. Splitting them with a same-day condition without slash commands (AGENTS.md + MCP), the MCP server costs −12.5 points (90.5% → 78.0%, 95% CI [−21.6, −4.3]) and slash commands another −16.1 points (78.0% → 61.9%, bootstrap CI [−31.9, −3.0], t interval [−33.6, +1.3]); the independent scorer points the same way (−10.2, −11.6 points). Most of the lost share went to Tailwind default-scale classes (30 → 69 → 94).

- `baseline`: no dsmith. A copy of the same base after `audit → init --all`, with only `.dsmith/`, the AGENTS.md DS section, MCP and slash commands removed
- `dsmith`: the same base after `install --mcp --skills` and `ai` (every surface; `install` defaults to AGENTS.md only, so both flags are given)
- Both conditions have the `design-system/` (tokens, preset, Badge scaffold) written by `init --all`. That is intended: the only differences between them are the AGENTS.md DS section, `.mcp.json`, `.dsmith/` and `.claude/skills`.
- There are also 2×2 conditions to separate AGENTS.md and MCP (`--conditions agents-only,mcp-only`). What each condition contains (every other file is identical):

  | Condition | AGENTS.md DS section | `.mcp.json` | `.claude/skills` | `.dsmith/` |
  | --- | --- | --- | --- | --- |
  | `baseline` | no | no | no | no |
  | `agents-only` | yes | no | no | yes |
  | `mcp-only` | no | yes | no | yes |
  | `agents-mcp` | yes | yes | no | yes |
  | `dsmith` | yes | yes | yes | yes |

  `.claude/skills` exists only in `dsmith`, so differences between `dsmith` and the single-surface conditions include the skills (`agents-mcp` isolates the slash commands' share). The agent command is the same for every condition, and conditions run on different days are merged with `pnpm bench:report --in a.json --in b.json --out …` (only when the snapshot, prompts and agent command match, and the fingerprints of the AGENTS.md section and MCP tool descriptions in the condition copies match; old results without fingerprints only merge with each other). Details in [benchmarks/README.md](benchmarks/README.md).
- Both conditions run with the same base, the same scoring criteria (token, DS component and policy snapshot), the same agent command and the same environment variables. Prompts go through stdin, so any agent command that reads its prompt from stdin, such as `codex exec`, can be used (only `claude -p` was measured).

### Running

```
pnpm -r build
pnpm bench --repo legacy-demo --agent "claude -p --output-format stream-json --verbose --model sonnet --max-turns 20 --max-budget-usd 0.5 --permission-mode acceptEdits --allowedTools mcp__dsmith --setting-sources project --no-session-persistence"
pnpm bench --repo legacy-demo --repeat 3 --dry-run                # print the plan and estimated cost (72 runs × ~$0.075 ≈ $5.4) only; for a real run pass --agent "…" --repeat 3
pnpm bench --repo legacy-demo --conditions agents-only,mcp-only --repeat 3 --dry-run   # the other two 2×2 conditions: 72 runs, plan only
pnpm bench:replay                                                # score pre-recorded outputs only (no network, no agent)
pnpm bench:report --in benchmarks/results/<date>-legacy-demo.json   # result JSON → markdown report + README line
```

Run commands from the repo root. `--` is optional, and relative paths (`--out`, `--record`, `--replay`, `--in`) are relative to the folder you run from. Past `--max-total-usd` or `--max-failures` (defaults scale with the run count: 24 runs $8 and 6, 72 runs $9 and 9), no new runs start; the partial result is saved with `status: "aborted"` and the exit code is 1. The result JSON is updated after every run.

Runs happen in a temporary copy under `os.tmpdir()`, not in the original repo, and the scoring code (`benchmarks/`) is not copied in. The agent gets a cleaned environment with no `CLAUDE*` variables and a PATH without monorepo paths. If the agent's output shows a scoring-code path, that run is marked `harnessPathSeen` and the report warns about it. Result JSON, reports and outputs stay in `benchmarks/results/`, and re-scoring the outputs with `--replay` gives the same numbers. Reports also count MCP tool calls and permission denials in the dsmith condition. Options and folder layout: [benchmarks/README.md](benchmarks/README.md).

### React Native and private apps

**Measured (2026-11-08, private Expo app, 12 RN prompts × 3 repeats, claude -p, default `install` = AGENTS.md DS section only):** the app already uses its JS theme well, so token usage is high even without dsmith: mean 92.8% → 100.0% (+7.2 points, 95% bootstrap CI [+1.8, +14.2], t interval [−0.1, +14.5]), hardcoded 22 → 0, DS component use 98 → 114, independent scorer 84.6% → 97.7% (+13.1 points, CI [+5.4, +21.5]). See [benchmarks/results/2026-11-08-knowing-saju-k3.md](benchmarks/results/2026-11-08-knowing-saju-k3.md) (redacted to numbers only). The effect is smaller than on the legacy web demo (+91.8 points) because the starting point is already high. The harness type check (without dependency types) found many errors in both conditions (60 and 47), a limit of checking RN props without dependencies. Re-checking the same 72 outputs on a copy with dependencies installed (0 errors before the agent's edits) gives 2 and 3 errors, with 34/36 and 33/36 runs error-free; all 5 are the same error (TS2551) from one prompt using `StyleSheet.absoluteFillObject`, which the latest RN types no longer have. dsmith's guidance did not add type errors ([re-check record](benchmarks/results/2026-11-09-knowing-saju-typecheck.md)).

- `--repo rn-app` is a synthetic Expo app in this repo (`fixtures/rn-app`). It uses 12 RN prompts (`benchmarks/prompts-rn`, all starting with `이 앱 스타일로 ` ("in this app's style"): settings rows, confirmation sheet, badge, toast, settings/detail/search screens and more). `pnpm bench:replay` also scores this repo's synthetic outputs (`benchmarks/replay/rn-app`), locking the RN path (JS theme reference resolution, the independent scorer's `themeRef`) in CI.
- `--repo knowing-saju` is a private app outside this repo. Its location is given only with `--repo-path <dir>` (or the `DSMITH_BENCH_REPO_PATH` environment variable) and never committed. The app is only used as a temporary copy without `.env*`, `ios/`, `android/`, `node_modules/`, signing keys, `google-services.json` and similar; `--out` and `--record` (agent runs) are required and must be outside the monorepo.
- Raw results from the private app (which contain file names, token names and diagnostic messages) are not committed. What is committed is the numbers-only report and summary from `pnpm bench:report --redact --in <result.json> --out <redacted.md> --summary-json <summary.json>`. The redacted report holds only prompt ids, files (from the public prompts) and numbers: no app paths, changed file names, token names, code or finding messages. Details in "React Native benchmark" in [benchmarks/README.md](benchmarks/README.md).

### Metrics

- Token compliance = `token / (token + hardcoded)`: the share of style values the agent newly wrote that point to a token. Reports and README lines show numerator and denominator, like `12.5% (1/8)`. Tailwind default-scale classes (`p-4`, `bg-blue-100`) are left out of the denominator and counted on their own row. classNames held in variables or constants count only as dynamic and are not in the denominator
- Token usage = `token / (token + hardcoded + Tailwind default scale)`
- `knownToken`: tokens that actually point to a token name or preset key in the base (invented variables like `var(--made-up)` excluded)
- Non-DS components: the number of `prefer-ds-component` findings. DS component use, deprecated use, parse failures and missing expected files are counted too
- Only new usage in changed files counts (modified files are compared without their original values, the same way as `guard --ci`)
- Independent usage = `defined var references / (defined var + undefined var + color literals + px/rem length literals + Tailwind default palette and scale)`: from a separate scorer that shares no code with the dsmith engine. For React Native repos, `JS theme references` (member expressions and spreads such as `colors.surface` imported from a local object module) are added to both numerator and denominator. `typeErrors` is the number of syntax and semantic diagnostics in changed files (without dependency types)

### What we don't claim

- 12 prompts is a small sample. Agent output is nondeterministic, so `--repeat k` puts per-prompt, per-condition means and min–max, plus paired prompt-level comparisons (sign test, 95% bootstrap CI of the mean difference), in the report. A single-repeat result only says "this is what happened in this run". The README line above is a paired comparison over 3 repeats and 12 prompts. Each of the 4 metrics was tested separately with no multiple-comparison correction (with Bonferroni ×4, token usage p=0.047).
- There are two scorers. The main score is dsmith's own rule engine, and the agent in the `dsmith` condition can use the same engine (`lint_snippet`), so it measures how much dsmith helps agents meet that same standard. To offset this, an independent scorer that uses no dsmith code (`benchmarks/src/independent/`) recounts color and length literals, Tailwind default scale, defined and undefined `var(--x)` and component imports in the same outputs, and the report states how often the two scores agree in direction. The independent scorer is still a heuristic by the same author, not a third-party evaluation.
- Changed files are checked with the TypeScript compiler, but the copy has no `node_modules`, so only syntax and semantics are checked, without external package types (react and others). Misuse of external APIs and typos in JSX intrinsic element attributes aren't caught. Token definitions are checked by counting undefined `var()` references, but nothing is rendered, so whether the screen looks right and whether `tokens.css` actually loads are not measured.
- One model (`sonnet`), one agent (`claude -p`), one repo (legacy-demo). The `dsmith` condition's improvement was not separated into the AGENTS.md DS section, `.mcp.json` (MCP tools), `.dsmith/` and `.claude/skills` (only MCP call counts are in the report).
- The outputs `bench:replay` uses are synthetic. Those numbers validate the scoring pipeline and are not evidence of performance. A report that re-scores real-run outputs with `--replay` shows the source (agent) recorded in the output folder's `meta.json`.

## Supported styling approaches

Only Extractors whose names match an approach `detect` found in the repo are turned on as `activeExtractors`, and `audit` extracts style values only with those. If no Extractor matches any detected approach, `inline-style` is turned on instead (`fallback`). The registry is in `packages/cli/src/registry.ts`.

Approaches are detected two ways: the built-in detection in the table below, and the `signals` an Extractor's metadata declares (a dependency, a file glob or a code regex; any match counts). An Extractor not in the table is turned on when it has both `signals` and a registry entry; signals without a registry entry don't turn it on. The 8 names in the table are decided by built-in detection in this version (the built-in Extractors declare `signals` too, but they aren't used yet).

`JS_FILES` = `**/*.{tsx,jsx,ts,js,mjs,cjs}`

| Approach | Extractor | Files | What it extracts | Notes |
| --- | --- | --- | --- | --- |
| Tailwind | `tailwind` | `JS_FILES` | Utility classes in `className` strings | Detected by: the `tailwindcss` dependency, `tailwind.config.*`, `@import "tailwindcss"` or `@tailwind` in CSS. Default theme values are `tailwind-default`, custom theme keys and `var(--…)` are tokens, `[…]` arbitrary values are hardcoded |
| inline style | `inline-style` | `JS_FILES` | JSX `style={{ … }}` objects | Detected by: `style={{` in source. The fallback when no Extractor matches the detected approaches |
| CSS/SCSS files | `css` | `**/*.{css,scss}` | Property values in declaration blocks | Detected by: `.css` and `.scss` files that aren't `.module.`. Source is not parsed as TSX (`parses: "none"`) |
| styled-components | `styled` | `JS_FILES` | Tagged templates and object arguments of `styled.x`, `styled(X)`, `css`, `createGlobalStyle` | Detected by: the `styled-components` dependency. `${…}` interpolations count as dynamic values |
| Emotion | `emotion` | `JS_FILES` | The `css` tag (`@emotion/react`, `@emotion/css`), `@emotion/styled`, the JSX `css` prop (objects and nested selectors included) | Detected by: a dependency on `@emotion/react`, `@emotion/styled` or `@emotion/css`. The `css` prop in files that only import styled-components is ignored |
| MUI sx | `mui-sx` | `JS_FILES` | JSX `sx={{ … }}` objects (responsive value objects are expanded) | Detected by: the `@mui/material` or `@mui/joy` dependency plus `sx={{` in source. Numeric spacing, `borderRadius` and palette paths (`"primary.main"`) are theme tokens. The old name `sx` in `overrides.activeExtractors` is applied as `mui-sx` |
| React Native | `react-native-stylesheet` | `JS_FILES` | Arguments to `StyleSheet.create`, `compose` and `flatten`; objects, arrays and conditional branches in JSX `style` and `*Style`; function styles (the return expression of `Pressable`'s `({ pressed }) => …`); `Platform.select` values; objects returned by Reanimated `useAnimatedStyle` (including `withTiming` and `withSpring` targets and `interpolateColor` output ranges) | Detected by: the `react-native` dependency or `StyleSheet.create(`. Replaces inline-style in RN frameworks. Unitless numbers = dp (px); replacements only use JS theme references (`colors.surface`) |
| CSS Modules | — | — | Detection only (`detect` reports a `css-modules` signal; no extractor) | `*.module.{css,scss}` files. The `audit` report lists them as "detected but not analyzed" |

Limits:

- MUI `styled()` (imported from `@mui/material/styles` or `@mui/system`) isn't extracted by any Extractor yet. `styled` and `emotion` only handle `styled` imported from their own packages (`styled-components`, `@emotion/styled`).
- Style references that aren't object literals (`style={styles.box}`, `sx={classes.root}`, `css={panel}`, `style={getStyle()}`) have unknown values and count as one `dynamic` (`property: other`). They appear under "dynamic values" in the report and are not in the score denominator.

### JS theme objects

If the app already has a JS module shaped like `export const colors = { … } as const` (`src/theme.ts`, `theme/index.ts`, `constants/Colors.ts` and so on), its values are read as tokens. This applies to both web and React Native.

- **What is read**: top-level `export const X = {…}` (with `as const` and `satisfies` stripped), `export { X }`, `export default {…}`. Color strings are colors; numbers are classed by their ancestor keys as spacing (`spacing`, `space`, `gap`, `size`), radius (`radius`, `rounded`, `corner`) or font size (`fontSize`). Names join the export and the path with `.`, like `colors.surface`. Const objects in the same file and one level of relative imports are followed; other values are skipped with a warning.
- **Only themes in use**: `detect` treats a candidate file as a theme only if it has 2 or more tokens and another source file imports it (`ds.jsThemes`).
- **References count as token use**: theme member references such as `colors.surface`, `spacing.md` and `...typography.caption` count as token use in `audit`, `guard` and the benchmarks. Computed access (`colors[key]`) has an unknown value and is dynamic. The `audit` report shows `JS theme references: N`.
- **Replacement targets**: in React Native repos, `migrate` replaces only with JS theme tokens (`colors.surface`, adding the theme import to files that lack it). In web repos with any CSS or W3C tokens, JS theme tokens are only used to resolve references, not as replacement targets. Tokens under `light`/`dark` mode objects are not replacement targets either (dark mode would break).
- **`init`** (React Native): if a JS theme is in use, no token files are written; token count and coverage are computed from that theme (no `tokens.css`, `tokens.json`, Tailwind preset or web scaffolds). Without a theme it writes only an RN-style `design-system/tokens.ts` (`export const colors/spacing/radius/fontSize = {…} as const`, unitless numbers). Details in `packages/init/README.md`.

## AI tool integration

```
npx dsmith install                 # default: ensure only the DS section in AGENTS.md (same as dsmith ai), then reopen your AI tool
npx dsmith install --skills        # + slash commands (/ds …)
npx dsmith install --mcp           # + MCP server registration
npx dsmith install --mcp --skills  # both (the same files as the old default install)
```

**The default is AGENTS.md only.** On the same day, 12 prompts × 3 repeats gave a mean token usage of 90.5% with the AGENTS.md DS section alone, 78.0% after adding the MCP server (−12.5 points), and 61.9% after also adding slash commands (−16.1 points). MCP tools were called in only 2 to 4 of 36 runs, and the lost share went to Tailwind default-scale classes. So MCP and slash commands are only installed when you turn them on. Evidence and limits: [Benchmarks](#benchmarks) and [benchmarks/results/2026-11-08-legacy-demo-sameday.md](benchmarks/results/2026-11-08-legacy-demo-sameday.md). This is one repo and one model, so other setups may differ.

The default `install` needs an `audit` result to write the DS section (without one, it lists `audit` → `init` → `ai` under "to do" and stops). MCP and skill files installed earlier are not deleted when you run again without flags, but **they are not updated either**: the summary says "kept existing MCP and slash command files (not updated)" and `--json` lists them under `kept`. To update them to the new wording (rule lines, AGENTS.md references), run again with `--mcp --skills`. In `--json` output, `surfaces` lists the surfaces this run installed and `ds` is the DS section result. In a repo with no analysis results, the default `install` says "wrote nothing" on its first line and exits with code 0. The rules in the AGENTS.md DS section depend on the installed surfaces: by default they point to the token files and `.dsmith/catalog.json`; with MCP registered (`--mcp`) they also point to `resolve_token`, `search_component`, `get_component` and `lint_snippet`; with slash commands they also point to `/ds-check`. `install` rewrites the DS section to reflect this. The MCP server `instructions`, the descriptions of the lookup tools (`resolve_token`, `search_component`, `get_component`) and `/ds`, `/ds-check` and `/ds-migrate` all start with "New UI code follows the DS rules (design tokens, DS components) in AGENTS.md"; these tools are for finding tokens and components that fit those rules.

`install` looks for traces of AI tools and writes the `--mcp` and `--skills` files in that tool's format. With no traces, it defaults to `claude-code` + `agents-md`. The first line of output says which tools it picked and why (traces in the repo or in your home folder). To force a choice use `--tool <name>` (repeatable); to target every tool use `--all` (this doesn't turn on `--mcp` or `--skills`).

| Tool | Traces detected | Slash commands | MCP registration | `--global` |
| --- | --- | --- | --- | --- |
| `claude-code` | `.claude/`, `CLAUDE.md`, `~/.claude/` | `.claude/skills/ds*/SKILL.md` | `mcpServers.dsmith` in `.mcp.json` (asks for approval on first use) | `~/.claude/skills/` only. For MCP it suggests `claude mcp add --scope user` |
| `codex` | `.agents/`, `.codex/`, `~/.codex/` | `.agents/skills/ds*/SKILL.md` | A `[mcp_servers.dsmith]` marker block in `.codex/config.toml` (read only in trusted projects) | `~/.agents/skills/`, `~/.codex/config.toml` |
| `cursor` | `.cursor/`, `~/.cursor/` | `.cursor/commands/ds*.md` | `.cursor/mcp.json` | not supported |
| `gemini` | `.gemini/`, `~/.gemini/` | `.gemini/commands/ds*.toml` | `.gemini/settings.json` | not supported |
| `agents-md` | `AGENTS.md` | none; with `--skills` or `--mcp`, a command table and `npx dsmith … --json` fallback commands in a marker block in `AGENTS.md` | — | not supported |

The "Slash commands" column is what `--skills` writes and the "MCP registration" column is what `--mcp` writes. Using `codex` also installs `agents-md`. Cursor's command conventions are only partly confirmed; the header comments of the renderers (`packages/agent-skill/src/renderers/`) record the date and URLs checked and what is still unconfirmed.

Slash commands only run the CLI with `--json`, read the result and explain it. Decisions live in the CLI and MCP.

| Command | What it does |
| --- | --- |
| `/ds` | Detects the state (0, 1, 2) and walks you through the right steps in order (audit → decide → init → ai → migrate → guard, check) |
| `/ds-detect` | Explains the detected styling approach, DS, framework and starting state |
| `/ds-audit` | Explains the hardcoded value and duplicate component diagnosis |
| `/ds-decide` | Compares duplicates and local redefinitions on decision cards and records the one a person picks as the standard |
| `/ds-check` | Finds hardcoded values in a file and suggests token replacements |
| `/ds-init` | Shows token count, coverage and scaffolds with `init --dry-run`, then creates the DS draft after confirmation |
| `/ds-ai` | Shows a catalog summary with `ai --dry-run`, then creates the catalog and AGENTS.md DS section after confirmation |
| `/ds-migrate` | Shows the plan with `migrate --json` (replacement count, skip reasons, close candidates, expected score), then applies and commits on a new branch after confirmation. Gives the revert command; a person opens the PR |
| `/ds-guard` | Shows the files to write and the ESLint state with `guard init --dry-run`, then creates the snapshot, ESLint config (and workflow) after confirmation |

The `dsmith` MCP server (`npx -y dsmith@<installed 0.x minor> mcp`; pinned to the minor for 0.x and to the major for 1.x and later) gives AI tools 6 tools:

- `resolve_token`: the closest design token for a hardcoded value, with confidence
- `lint_snippet`: finds hardcoded style values in a code snippet and suggests tokens
- `search_component`: searches components for what you want to do (for example "date picker")
- `get_component`: a component's props, usage count and defining file (from the catalog when there is one, with `source: "catalog"`, description, deprecation and usage examples; when several modules share a name it prefers the decided one → DS and catalog → usage count, and includes `isDs` and `decided`)
- `explain_decision`: the decision card for a duplicate or locally redefined item (options, differences, impact, recommendation)
- `list_decisions`: items to decide and items already decided

The server reads the `.dsmith/` index and builds it on the first tool call if missing (the same analysis as `audit`). It walks up from the folder it started in and treats the nearest folder with `.git`, `.dsmith/detect.json` or `index.json` as the repo (`~/.dsmith/install.json`, left in your home folder by `--global`, doesn't count). Each tool response is capped at about 1,500 estimated tokens (lists continue with `nextCursor`; large objects are trimmed with the trimmed count in `omitted`). To change the cap, add `--budget <tokens>` to the end of `args` in the MCP registration (`dsmith mcp --budget 3000`). Decisions are recorded only after a person picks, with `dsmith decide --item <name> --choose <id>`; MCP has no write tools.

Write rules:

- `--dry-run`: writes nothing (including the manifest) and shows only the files to write and their diffs.
- Files and blocks edited by a person are skipped, not overwritten. Use `--force` to overwrite. Hashes are recorded in `.dsmith/install.json` (`~/.dsmith/install.json` with `--global`).
- If you edit the dsmith entry in a registered `.mcp.json` yourself (for example, adding `--budget`), that entry becomes yours and later `install` runs skip it. For skipped config files, the JSON or TOML to add by hand is printed under "to do".
- A second run changes nothing. Existing files such as `AGENTS.md`, `.mcp.json` and `config.toml` only have their dsmith block or key touched. If a Codex `config.toml` already has a `[mcp_servers.dsmith]` that dsmith doesn't manage, it isn't written even with `--force`.

### Using MCP in local development

While developing this repo, `npx dsmith` fetches the published package, not your working code. Pass the built binary with `--mcp-command`, and **the MCP server command and the CLI calls in slash commands and `AGENTS.md` all use that build**. For a local build whose `package.json` version is `0.0.0`, `--mcp-command` is required; without it you get an error with an example that includes this build's `dist/bin.js` path.

```
pnpm install && pnpm -r build
node <abs>/packages/cli/dist/bin.js install --root <repo> --mcp --skills --mcp-command "node <abs>/packages/cli/dist/bin.js"
```

`--mcp-command` also turns on `--mcp`. A `0.0.0` build doesn't need `--mcp-command` for the default install (AGENTS.md DS section only) without `--mcp` or `--skills`.

Then `.mcp.json` points to `{ "command": "node", "args": ["<abs>/packages/cli/dist/bin.js", "mcp"] }`, and `/ds-audit` and the others say to run `node <abs>/packages/cli/dist/bin.js audit --json`. The value is split on spaces into `command` and `args`, and `mcp` is appended (quotes aren't supported, so paths with spaces can't be used). The path only exists on this machine, so in repo mode you get a warning not to commit the generated files (`.mcp.json`, `.claude/skills/`, `AGENTS.md` and so on).

Alternative: link `packages/cli` with `npm link` (or `pnpm link --global`) to put `dsmith` on your PATH and pass `--mcp-command dsmith`. `.mcp.json` becomes `dsmith mcp` and the command bodies `dsmith audit --json`. No path goes into the files, but the command only exists on the PATH of whoever linked it.

## Structure

- `packages/core`: shared model (`StyleUsage`, `ComponentUsage`), color and length normalization, TSX and CSS declaration parsers, indexer (`indexRepo`, `DEFAULT_EXCLUDE`), color and spacing clustering, token matcher, component aggregation and search, token loading, decision cards and records, safe file writes (`safeWrite`)
- `packages/extractor-api`: the Extractor contract (`ExtractorMeta`, `signals`, `JS_FILES`) and `runConformance`
- `packages/detect`: repo detection (styling approach, DS, framework, Storybook, lint), starting state, `.dsmith/detect.json`
- `packages/extractor-tailwind`: Tailwind `className` utility classes
- `packages/extractor-inline-style`: JSX `style={{ … }}`
- `packages/extractor-css`: `.css` and `.scss` declarations
- `packages/extractor-styled`: styled-components tagged templates and object arguments (including the CSS-in-JS parser shared with emotion)
- `packages/extractor-emotion`: Emotion `css` tag, `@emotion/styled`, `css` prop
- `packages/extractor-mui-sx`: MUI `sx` prop
- `packages/extractor-react-native`: React Native `StyleSheet.create`, `compose`, `flatten`, JSX `style` and `*Style`, `Platform.select`
- `packages/mcp-server`: the MCP server (6 tools, 2 resources). Thin handlers over core functions plus a response token cap. Reads the catalog with core `readCatalog`
- `packages/init`: `dsmith init`: writes W3C token files, CSS variables, TS constants and component scaffolds from the audit and computes coverage
- `packages/catalog`: `dsmith ai`: builds a component catalog from a local DS, npm `.d.ts` or init output and updates the AGENTS.md DS section
- `packages/migrate`: `dsmith migrate`: token- and decision-based replacement plan, apply and revert, component import edits, git branch commits
- `packages/guard`: `dsmith guard`: the `.dsmith/guard.json` snapshot, `guard init` (ESLint config, workflow), `guard --ci` (PR diff check, comment)
- `packages/eslint-plugin`: `@dsmith-dev/eslint-plugin`: 3 rules (synchronous wrappers over core `evaluateFile`)
- `packages/agent-skill`: 9 tool-neutral slash command sources, 5 renderers per AI tool (Claude Code, Codex, Cursor, Gemini CLI, AGENTS.md), tool detection
- `packages/cli`: the `dsmith` binary (`detect`, `audit`, `install`, `mcp`, `decide`, `init`, `ai`, `migrate`, `guard`), Extractor registry, markdown reports
- `fixtures/`: minimal repos for e2e tests
- `examples/legacy-demo`: a fictional admin app used as the demo target

## Development

```
pnpm install
pnpm -r build   # tests import the built dist, so build before testing
pnpm test
pnpm typecheck

# run audit on a fixture (results go to fixtures/<name>/.dsmith/, ignored by git)
node packages/cli/dist/bin.js audit --root fixtures/tailwind-app
```

### fixtures

`packages/cli/test/e2e.test.ts` runs `audit` on each fixture and checks the numbers and a report snapshot. Dependencies are declared in `package.json` but not installed.

- `tailwind-app`: Tailwind only. Two close blues merge into one color cluster, and `13px` is caught as off-scale spacing.
- `inline-app`: inline style only. One dynamic value, and the color in a `background` shorthand joins the color clusters too.
- `mixed-app`: Tailwind + inline style. Usages from both Extractors in one file stay in the index.
- `with-ds-app`: `@radix-ui` + local `components/ui`. Detected as a local DS; reports the `Button` duplicate and the DS import ratio.
- `styled-app`: styled-components only. Two close blues in template literals merge into one cluster, and a `Header` defined separately in each file is reported as a local redefinition (not a duplicate).
- `emotion-app`: Emotion only (`css` tag, `@emotion/styled`, `css` prop objects). Colors inside a nested `"&:hover"` count too, for 2 hardcoded colors.
- `mui-app`: MUI `sx`. `@mui/material` is the main DS, and `Button` from `@mui/material` and `@mui/material/Button` is not a duplicate. Long-form spacing keys (`paddingTop: 1`) count as theme tokens too.

The demo target `examples/legacy-demo` (Tailwind + inline style + `globals.css`) is locked in the same e2e test with a score of 52, `Button` and `Badge` duplicates and a report snapshot.

## Adding an Extractor

1. Implement `Extractor` from `@dsmith-dev/extractor-api`: the metadata `ExtractorMeta` (`name`: lowercase kebab-case, becomes the detect approach name / `files`: globs to read, `JS_FILES` for source / `parses`: `"tsx"` or `"none"` / `signals`: what lets detect find this approach, one or more of `dependencies` (package.json package names), `files` (globs; the first match is the evidence) and `code` (regex sources over JS/TS and CSS content), any match counts), plus `appliesTo`, `extract` and `write`. Without `signals`, detect can't find it and it never turns on.
2. In the package tests, run the contract checks (including metadata and `signals` shape) with `runConformance(name, make, cases)` and confirm `failed` is empty.
3. Lay out the package like `packages/extractor-css` (`exports` and `scripts` in `package.json`, `references` in `tsconfig.json`).
4. Add one line `name: () => extractor` to `packages/cli/src/registry.ts` (along with the `packages/cli/package.json` dependency and the `tsconfig.json` reference). `metas()` passes the metadata (including `signals`) to detect, and among approaches whose `signals` match, only those in the registry turn on as `activeExtractors`. No changes to core or detect source.
5. Create `fixtures/<name>-app` and add a `describe` block and report snapshot to `packages/cli/test/e2e.test.ts`.

## Privacy and security

dsmith has no telemetry, analytics or accounts, and sends your code and results nowhere. See the [privacy policy](https://dsmith.project-hh.com/privacy.html) ([PRIVACY.md](PRIVACY.md)). Report vulnerabilities as described in [SECURITY.md](SECURITY.md).
