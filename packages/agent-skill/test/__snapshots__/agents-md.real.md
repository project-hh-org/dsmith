## dsmith (design system tool)

This repo audits, decides and checks its design system with `dsmith`. Without slash commands, run the command in the right column and explain its JSON output.

| Command | What it does | Without slash commands |
| --- | --- | --- |
| `/ds` | Detects the design-system state of this repo and walks through the steps that fit it (audit, decide, init, ai, migrate, guard, check) in order | `npx dsmith detect --json` |
| `/ds-ai` | Builds a component catalog from this repo's design system (local directory, npm package or dsmith init output) and updates the DS section of AGENTS.md so AI tools read it | `npx dsmith ai --dry-run --json` |
| `/ds-audit` | Diagnoses hardcoded style values and duplicate components in this repo and explains the result | `npx dsmith audit --json` |
| `/ds-check` | Finds hardcoded style values in files and proposes fixes that use design tokens | needs the MCP server |
| `/ds-decide` | Compares duplicate components and local redefinitions on decision cards to pick the standard one, and records the person's choice | `npx dsmith decide --list --json` |
| `/ds-detect` | Explains what dsmith detected in this repo (styling approach, design system, framework and starting state) | `npx dsmith detect --json` |
| `/ds-guard` | Sets up ESLint rules and a PR check (guard --ci) in the repo so hardcoded styles do not creep back | `npx dsmith guard init --dry-run --json` |
| `/ds-init` | Drafts a design system in the repo from the audit results (W3C token file, CSS variables, TS constants, component scaffolds) and reports coverage | `npx dsmith init --dry-run --json` |
| `/ds-migrate` | Plans a migration that replaces hardcoded style values with token references and decided duplicate components with DS components, then applies and commits it on a new branch once the person confirms | `npx dsmith migrate --json` |

Tools of the dsmith MCP server (`npx -y dsmith@0.2 mcp`): resolve_token, lint_snippet, search_component, get_component, explain_decision, list_decisions

Rules:
- Do not state numbers that are not in the command's JSON output.
- Record a decision with `npx dsmith decide --item "<name>" --choose "<id>"` only after a person picks it.
- Before hardcoding a style value, look for a token with `resolve_token`.