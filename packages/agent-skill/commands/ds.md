---
name: ds
description: Detects the design-system state of this repo and walks through the steps that fit it (audit, decide, init, ai, migrate, guard, check) in order. Use for requests like "start a design system", "where do I begin with our design system", or "design system status".
args: "[--root <dir>] [--exclude <glob>]"
uses: ["cli:detect"]
---

New UI code follows the DS rules in AGENTS.md (design tokens and DS components). Use this command to find the tokens and components those rules call for.

Run `npx dsmith detect --json {{args}}` and read the stdout JSON. Pass on any hints and warnings from stderr as they are.

First explain `state`, `ds` and `activeExtractors` in one line each and ask the person whether they are right. If not, move to `/ds-detect`.

Pick the order from `state`:
- 0 (no DS): `/ds-audit` → `/ds-decide` → `/ds-init` → `/ds-ai` → `/ds-migrate` → `/ds-guard`
- 1 (a DS exists but adoption is weak): `/ds-audit` → `/ds-decide` → `/ds-ai` → `/ds-migrate` → `/ds-guard`
- 2 (DS in use): `/ds-ai` → `/ds-check` → `/ds-guard`

Rules:
- Run each step the same way as its `/ds-*` command. After each step, summarize the result and ask the person before moving to the next one.
- In state 0, continue from `/ds-init` to `/ds-ai`; both steps write files only after the person confirms.
- `/ds-migrate` and `/ds-guard` change files, so show the plan or preview and apply only after the person confirms.
- If you do not know a command's procedure, ask the person to type that command (e.g. `/ds-audit`) themselves, and stop.
- Do not state numbers that are not in the JSON.
