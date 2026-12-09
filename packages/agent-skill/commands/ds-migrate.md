---
name: ds-migrate
description: Plans a migration that replaces hardcoded style values with token references and decided duplicate components with DS components, then applies and commits it on a new branch once the person confirms. Use for requests like "switch everything to tokens", "replace hardcoded values", or "migrate".
args: "[--files <glob> | --category <c>]"
uses: ["cli:migrate"]
---

New UI code follows the DS rules in AGENTS.md (design tokens and DS components). Use this command to find the tokens and components those rules call for.

Planning writes no files. If this repo has no audit or init results, suggest `/ds-audit` and `/ds-init` first.

1. Run `npx dsmith migrate --json {{args}}` and read the stdout JSON. Pass on any hints and warnings from stderr as they are. If the error says there are no tokens, suggest `/ds-init` and stop.
2. Show the plan as a table. Use only numbers from `plan` and `projected`:
   - Replacements: `plan.planned`, file count `plan.files.length`, per category `plan.byCategory`. React Native and JS theme tokens become theme references such as `colors.surface`; when a file lacks the import, `plan.files[].imports` adds it
   - Skipped: per reason `plan.skipped` and `plan.skippedItems`. Spell the reasons out (`translucent-color` is a semi-transparent color, `multi-value` is a shorthand with several values, `no-token-ref` and so on; `js-ref-in-string` is part of a string so no expression fits, `js-binding-conflict` means another binding has the same name so the import cannot be added)
   - `plan.close`: without `--close` these are not replaced; only report the count. Rendered values may change, so show them separately and ask the person whether to include them
   - Components `plan.components`: only decided ones are replaced. Explain the rest with the `reason` in `plan.componentHeld`:
     - `decision-pending`: not decided yet. Have the person pick with `/ds-decide` first
     - `mapping-missing`: a prop (or value) the target does not accept. Suggest filling in `--map` with `/ds-decide`
     - `target-props-unknown`: the target's props could not be read (npm package not installed, or no props in the catalog), so call-site props cannot be checked. Install the package and run `npx dsmith ai` again, or put props they checked into `--map` with the same name via `/ds-decide`
     - `mapping-conflict`: renaming would put the same attribute twice on one element. `--map` needs fixing
     - `non-jsx-use`: used outside a JSX tag (`<Name.Sub>`, `styled(Name)`, `as={Name}`, passed as a value), so the prop mapping cannot be checked. The person changes that file by hand
     - `spread-props`: a `{...props}` spread means the prop mapping cannot be checked
     - `export-unknown`: the target's export style (named or default) is unknown
     - `overlap`: overlaps a token replacement
     - `rolled-back`: the check after replacing (re-parse, component re-extract) failed, so that file was not changed
   - Projected score `projected.before` and `projected.after`. They include both token replacements and planned component import edits
   - If `plan.tokens.loaded.css` is `false`, pass on the note in `plan.notes` that the token stylesheet is not loaded. Nothing imports the `tokens.css` that init wrote, so the replaced `var()` references have no values. Recommend adding the import to a global entry (e.g. `app/layout.tsx`). It does not block applying
   - The rest of `plan.notes`: if there is a note that the Tailwind preset is not linked, pass it on as is
3. If `plan.stale.changed > 0 || plan.stale.added > 0` (array lengths), files changed after the audit; tell the person to run `npx dsmith audit` again.
4. When the person confirms, run `npx dsmith migrate --apply --branch ds/migrate-<date>` with the same arguments as step 1. Add `--close` if they chose to include close matches. If it fails because token or preset files are not committed yet, have them commit first, or put them in the same commit with `--with-tokens` if they want. Never use `--apply` before they confirm.
5. Report the result: branch and commit, report path, migration id. Undo is `npx dsmith migrate --revert <id>`. dsmith does not open the PR; say the person opens it.

`--branch` ends in one of three ways:
- Committed: give the branch and commit hash.
- Left uncommitted (some files failed): the changes stay on the branch. Pass on the undo command from the output as is.
- Branch discarded: nothing was applied.

If token names use the legacy format (`--color-*`; the init summary says "Token names: legacy format") and the repo uses Tailwind 4, suggest `npx dsmith migrate --rename-prefix` (plan only), then `--apply --branch ds/rename-prefix` after the person confirms, to move to the `--ds-` prefix. Undo is `npx dsmith migrate --revert <id>`.

Exit code 1 means some files were rolled back, changed after planning, or only partly reverted. Read those files and reasons from `applied` and pass them on.

Rules:
- Do not state numbers that are not in the JSON. Do no arithmetic other than converting to percentages.
- `--branch` needs git 2.23 or newer, a git author, no uncommitted changes in the files to change, committed token and preset files, and a branch name that does not exist yet. If there is an error, pass on the reason as is.
- Do not push or open a PR.
- After applying, report the `actual` score.
