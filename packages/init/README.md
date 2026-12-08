# @dsmith-dev/init

dsmith init: draft design tokens (W3C) and component scaffolds from an audit.

Docs: https://github.com/project-hh-org/dsmith#readme

## Write rules

`dsmith init` reads `.dsmith/index.json` (the audit result) and writes to `<out>/` (default `design-system/`).

| Output | Mode | When the user edited it |
| --- | --- | --- |
| `tokens.json` · `tokens.css` · `tokens.ts` | managed (regenerated) | They form one set. If the user edited any of the three, **all three** are held back (`skipped-modified`) and are only overwritten together with `--force` |
| `components/<Name>.tsx` | New files are create-only; files **untouched** since init wrote them are managed | If untouched (file hash == the `.dsmith/init.json` entry), they are rebuilt on the new basis when the decision changes (`updated`). If edited, they are not overwritten even with `--force` (`skipped-exists`), with a warning if the options they were built from differ from this run's choice |

- If the user **deleted** a scaffold (an entry exists in `.dsmith/init.json` but the file doesn't), it isn't recreated. `--force` recreates it.
- If `.dsmith/catalog.json` exists and covers this output directory, the catalog's tokens and token file hashes are updated to the new files too (components and AGENTS.md are `dsmith ai`'s job). Without a catalog, or with one for another directory, it suggests `next: dsmith ai`.
- `.dsmith/init.json` records the hashes of the three token files plus the latest output directory (`outDir`) and `updatedAt`. `dsmith ai` uses this first to find init output.
- `--dry-run` writes no files, `.dsmith/` included, and only shows the files to write and their diffs.
- Decision seeds: duplicate and locally redefined components from the audit, and color clusters with two or more members, go into `.dsmith/decisions.json` as `pending`. On a rerun, `pending` token-cluster records whose members changed get their options updated; `decided` records are left alone.

## Token names

In repos initialized from now on, every token CSS variable has the `--ds-` prefix (`--ds-color-blue-400`, `--ds-space-2`, `--ds-radius-sm`, `--ds-text-xs`). Tailwind 4 uses default theme variables (`--color-*`, `--text-*`, `--radius-*`); if an unprefixed, unlayered `:root` in `tokens.css` overrides them, existing `bg-blue-400`, `text-xs` and `rounded-sm` change value across the whole repo (confirmed with a real Tailwind 4.3.3 build and computed values in a browser). With the prefix they don't collide. The same rule applies with or without Tailwind and whatever its version.

- The DTCG path in `tokens.json` (`color.blue-400`), the `tokens.ts` keys and the Tailwind class keys (`bg-ds-blue-400`) stay the same; only the CSS variable names change. The root `$extensions["dev.dsmith"].cssPrefix: "ds"` declares the prefix, and a `tokens.json` without this extension (older output, external DTCG) is read as `--<path>`.
- **Repos that already ran init keep their names.** The style is decided from the committed init-owned token files (`outDir`, then the root `cssPrefix` of `tokens.json` in the previous `outDir`, otherwise the first variable name in `tokens.css`). With no token files it falls back to `naming` in `.dsmith/init.json`, and then to `ds`. Clones that gitignore `.dsmith/` are still decided by the token files. The old style (no prefix) regenerates byte-identical files from the same input (`unchanged`). A Tailwind 4 repo on the old style gets a collision warning in the summary.
- To leave the old style, run `dsmith migrate --rename-prefix` (plan) → `--apply`. It changes the `var(--color-…)` references in code and the token and preset files together, and `--revert <id>` undoes it.
- **Hold on value-changing re-init**: compared with the previous init-owned `tokens.css`, if any token changes value or disappears by semantic name (`color-blue-400`, prefix excluded) and `.dsmith/migrations/` has a record with `status "applied"` (meaning code uses that name through `var()`), the token set (and preset) is held back (`tokenHold: "renamed"`, exit code 0). Only `--force` overwrites. Without an applied record it writes and only warns. Prefix-only changes (renames) are not covered.

## React Native

