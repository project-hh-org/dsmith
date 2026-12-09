---
name: ds-guard
description: Sets up ESLint rules and a PR check (guard --ci) in the repo so hardcoded styles do not creep back. Use for requests like "stop hardcoded styles", "add a lint rule", "check the DS in PRs", or "guard".
args: "[--ci github]"
uses: ["cli:guard init --dry-run"]
---

Create the `.dsmith/guard.json` snapshot and the ESLint config. If this repo has no tokens, suggest `/ds-init` first and stop.

1. Run `npx dsmith guard init --dry-run --json {{args}}` and read the stdout JSON. No files are written yet. Pass on any hints and warnings from stderr as they are.
2. Show the files to write and their status:
   - Snapshot `snapshot`, token and DS component counts `counts`
   - Workflow `workflow` (only with `--ci github`), and the per-file results in `outcomes`
   - ESLint status `eslint`: `insert` adds a block to the config. Explain the other statuses like this:
     - `legacy` (eslintrc): not supported. Move to flat config (`eslint.config.*`) and run again
     - `unsupported-shape`: the config shape is unknown, so it is not edited. Show `snippet` for the person to paste in
     - `needs-ts-parser`: there are TS files but no TS parser in the config. The config is not touched. Pass on the note and `snippet`
     - `not-eslint` or `no-config`: no ESLint config. Say that `guard --ci` still works
3. When the person confirms, run `npx dsmith guard init --json` with the arguments from step 1 minus `--dry-run`.
4. Pass on `notes` as they are. Do not leave out:
   - Commit `.dsmith/guard.json` so CI and ESLint use the same baseline
   - Install `@dsmith-dev/eslint-plugin`
   - The ESLint rules check JS/TS only. `guard --ci` checks CSS and SCSS
   - With `eslint --cache`, run once without the cache after `guard.json` changes
5. The PR check is `npx dsmith guard --ci --base <base branch>`. It exits with code 1 when there are new hardcoded values. `--comment` posts a PR comment; the exit code stays the same even if commenting fails.

Rules:
- Do not state numbers that are not in the JSON.
- Mention only files listed in `outcomes` as written. Blocks a person edited are not overwritten without `--force`, so do not add `--force` without an answer.
- If `guard.json` is broken, init stops. Give the file name and ask whether to recreate it with `--force`.
- If there is an error, pass on the reason as is.
