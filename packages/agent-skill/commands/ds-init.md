---
name: ds-init
description: Drafts a design system in the repo from the audit results (W3C token file, CSS variables, TS constants, component scaffolds) and reports coverage. Use for requests like "draft a design system", "make us a design system", "create token files", or "init".
args: "[--root <dir>] [--out <dir>] [--all] [--top <n>] [--force]"
uses: ["cli:init --dry-run", "mcp:list_decisions"]
---

Draft a DS in the repo. If this repo has no audit results, suggest `/ds-audit` first.

1. Run `npx dsmith init --dry-run --json {{args}}` and read the stdout JSON. No files are written yet. Pass on any hints and warnings from stderr as they are.
2. Explain in this order:
   - Tokens `tokens`: counts for color, spacing, radius and font size, `total`, number of merged raw values `mergedValues`
   - Coverage `coverage.rate` (as a percentage), `coverage.replaceable`, `coverage.total`. `coverage.replaceable` is the number of replaceable values (migrate candidates). Split it by `coverage.byConfidence`: `exact` (identical or exact) is migrated by default, `close` only with `--close`. The two add up to `coverage.replaceable`
   - If `tokensLoaded.css` is `false`, nothing imports `design-system/tokens.css`. Say it must be imported from a global entry (e.g. `app/layout.tsx`, `src/main.tsx`, `globals.css`) for the `var(--…)` references migrate writes to have values. If it is `null`, say nothing
   - If `tokenSource.kind` is `js-theme`, no token files are created and the existing JS theme in `tokenSource.files` is used. If `reactNative` is `true`, `tokens.css`, the Tailwind preset and web scaffolds are not created either; an RN-style `design-system/tokens.ts` is created only when there is no theme
   - Component scaffolds `scaffolds`, and the skipped ones with reasons `skippedScaffolds`
   - The number of colors that lose their alpha `alphaDropped`, if any
   - Pending decisions `decisions.pending`
3. If `decisions.pending` is above 0 and the arguments do not include `--all`, show the item names with `list_decisions {status:"pending"}` and ask the person: pick first with `/ds-decide`, or use the recommendations with `--all`. Do not write anything before they choose.
4. When the person confirms, run `npx dsmith init --json` with the arguments from step 1 minus `--dry-run`, plus `--all` if they chose it in step 3.
5. Explain `outcomes`:
   - Report `created`, `updated` and `unchanged` as they are
   - `skipped-modified` means a person edited the token files. Ask whether to overwrite with `--force`; do not add `--force` without an answer
   - Explain `skipped-exists` as "kept your edited scaffold". Untouched scaffolds are rebuilt as `updated` when the decision changes, but edited ones are never overwritten, not even with `--force`
6. Give the report path `report` and suggest `/ds-ai` as the next step.

Rules:
- Do not state numbers that are not in the JSON. Do no arithmetic other than converting to percentages.
- Mention only files listed in `outcomes` as written.
- Pass on `warnings` as they are.
- If `decisions.stale` is present, those decisions' options changed; tell the person to pick again with `/ds-decide`.