In repos where `detect` decided the framework is `react-native` (a `react-native` or `expo` dependency), no web output is written: no `tokens.json` or `tokens.css`, no Tailwind preset, and no component scaffolds (they're web templates, listed in `skippedScaffolds` with the reason `react-native`). The result's `tokenSource` says where the tokens come from.

| Situation | Result |
| --- | --- |
| A JS theme is in use (`ds.jsThemes`) | **No token files are written.** `tokenSource: { kind: "js-theme", files: ["src/theme.ts"] }`. Token count and coverage come from that theme (tokens under `light`/`dark` modes are excluded as replacement candidates). The summary names the existing theme file and its counts per category (color, spacing, radius, font size) |
| No JS theme | Writes only `design-system/tokens.ts` (`tokenSource.kind: "init-files"`). The format is `export const colors/spacing/radius/fontSize = { … } as const;`, keys are identifiers (`blue-400` → `blue400`; numeric keys stay, as in `spacing[2]`), and lengths are unitless numbers (dp). Reading it back with `readJsThemeTokens` gives the same tokens as the draft. If a person edited it, this one file is held back and `--force` overwrites it |
| Earlier init output (`tokens.css`, `tokens.json`) already exists | Neither deleted nor rewritten; one warning line says these files aren't used in a react-native repo and can be deleted if not needed |

- Why no parallel token files: with both the app's theme and `design-system/`, it becomes unclear which one is the source of truth.
- Next, `migrate` replaces hardcoded values with JS references such as `colors.blue400` and `spacing[2]`, adding imports when needed. If `tokens.ts` exists without `tokens.json`, core `loadReplacementTokens` reads it as a JS theme.
- When `InitResult.reactNative` is `true`, the web-only fields (`tailwindPreset`, `tokensLoaded`) are `null`. `--dry-run` makes the same decisions and writes nothing.

## Known limits

- When init is rerun after migrate, token names and values moving is only prevented by the hold above; the previous `tokens.json` is not used as a lock file to pin names.

## Options

- `--all`: scaffold the recommendations without decisions. Targets the **first `--top`** candidates in `duplicate` → `local-definition` order (default 10). Items whose names collide with components already in the DS are skipped.
- `--top <n>`: only with `--all` (an integer of 1 or more); an error without `--all`. Without `--all`, only decided (not stale) items are scaffolded, with no count limit.
- `--out <dir>`: a relative path inside the repo (no `..`, absolute paths, `.dsmith` or `node_modules`).
- `--force`: overwrites a user-edited token file set and recreates deleted scaffolds. User-edited scaffolds are never overwritten.

## Exit codes

- `0`: success. Also 0 when part of the output was held back because the user edited token files; the summary then suggests `--force`.
- `1`: errors (no audit result, `--out` or `--top` validation failures and so on). The message goes to stderr.

## Coverage numbers

Coverage in the report is the share of hardcoded color, spacing, radius and font-size values that can be replaced by a token. Values that couldn't be normalized (`unknown`) and lengths that aren't token targets (`width`, `height`) are left out of the denominator, and their counts appear in the report. Colors with transparency (alpha) are merged into 6-digit hex tokens, so the alpha is dropped; those colors and their counts are listed separately in the report.

The report separates two things. The `members` of an inferred token (a spacing token that gathers values off the 4px scale into the nearest step) are just a list of raw values that differ from the token value, not replacement targets. Off-scale values matched to a distant token are not counted as "replaceable" (only the matcher's exact and close matches count).

## External tool checks (2026-11-01)

`tokens.json` (W3C Design Tokens 2025.10) was checked with external tools.

- Terrazzo `@terrazzo/parser` 2.10.0: no lint errors or warnings
- Style Dictionary 5.7.1: `css/variables` output matches `tokens.css` (the `--ds-` prefix produces the same names with platform `prefix: "ds"`)

The same day, `ai`'s npm catalog was run against the full real `@mui/material` package: 6.5.0 gave 130 components, 126 with props extracted and 3 deprecated; 9.5.0 gave 130, 126 and 0 (each in about a second or less). Full record in appendix B.7 of `docs/superpowers/plans/2026-11-01-ds-draft.md`.
